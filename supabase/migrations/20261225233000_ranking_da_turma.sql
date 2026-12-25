-- Ranking entre amigos: turmas por link. Guarda apelido, cor da camisa, resultados do desafio do dia (30 dias) e dois recordes. O aparelho é um identificador aleatório, guardado como sha256.
create table private.jogador (
  aparelho bytea primary key,
  nome text not null, cor text not null,
  trave integer not null default 0, sobre integer not null default 0,
  mudou timestamptz not null default now()
);
create index jogador_mudou on private.jogador (mudou);
alter table private.jogador enable row level security;

create table private.turma (codigo text primary key, nome text not null, criado timestamptz not null default now());
alter table private.turma enable row level security;

create table private.membro (
  codigo   text not null references private.turma on delete cascade,
  aparelho bytea not null references private.jogador on delete cascade,
  entrou   timestamptz not null default clock_timestamp(),     -- quem entrou primeiro cuida da turma
  primary key (codigo, aparelho)
);
create index membro_aparelho on private.membro (aparelho);
alter table private.membro enable row level security;

create table private.diario (
  aparelho bytea not null references private.jogador on delete cascade,
  dia      date not null,
  lances   text not null, pts integer not null,
  gols     smallint not null generated always as (length(replace(lances, '0', ''))) stored,
  primary key (aparelho, dia)            -- vale a primeira tentativa do dia
);
create index diario_dia on private.diario (dia);
alter table private.diario enable row level security;

create function private.hoje() returns date language sql stable set search_path = '' as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;
-- identifica alguém dentro de uma turma sem mostrar o aparelho
create function private.cracha(p_codigo text, p_ap bytea) returns text language sql immutable set search_path = '' as $$ select left(encode(extensions.digest(convert_to(p_codigo, 'UTF8') || p_ap, 'sha256'), 'hex'), 16) $$;

create function private.turma_ver(p_codigo text, p_eu bytea) returns jsonb
language sql stable set search_path = '' as $$
  with c as (select private.hoje() as hoje, date_trunc('week', private.hoje()::timestamp)::date as seg),
  g as (select m.aparelho, m.entrou, j.nome, j.cor, j.trave, j.sobre from private.membro m join private.jogador j using (aparelho) where m.codigo = p_codigo),
  d as (select x.* from private.diario x, c where x.aparelho in (select g.aparelho from g) and x.dia between c.seg - 7 and c.hoje)
  select jsonb_build_object('codigo', t.codigo, 'nome', t.nome, 'hoje', c.hoje, 'minha', p_eu = (select g.aparelho from g order by g.entrou limit 1),
    'membros', (select jsonb_agg(jsonb_build_object('id', private.cracha(p_codigo, g.aparelho), 'eu', g.aparelho = p_eu, 'nome', g.nome, 'cor', g.cor, 'trave', g.trave, 'sobre', g.sobre,
        'dia', (select jsonb_build_object('l', d.lances, 'p', d.pts) from d where d.aparelho = g.aparelho and d.dia = c.hoje),
        'sem', (select jsonb_build_object('g', sum(d.gols), 'p', sum(d.pts), 'n', count(*)) from d where d.aparelho = g.aparelho and d.dia >= c.seg having count(*) > 0)) order by g.entrou) from g),
    'campeao', (select jsonb_build_object('nome', g.nome, 'eu', g.aparelho = p_eu, 'g', sum(d.gols)) from d join g using (aparelho) where d.dia < c.seg group by g.aparelho, g.nome order by sum(d.gols) desc, sum(d.pts) desc limit 1))
  from private.turma t, c where t.codigo = p_codigo
$$;

create function private.jogador_grava(p_eu bytea, p_nome text, p_cor text) returns void
language sql set search_path = '' as $$
  insert into private.jogador as j (aparelho, nome, cor) values (p_eu, private.apelido(p_nome), lower(p_cor)) on conflict (aparelho) do update set nome = excluded.nome, cor = excluded.cor, mudou = now()
$$;

create function private.turma_quem_serve(p_cor text, p_aparelho text) returns boolean language sql immutable set search_path = '' as $$ select coalesce(p_cor ~ '^#[0-9a-fA-F]{6}$' and p_aparelho ~ '^[a-z0-9]{8,32}$', false) $$;

create function private.turma_criar(p_turma text, p_nome text, p_cor text, p_aparelho text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare letras constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; b bytea; c text; v_eu bytea; v_nome text;
begin
  v_nome := btrim(left(btrim(regexp_replace(coalesce(p_turma, ''), '[[:cntrl:]<>\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]', '', 'g')), 20));
  if not private.turma_quem_serve(p_cor, p_aparelho) or v_nome = '' then return jsonb_build_object('erro', 'invalido'); end if;
  if private.excedeu('t_criar', 20, 3600) then return jsonb_build_object('erro', 'devagar'); end if;
  if random() < 0.05 then
    delete from private.diario where dia < private.hoje() - 30; delete from private.jogador where mudou < now() - interval '180 days';
    delete from private.turma t where t.criado < now() - interval '1 day' and not exists (select 1 from private.membro m where m.codigo = t.codigo);
  end if;
  v_eu := extensions.digest(p_aparelho, 'sha256'); perform private.jogador_grava(v_eu, p_nome, p_cor); perform 1 from private.jogador j where j.aparelho = v_eu for update;   -- em fila, para o limite valer
  if (select count(*) from private.membro m where m.aparelho = v_eu) >= 3 then return jsonb_build_object('erro', 'muitas'); end if;
  for t in 1..5 loop
    b := extensions.gen_random_bytes(16); c := '';
    for i in 0..7 loop c := c || substr(letras, (get_byte(b, i * 2) * 256 + get_byte(b, i * 2 + 1)) % 31 + 1, 1); end loop;
    insert into private.turma (codigo, nome) values (c, v_nome) on conflict do nothing;
    if found then insert into private.membro (codigo, aparelho) values (c, v_eu); return private.turma_ver(c, v_eu); end if;
  end loop;
  return jsonb_build_object('erro', 'tente');
end $$;

-- o que o convite mostra antes de a pessoa entrar
create function private.turma_espiar(p_codigo text, p_aparelho text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c text := upper(coalesce(p_codigo, '')); v_eu bytea := extensions.digest(coalesce(p_aparelho, ''), 'sha256');
begin
  if private.excedeu('t_espiar', 60, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  return coalesce((select jsonb_build_object('codigo', t.codigo, 'nome', t.nome, 'total', (select count(*) from private.membro m where m.codigo = c), 'dentro', exists (select 1 from private.membro m where m.codigo = c and m.aparelho = v_eu),
    'nomes', coalesce((select jsonb_agg(x.nome) from (select j.nome from private.membro m join private.jogador j using (aparelho) where m.codigo = c order by m.entrou limit 4) x), '[]'::jsonb)) from private.turma t where t.codigo = c), jsonb_build_object('erro', 'nao_achei'));
end $$;

create function private.turma_entrar(p_codigo text, p_nome text, p_cor text, p_aparelho text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c text := upper(coalesce(p_codigo, '')); v_eu bytea;
begin
  if not private.turma_quem_serve(p_cor, p_aparelho) then return jsonb_build_object('erro', 'invalido'); end if;
  if private.excedeu('t_entrar', 40, 3600) then return jsonb_build_object('erro', 'devagar'); end if;
  v_eu := extensions.digest(p_aparelho, 'sha256');
  perform 1 from private.turma t where t.codigo = c for update; if not found then return jsonb_build_object('erro', 'nao_achei'); end if;
  perform private.jogador_grava(v_eu, p_nome, p_cor); perform 1 from private.jogador j where j.aparelho = v_eu for update;
  if not exists (select 1 from private.membro m where m.codigo = c and m.aparelho = v_eu) then
    if (select count(*) from private.membro m where m.codigo = c) >= 50 then return jsonb_build_object('erro', 'cheia'); end if;
    if (select count(*) from private.membro m where m.aparelho = v_eu) >= 3 then return jsonb_build_object('erro', 'muitas'); end if;
    insert into private.membro (codigo, aparelho) values (c, v_eu);
  end if;
  return private.turma_ver(c, v_eu);
end $$;

-- manda os últimos resultados e recebe todas as turmas da pessoa. Quem não está em turma nenhuma não grava nada
create function private.turma_atualizar(p_nome text, p_cor text, p_dias jsonb, p_trave integer, p_sobre integer, p_aparelho text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_eu bytea;
begin
  if not private.turma_quem_serve(p_cor, p_aparelho) or jsonb_typeof(p_dias) is distinct from 'array' or jsonb_array_length(p_dias) > 8 then return jsonb_build_object('erro', 'invalido'); end if;
  if private.excedeu('t_atualizar', 200, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  v_eu := extensions.digest(p_aparelho, 'sha256');
  if not exists (select 1 from private.membro m where m.aparelho = v_eu) then return jsonb_build_object('lista', '[]'::jsonb); end if;
  update private.jogador set nome = private.apelido(p_nome), cor = lower(p_cor), trave = least(greatest(coalesce(p_trave, 0), 0), 9999), sobre = least(greatest(coalesce(p_sobre, 0), 0), 9999), mudou = now() where aparelho = v_eu;
  insert into private.diario (aparelho, dia, lances, pts)
    select v_eu, private.hoje() - n, x.v ->> 'l', least((x.v ->> 'p')::integer, 6000) from generate_series(0, 7) n join jsonb_array_elements(p_dias) x(v) on x.v ->> 'd' = to_char(private.hoje() - n, 'YYYY-MM-DD')
    where x.v ->> 'l' ~ '^[01]{5}$' and x.v ->> 'p' ~ '^[0-9]{1,4}$' on conflict do nothing;
  return jsonb_build_object('lista', coalesce((select jsonb_agg(private.turma_ver(m.codigo, v_eu) order by m.entrou) from private.membro m where m.aparelho = v_eu), '[]'::jsonb));
end $$;

-- sem p_id a pessoa sai; com p_id, quem cuida da turma tira alguém. Sem p_codigo, apaga tudo o que é dela
create function private.turma_sair(p_codigo text, p_id text, p_aparelho text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c text := upper(p_codigo); v_eu bytea := extensions.digest(coalesce(p_aparelho, ''), 'sha256'); v_c text[];
begin
  if private.excedeu('t_sair', 60, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  if c is null then
    select array_agg(m.codigo) into v_c from private.membro m where m.aparelho = v_eu; delete from private.jogador where aparelho = v_eu;
  else
    v_c := array[c]; perform 1 from private.turma t where t.codigo = c for update;
    if p_id is null then delete from private.membro where codigo = c and aparelho = v_eu;
    elsif v_eu = (select m.aparelho from private.membro m where m.codigo = c order by m.entrou limit 1) then delete from private.membro m where m.codigo = c and m.aparelho <> v_eu and private.cracha(c, m.aparelho) = p_id;
    else return jsonb_build_object('erro', 'invalido'); end if;
    if p_id is null and not exists (select 1 from private.membro m where m.aparelho = v_eu) then delete from private.jogador where aparelho = v_eu; end if;
  end if;
  delete from private.turma t where t.codigo = any (v_c) and not exists (select 1 from private.membro m where m.codigo = t.codigo);
  return jsonb_build_object('ok', true);
end $$;

create function public.turma_criar(p_turma text, p_nome text, p_cor text, p_aparelho text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.turma_criar(p_turma, p_nome, p_cor, p_aparelho) $$;
create function public.turma_espiar(p_codigo text, p_aparelho text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.turma_espiar(p_codigo, p_aparelho) $$;
create function public.turma_entrar(p_codigo text, p_nome text, p_cor text, p_aparelho text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.turma_entrar(p_codigo, p_nome, p_cor, p_aparelho) $$;
create function public.turma_atualizar(p_nome text, p_cor text, p_dias jsonb, p_trave integer, p_sobre integer, p_aparelho text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.turma_atualizar(p_nome, p_cor, p_dias, p_trave, p_sobre, p_aparelho) $$;
create function public.turma_sair(p_codigo text, p_id text, p_aparelho text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.turma_sair(p_codigo, p_id, p_aparelho) $$;

revoke all on private.jogador, private.turma, private.membro, private.diario from public, anon, authenticated;
revoke execute on function private.hoje(), private.cracha(text, bytea), private.turma_ver(text, bytea), private.jogador_grava(bytea, text, text), private.turma_quem_serve(text, text),
  private.turma_criar(text, text, text, text), private.turma_espiar(text, text), private.turma_entrar(text, text, text, text), private.turma_atualizar(text, text, jsonb, integer, integer, text), private.turma_sair(text, text, text),
  public.turma_criar(text, text, text, text), public.turma_espiar(text, text), public.turma_entrar(text, text, text, text), public.turma_atualizar(text, text, jsonb, integer, integer, text), public.turma_sair(text, text, text) from public, anon, authenticated;
grant execute on function private.turma_criar(text, text, text, text), private.turma_espiar(text, text), private.turma_entrar(text, text, text, text), private.turma_atualizar(text, text, jsonb, integer, integer, text), private.turma_sair(text, text, text),
  public.turma_criar(text, text, text, text), public.turma_espiar(text, text), public.turma_entrar(text, text, text, text), public.turma_atualizar(text, text, jsonb, integer, integer, text), public.turma_sair(text, text, text) to anon;
