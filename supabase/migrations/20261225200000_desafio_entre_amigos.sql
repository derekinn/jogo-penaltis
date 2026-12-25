-- Desafio entre amigos por link: cinco cobranças iguais para todos. Guarda só o apelido, a cor da camisa e o resultado. Some em 60 dias.
create table private.desafio (
  codigo  text primary key,
  dono    bytea not null,                 -- sha256 do identificador aleatório do aparelho
  modo    text not null check (modo in ('pen', 'falta')),
  nivel   smallint not null check (nivel between 0 and 3),
  semente integer not null,               -- sorteia as posições das faltas, iguais para todos
  nome    text not null, cor text not null, lances text not null, pts integer not null,
  criado  timestamptz not null default now(),
  unique (dono, semente)                  -- reenvio depois de falha de rede não duplica
);
create index desafio_criado on private.desafio (criado);
alter table private.desafio enable row level security;

create table private.resposta (
  codigo   text not null references private.desafio on delete cascade,
  aparelho bytea not null,
  nome     text not null, cor text not null, lances text not null, pts integer not null,
  criado   timestamptz not null default now(),
  primary key (codigo, aparelho)          -- vale a primeira tentativa de cada aparelho
);
alter table private.resposta enable row level security;

create function private.apelido(p text) returns text
language sql immutable set search_path = '' as $$
  select coalesce(nullif(btrim(left(btrim(regexp_replace(coalesce(p, ''), '[[:cntrl:]<>\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]', '', 'g')), 12)), ''), 'Craque')
$$;

create function private.lance_serve(p_cor text, p_lances text, p_pts integer, p_aparelho text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(p_cor ~ '^#[0-9a-fA-F]{6}$' and p_lances ~ '^[01]{5}$' and p_pts between 0 and 6000 and p_aparelho ~ '^[a-z0-9]{8,32}$', false)
$$;

create function private.desafio_ver(p_codigo text, p_eu bytea) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('codigo', d.codigo, 'modo', d.modo, 'nivel', d.nivel, 'semente', d.semente, 'nome', d.nome, 'cor', d.cor, 'lances', d.lances, 'pts', d.pts, 'criado', d.criado, 'meu', d.dono = p_eu,
    'total', (select count(*) from private.resposta r where r.codigo = d.codigo),
    'respostas', coalesce((select jsonb_agg(jsonb_build_object('nome', x.nome, 'cor', x.cor, 'lances', x.lances, 'pts', x.pts, 'eu', x.aparelho = p_eu) order by x.gols desc, x.pts desc, x.criado)
      from (select r.*, length(replace(r.lances, '0', '')) as gols from private.resposta r where r.codigo = d.codigo order by (r.aparelho = p_eu) desc, gols desc, r.pts desc limit 50) x), '[]'::jsonb))
  from private.desafio d where d.codigo = p_codigo and d.criado > now() - interval '60 days'
$$;

create function private.desafio_criar(p_modo text, p_nivel integer, p_semente integer, p_nome text, p_cor text, p_lances text, p_pts integer, p_aparelho text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare letras constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; b bytea; c text; v_dono bytea; v_antes text;
begin
  if not private.lance_serve(p_cor, p_lances, p_pts, p_aparelho) or p_modo is null or p_modo not in ('pen', 'falta') or p_nivel is null or p_nivel not between 0 and 3 or p_semente is null then return jsonb_build_object('erro', 'invalido'); end if;
  if private.excedeu('d_criar', 30, 3600) then return jsonb_build_object('erro', 'devagar'); end if;
  if random() < 0.05 then delete from private.desafio where criado < now() - interval '60 days'; end if;
  v_dono := extensions.digest(p_aparelho, 'sha256');
  for t in 1..5 loop
    select d.codigo into v_antes from private.desafio d where d.dono = v_dono and d.semente = p_semente;
    if found then return private.desafio_ver(v_antes, v_dono); end if;
    b := extensions.gen_random_bytes(16); c := '';
    for i in 0..7 loop c := c || substr(letras, (get_byte(b, i * 2) * 256 + get_byte(b, i * 2 + 1)) % 31 + 1, 1); end loop;
    insert into private.desafio (codigo, dono, modo, nivel, semente, nome, cor, lances, pts) values (c, v_dono, p_modo, p_nivel, p_semente, private.apelido(p_nome), lower(p_cor), p_lances, p_pts) on conflict do nothing;
    if found then return private.desafio_ver(c, v_dono); end if;
  end loop;
  return jsonb_build_object('erro', 'tente');
end $$;

-- até 12 de uma vez: o do link, ou os que a pessoa criou
create function private.desafio_ler(p_codigos text[], p_aparelho text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(array_length(p_codigos, 1), 0) not between 1 and 12 then return jsonb_build_object('erro', 'invalido'); end if;
  if private.excedeu('d_ler', 200, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  return jsonb_build_object('lista', coalesce((select jsonb_agg(v.d) from (select private.desafio_ver(upper(c), extensions.digest(coalesce(p_aparelho, ''), 'sha256')) as d from unnest(p_codigos) c) v where v.d is not null), '[]'::jsonb));
end $$;

create function private.desafio_responder(p_codigo text, p_nome text, p_cor text, p_lances text, p_pts integer, p_aparelho text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_eu bytea; v_dono bytea; c text := upper(coalesce(p_codigo, ''));
begin
  if not private.lance_serve(p_cor, p_lances, p_pts, p_aparelho) then return jsonb_build_object('erro', 'invalido'); end if;
  if private.excedeu('d_responder', 60, 3600) then return jsonb_build_object('erro', 'devagar'); end if;
  v_eu := extensions.digest(p_aparelho, 'sha256');
  select d.dono into v_dono from private.desafio d where d.codigo = c and d.criado > now() - interval '60 days' for update;   -- em fila, para o limite valer
  if not found then return jsonb_build_object('erro', 'nao_achei'); end if;
  if v_dono <> v_eu and (select count(*) from private.resposta r where r.codigo = c) < 200 then
    insert into private.resposta (codigo, aparelho, nome, cor, lances, pts) values (c, v_eu, private.apelido(p_nome), lower(p_cor), p_lances, p_pts) on conflict do nothing;
  end if;
  return private.desafio_ver(c, v_eu);
end $$;

-- quem criou apaga o desafio inteiro; quem respondeu tira só a própria resposta
create function private.desafio_apagar(p_codigo text, p_aparelho text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_eu bytea := extensions.digest(coalesce(p_aparelho, ''), 'sha256');
begin
  if private.excedeu('d_apagar', 60, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  delete from private.desafio where codigo = upper(p_codigo) and dono = v_eu; delete from private.resposta where codigo = upper(p_codigo) and aparelho = v_eu;
  return jsonb_build_object('ok', true);
end $$;

create function public.desafio_criar(p_modo text, p_nivel integer, p_semente integer, p_nome text, p_cor text, p_lances text, p_pts integer, p_aparelho text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.desafio_criar(p_modo, p_nivel, p_semente, p_nome, p_cor, p_lances, p_pts, p_aparelho) $$;
create function public.desafio_ler(p_codigos text[], p_aparelho text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.desafio_ler(p_codigos, p_aparelho) $$;
create function public.desafio_responder(p_codigo text, p_nome text, p_cor text, p_lances text, p_pts integer, p_aparelho text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.desafio_responder(p_codigo, p_nome, p_cor, p_lances, p_pts, p_aparelho) $$;
create function public.desafio_apagar(p_codigo text, p_aparelho text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.desafio_apagar(p_codigo, p_aparelho) $$;

revoke all on private.desafio, private.resposta from public, anon, authenticated;
revoke execute on function private.apelido(text), private.lance_serve(text, text, integer, text), private.desafio_ver(text, bytea), private.desafio_criar(text, integer, integer, text, text, text, integer, text), private.desafio_ler(text[], text), private.desafio_responder(text, text, text, text, integer, text), private.desafio_apagar(text, text) from public, anon, authenticated;
revoke execute on function public.desafio_criar(text, integer, integer, text, text, text, integer, text), public.desafio_ler(text[], text), public.desafio_responder(text, text, text, text, integer, text), public.desafio_apagar(text, text) from public, anon, authenticated;
grant execute on function private.desafio_criar(text, integer, integer, text, text, text, integer, text), private.desafio_ler(text[], text), private.desafio_responder(text, text, text, text, integer, text), private.desafio_apagar(text, text) to anon;
grant execute on function public.desafio_criar(text, integer, integer, text, text, text, integer, text), public.desafio_ler(text[], text), public.desafio_responder(text, text, text, text, integer, text), public.desafio_apagar(text, text) to anon;
