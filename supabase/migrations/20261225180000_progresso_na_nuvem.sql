-- Progresso na nuvem por código, sem conta. A tabela fica fora da API: só as quatro funções públicas chegam nela.
create schema private;
revoke all on schema private from public;

create table private.progresso (
  codigo   bytea primary key,             -- sha256 do código; o código em si não é guardado
  dados    jsonb not null,
  rev      integer not null default 1,
  aparelho text not null,                 -- identificador aleatório de quem gravou por último
  criado   timestamptz not null default now(),
  mudado   timestamptz not null default now()
);
alter table private.progresso enable row level security;

-- limite de uso por origem: o IP só entra embaralhado com um sal, e sai em um dia
create table private.sal (unico boolean primary key default true check (unico), valor bytea not null);
insert into private.sal (valor) values (extensions.gen_random_bytes(32));
alter table private.sal enable row level security;
create unlogged table private.uso (
  quem bytea not null, tipo text not null, janela timestamptz not null, n integer not null default 1,
  primary key (quem, tipo, janela)
);
create index uso_janela on private.uso (janela);
alter table private.uso enable row level security;

create function private.excedeu(p_tipo text, p_max integer, p_segundos integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare h json := nullif(current_setting('request.headers', true), '')::json; v_quem bytea; v_n integer;
begin
  select extensions.digest(s.valor || convert_to(coalesce(h->>'cf-connecting-ip', split_part(h->>'x-forwarded-for', ',', 1), '?'), 'UTF8'), 'sha256') into v_quem from private.sal s;
  insert into private.uso as u (quem, tipo, janela) values (v_quem, p_tipo, to_timestamp(floor(extract(epoch from now()) / p_segundos) * p_segundos))
    on conflict (quem, tipo, janela) do update set n = u.n + 1 returning u.n into v_n;
  if random() < 0.02 then delete from private.uso where janela < now() - interval '1 day'; end if;
  return v_n > p_max;
end $$;

create function private.chave(p_codigo text) returns bytea
language sql immutable set search_path = '' as $$
  select extensions.digest(regexp_replace(regexp_replace(upper(coalesce(p_codigo, '')), '[^A-Z0-9]', '', 'g'), '^GOL', ''), 'sha256')
$$;

create function private.serve(p_dados jsonb, p_aparelho text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_typeof(p_dados) = 'object' and octet_length(p_dados::text) <= 40000 and p_aparelho ~ '^[a-z0-9]{8,32}$', false)
$$;

create function private.criar(p_dados jsonb, p_aparelho text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare letras constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; b bytea; c text; i integer;
begin
  if not private.serve(p_dados, p_aparelho) then return jsonb_build_object('erro', 'invalido'); end if;
  if private.excedeu('criar', 40, 3600) then return jsonb_build_object('erro', 'devagar'); end if;
  for t in 1..5 loop
    b := extensions.gen_random_bytes(20); c := '';
    for i in 0..9 loop c := c || substr(letras, (get_byte(b, i * 2) * 256 + get_byte(b, i * 2 + 1)) % 31 + 1, 1); end loop;
    insert into private.progresso (codigo, dados, aparelho) values (private.chave(c), p_dados, p_aparelho) on conflict do nothing;
    if found then return jsonb_build_object('codigo', 'GOL-' || left(c, 5) || '-' || right(c, 5), 'rev', 1); end if;
  end loop;
  return jsonb_build_object('erro', 'tente');
end $$;

-- Só grava por cima se quem envia viu a última versão (ou foi quem a gravou). Senão devolve a versão da nuvem.
create function private.salvar(p_codigo text, p_dados jsonb, p_rev integer, p_aparelho text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k bytea := private.chave(p_codigo); r private.progresso;
begin
  if not private.serve(p_dados, p_aparelho) then return jsonb_build_object('erro', 'invalido'); end if;
  if private.excedeu('salvar', 600, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  select * into r from private.progresso where codigo = k for update;
  if not found then return jsonb_build_object('erro', 'nao_achei'); end if;
  if r.rev is distinct from p_rev and r.aparelho <> p_aparelho then return jsonb_build_object('erro', 'conflito', 'rev', r.rev, 'dados', r.dados); end if;
  update private.progresso set dados = p_dados, rev = r.rev + 1, aparelho = p_aparelho, mudado = now() where codigo = k;
  return jsonb_build_object('rev', r.rev + 1);
end $$;

create function private.ler(p_codigo text, p_rev integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r private.progresso;
begin
  if private.excedeu('ler', 120, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  select * into r from private.progresso where codigo = private.chave(p_codigo);
  if not found then return jsonb_build_object('erro', 'nao_achei'); end if;
  if r.rev = p_rev then return jsonb_build_object('rev', r.rev); end if;
  return jsonb_build_object('rev', r.rev, 'dados', r.dados);
end $$;

create function private.apagar(p_codigo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if private.excedeu('apagar', 60, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  delete from private.progresso where codigo = private.chave(p_codigo);
  return jsonb_build_object('ok', true);
end $$;

-- portas públicas: rodam como quem chama e só repassam
create function public.progresso_criar(p_dados jsonb, p_aparelho text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.criar(p_dados, p_aparelho) $$;
create function public.progresso_salvar(p_codigo text, p_dados jsonb, p_rev integer, p_aparelho text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.salvar(p_codigo, p_dados, p_rev, p_aparelho) $$;
create function public.progresso_ler(p_codigo text, p_rev integer default null) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.ler(p_codigo, p_rev) $$;
create function public.progresso_apagar(p_codigo text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.apagar(p_codigo) $$;

revoke all on all tables in schema private from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.progresso_criar(jsonb, text), public.progresso_salvar(text, jsonb, integer, text), public.progresso_ler(text, integer), public.progresso_apagar(text) from public, authenticated;
grant usage on schema private to anon;
grant execute on function private.criar(jsonb, text), private.salvar(text, jsonb, integer, text), private.ler(text, integer), private.apagar(text) to anon;
grant execute on function public.progresso_criar(jsonb, text), public.progresso_salvar(text, jsonb, integer, text), public.progresso_ler(text, integer), public.progresso_apagar(text) to anon;
