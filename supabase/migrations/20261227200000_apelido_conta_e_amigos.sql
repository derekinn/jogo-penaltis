-- Apelido, conta com senha opcional e amigos. O apelido fica preso ao progresso, não ao aparelho: quem entra na conta em outro lugar leva os amigos junto.
-- O código do progresso vira uma chave interna, que o jogo não mostra mais. Entrar com apelido e senha dá uma chave própria a cada aparelho.
create table private.sessao (
  chave     bytea primary key,            -- sha256 da chave do aparelho
  progresso bytea not null references private.progresso on update cascade on delete cascade,
  criado    timestamptz not null default now(),
  fora      boolean not null default false   -- a senha mudou: este aparelho precisa entrar de novo
);
create index sessao_progresso on private.sessao (progresso);
alter table private.sessao enable row level security;

create table private.conta (
  id        bigint generated always as identity primary key,
  progresso bytea not null unique references private.progresso on update cascade on delete cascade,
  apelido   text not null unique check (apelido ~ '^[a-z0-9_]{3,15}$'),
  senha     text,                         -- bcrypt; nulo enquanto a pessoa só tem apelido
  nome text not null, cor text not null,
  resumo    jsonb not null default '{}', visual jsonb,
  criado    timestamptz not null default now(), mudou timestamptz not null default now()
);
create index conta_busca on private.conta (apelido text_pattern_ops);
alter table private.conta enable row level security;

create table private.conta_dia (
  conta  bigint not null references private.conta on delete cascade,
  dia    date not null, lances text not null, pts integer not null,
  gols   smallint not null generated always as (length(replace(lances, '0', ''))) stored,
  primary key (conta, dia)                -- vale a primeira tentativa do dia
);
create index conta_dia_dia on private.conta_dia (dia);
alter table private.conta_dia enable row level security;

create table private.amizade (
  a bigint not null references private.conta on delete cascade, b bigint not null references private.conta on delete cascade,
  desde timestamptz not null default now(), primary key (a, b), check (a < b)
);
create index amizade_b on private.amizade (b);
alter table private.amizade enable row level security;

create table private.pedido (
  de bigint not null references private.conta on delete cascade, para bigint not null references private.conta on delete cascade,
  criado timestamptz not null default now(), primary key (de, para), check (de <> para)
);
create index pedido_para on private.pedido (para);
alter table private.pedido enable row level security;

create table private.bloqueio (
  quem bigint not null references private.conta on delete cascade, alvo bigint not null references private.conta on delete cascade,
  primary key (quem, alvo), check (quem <> alvo)
);
create index bloqueio_alvo on private.bloqueio (alvo);
alter table private.bloqueio enable row level security;

-- desafio mandado direto para um amigo, sem link
create table private.convite (
  desafio text not null references private.desafio on delete cascade,
  para bigint not null references private.conta on delete cascade, de bigint not null references private.conta on delete cascade,
  criado timestamptz not null default now(), feito boolean not null default false, primary key (desafio, para)
);
create index convite_para on private.convite (para);
create index convite_de on private.convite (de);
alter table private.convite enable row level security;

-- ───── de quem é a chave ─────
create function private.dono(p_codigo text) returns bytea language sql stable set search_path = '' as $$
  select coalesce((select p.codigo from private.progresso p where p.codigo = private.chave(p_codigo)), (select s.progresso from private.sessao s where s.chave = private.chave(p_codigo) and not s.fora))
$$;
-- por que não achei: 'saiu' quer dizer que a senha mudou em outro aparelho
create function private.sumiu(p_codigo text) returns text language sql stable set search_path = '' as $$
  select case when exists (select 1 from private.sessao s where s.chave = private.chave(p_codigo) and s.fora) then 'saiu' else 'nao_achei' end
$$;
create function private.codigo_novo() returns text language plpgsql volatile set search_path = '' as $$
declare letras constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; b bytea := extensions.gen_random_bytes(20); c text := '';
begin
  for i in 0..9 loop c := c || substr(letras, (get_byte(b, i * 2) * 256 + get_byte(b, i * 2 + 1)) % 31 + 1, 1); end loop;
  return 'GOL-' || left(c, 5) || '-' || right(c, 5);
end $$;

create or replace function private.salvar(p_codigo text, p_dados jsonb, p_rev integer, p_aparelho text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k bytea := private.dono(p_codigo); r private.progresso;
begin
  if not private.serve(p_dados, p_aparelho) then return jsonb_build_object('erro', 'invalido'); end if;
  if private.excedeu('salvar', 600, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  select * into r from private.progresso where codigo = k for update;
  if not found then return jsonb_build_object('erro', private.sumiu(p_codigo)); end if;
  if r.rev is distinct from p_rev and r.aparelho <> p_aparelho then return jsonb_build_object('erro', 'conflito', 'rev', r.rev, 'dados', r.dados); end if;
  update private.progresso set dados = p_dados, rev = r.rev + 1, aparelho = p_aparelho, mudado = now() where codigo = k;
  return jsonb_build_object('rev', r.rev + 1);
end $$;

create or replace function private.ler(p_codigo text, p_rev integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r private.progresso;
begin
  if private.excedeu('ler', 120, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  select * into r from private.progresso where codigo = private.dono(p_codigo);
  if not found then return jsonb_build_object('erro', private.sumiu(p_codigo)); end if;
  if r.rev = p_rev then return jsonb_build_object('rev', r.rev); end if;
  return jsonb_build_object('rev', r.rev, 'dados', r.dados);
end $$;

create or replace function private.apagar(p_codigo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if private.excedeu('apagar', 60, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  delete from private.progresso where codigo = private.dono(p_codigo);
  return jsonb_build_object('ok', true);
end $$;

-- ───── conta ─────
create function private.limpo(p text, p_max integer) returns text language sql immutable set search_path = '' as $$
  select btrim(left(btrim(regexp_replace(coalesce(p, ''), '[[:cntrl:]<>\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]', '', 'g')), p_max))
$$;
create function private.arroba(p text) returns text language sql immutable set search_path = '' as $$ select lower(regexp_replace(btrim(coalesce(p, '')), '^@', '')) $$;
create function private.conta_de(p_codigo text) returns private.conta language sql stable set search_path = '' as $$ select c.* from private.conta c where c.progresso = private.dono(p_codigo) $$;
create function private.sem_conta(p_codigo text) returns jsonb language sql stable set search_path = '' as $$ select jsonb_build_object('erro', case when private.dono(p_codigo) is null then private.sumiu(p_codigo) else 'sem_apelido' end) $$;

-- escolhe ou troca o apelido
create function private.conta_apelido(p_codigo text, p_apelido text, p_nome text, p_cor text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k bytea := private.dono(p_codigo); v text := private.arroba(p_apelido); c private.conta;
begin
  if v !~ '^[a-z0-9_]{3,15}$' or coalesce(p_cor !~ '^#[0-9a-fA-F]{6}$', true) then return jsonb_build_object('erro', 'invalido'); end if;
  if private.excedeu('c_apelido', 20, 3600) then return jsonb_build_object('erro', 'devagar'); end if;
  if k is null then return jsonb_build_object('erro', private.sumiu(p_codigo)); end if;
  if v ~ '^_+$' or v in ('admin', 'administrador', 'moderador', 'suporte', 'ajuda', 'nagaveta', 'na_gaveta', 'golnagaveta', 'sistema', 'oficial', 'voce') then return jsonb_build_object('erro', 'ocupado'); end if;
  begin
    insert into private.conta as x (progresso, apelido, nome, cor) values (k, v, private.apelido(p_nome), lower(p_cor)) on conflict (progresso) do update set apelido = excluded.apelido, nome = excluded.nome, cor = excluded.cor, mudou = now() returning * into c;
  exception when unique_violation then return jsonb_build_object('erro', 'ocupado'); end;
  return jsonb_build_object('apelido', c.apelido, 'senha', c.senha is not null);
end $$;

-- Cria a senha. Trocar por outra tira todos os aparelhos da conta e devolve uma chave nova para este.
create function private.conta_senha(p_codigo text, p_senha text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c private.conta; v_novo text;
begin
  if private.excedeu('c_senha', 10, 3600) then return jsonb_build_object('erro', 'devagar'); end if;
  c := private.conta_de(p_codigo); if c.id is null then return private.sem_conta(p_codigo); end if;
  if coalesce(length(p_senha), 0) < 8 then return jsonb_build_object('erro', 'curta'); end if;
  if octet_length(p_senha) > 72 then return jsonb_build_object('erro', 'longa'); end if;   -- o bcrypt ignora o que passa disso
  if lower(p_senha) ~ '^(.)\1*$' or position(c.apelido in lower(p_senha)) > 0 and length(p_senha) < length(c.apelido) + 4 or lower(p_senha) in ('12345678', '123456789', '1234567890', '87654321', 'senha123', 'senha1234', 'password', 'password1', 'qwertyui', 'qwerty123', 'flamengo', 'corinthians', 'palmeiras', 'saopaulo', 'futebol1', 'nagaveta') then return jsonb_build_object('erro', 'facil'); end if;
  perform 1 from private.progresso p where p.codigo = c.progresso for update;
  update private.conta set senha = extensions.crypt(p_senha, extensions.gen_salt('bf', 10)), mudou = now() where id = c.id;
  if c.senha is not null then
    v_novo := private.codigo_novo(); update private.sessao set fora = true where progresso = c.progresso;
    update private.progresso set codigo = private.chave(v_novo) where codigo = c.progresso;
    insert into private.sessao (chave, progresso, fora) values (c.progresso, private.chave(v_novo), true) on conflict (chave) do update set fora = true;
  end if;
  return jsonb_strip_nulls(jsonb_build_object('apelido', c.apelido, 'senha', true, 'codigo', v_novo));
end $$;

-- A mesma resposta para apelido que não existe, conta sem senha e senha errada. O limite por conta não depende de onde vem a tentativa.
create function private.conta_entrar(p_apelido text, p_senha text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v text := private.arroba(p_apelido); c private.conta; r private.progresso; v_quem bytea; v_n integer; v_novo text; v_bate boolean;
begin
  if v !~ '^[a-z0-9_]{3,15}$' or coalesce(octet_length(p_senha), 0) not between 1 and 200 then return jsonb_build_object('erro', 'nao_entrou'); end if;
  if private.excedeu('c_entrar', 10, 900) then return jsonb_build_object('erro', 'devagar'); end if;
  v_quem := extensions.digest('conta:' || v, 'sha256');
  insert into private.uso as u (quem, tipo, janela) values (v_quem, 'c_erro', to_timestamp(floor(extract(epoch from now()) / 900) * 900)) on conflict (quem, tipo, janela) do update set n = u.n + 1 returning u.n into v_n;
  if v_n > 10 then return jsonb_build_object('erro', 'devagar'); end if;
  select * into c from private.conta x where x.apelido = v;
  v_bate := extensions.crypt(p_senha, coalesce(c.senha, '$2a$10$abcdefghijklmnopqrstuuHYm6O4m9k1l7t6WqFq0yG1b2c3d4e5f')) = c.senha;   -- sem conta, gasta o mesmo tempo
  if v_bate is not true then return jsonb_build_object('erro', 'nao_entrou'); end if;
  delete from private.uso where quem = v_quem and tipo = 'c_erro';
  v_novo := private.codigo_novo(); insert into private.sessao (chave, progresso) values (private.chave(v_novo), c.progresso);
  delete from private.sessao s where s.progresso = c.progresso and s.chave not in (select x.chave from private.sessao x where x.progresso = c.progresso order by x.criado desc limit 30);
  select * into r from private.progresso p where p.codigo = c.progresso;
  return jsonb_build_object('codigo', v_novo, 'apelido', c.apelido, 'rev', r.rev, 'dados', r.dados);
end $$;

create function private.conta_sair(p_codigo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if private.excedeu('c_sair', 60, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  delete from private.sessao where chave = private.chave(p_codigo) and not fora;
  return jsonb_build_object('ok', true);
end $$;

-- larga o apelido e os amigos; o progresso fica
create function private.conta_apagar(p_codigo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if private.excedeu('c_apagar', 30, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  delete from private.conta where progresso = private.dono(p_codigo);
  return jsonb_build_object('ok', true);
end $$;

-- ───── amigos ─────
create function private.inteiro(p jsonb, p_chave text, p_max integer) returns integer language sql immutable set search_path = '' as $$ select case when p ->> p_chave ~ '^[0-9]{1,9}$' then least((p ->> p_chave)::integer, p_max) else 0 end $$;
create function private.amigos_de(p_eu bigint) returns table (id bigint) language sql stable set search_path = '' as $$ select a.b from private.amizade a where a.a = p_eu union all select a.a from private.amizade a where a.b = p_eu $$;
create function private.cartao(c private.conta) returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('apelido', c.apelido, 'nome', case when c.nome = 'Craque' then c.apelido else c.nome end, 'cor', c.cor, 'nv', coalesce((c.resumo -> 'nv')::integer, 1), 'clube', coalesce(c.resumo ->> 'clube', ''))
$$;

create function private.amizade_ver(p_eu bigint, p_ap bytea) returns jsonb
language sql stable set search_path = '' as $$
  with h as (select private.hoje() as hoje, date_trunc('week', private.hoje()::timestamp)::date as seg),
  g as (select c.* from private.conta c where c.id = p_eu or c.id in (select x.id from private.amigos_de(p_eu) x)),
  d as (select x.* from private.conta_dia x, h where x.conta in (select g.id from g) and x.dia between h.seg - 7 and h.hoje)
  select jsonb_build_object('hoje', h.hoje, 'eu', (select jsonb_build_object('apelido', c.apelido, 'senha', c.senha is not null) from private.conta c where c.id = p_eu),
    'membros', (select jsonb_agg(private.cartao(g::private.conta) || jsonb_build_object('eu', g.id = p_eu, 'visto', (g.mudou at time zone 'America/Sao_Paulo')::date, 'r', g.resumo,
        'dia', (select jsonb_build_object('l', d.lances, 'p', d.pts) from d where d.conta = g.id and d.dia = h.hoje),
        'sem', (select jsonb_build_object('g', sum(d.gols), 'p', sum(d.pts), 'n', count(*)) from d where d.conta = g.id and d.dia >= h.seg having count(*) > 0)) order by g.id <> p_eu, g.apelido) from g),
    'campeao', (select jsonb_build_object('nome', (private.cartao(g::private.conta)) ->> 'nome', 'eu', g.id = p_eu, 'g', q.s) from (select d.conta, sum(d.gols) as s, sum(d.pts) as p from d where d.dia < h.seg group by d.conta order by 2 desc, 3 desc limit 1) q join g on g.id = q.conta),
    'chegaram', coalesce((select jsonb_agg(private.cartao(c) order by p.criado desc) from private.pedido p join private.conta c on c.id = p.de where p.para = p_eu and not exists (select 1 from private.bloqueio b where b.quem = p_eu and b.alvo = p.de)), '[]'::jsonb),
    'mandei', coalesce((select jsonb_agg(private.cartao(c) order by p.criado desc) from private.pedido p join private.conta c on c.id = p.para where p.de = p_eu), '[]'::jsonb),
    'bloqueei', coalesce((select jsonb_agg(private.cartao(c) order by c.apelido) from private.bloqueio b join private.conta c on c.id = b.alvo where b.quem = p_eu), '[]'::jsonb),
    'desafios', coalesce((select jsonb_agg(x.j order by x.criado desc) from (select v.criado, private.cartao(c) || jsonb_build_object('codigo', d.codigo, 'modo', d.modo, 'nivel', d.nivel, 'lances', d.lances) as j from private.convite v join private.desafio d on d.codigo = v.desafio join private.conta c on c.id = v.de
        where v.para = p_eu and not v.feito and d.criado > now() - interval '60 days' and not exists (select 1 from private.resposta r where r.codigo = d.codigo and r.aparelho = p_ap) order by v.criado desc limit 20) x), '[]'::jsonb))
  from h
$$;

-- manda como estou e recebe os amigos, os pedidos e os desafios
create function private.amizade_sobe(p_codigo text, p_nome text, p_cor text, p_resumo jsonb, p_dias jsonb, p_visual jsonb, p_aparelho text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c private.conta; v_ap bytea; q jsonb := p_resumo; k jsonb;
begin
  if not private.turma_quem_serve(p_cor, p_aparelho) or jsonb_typeof(p_dias) is distinct from 'array' or jsonb_array_length(p_dias) > 8 or jsonb_typeof(q) is distinct from 'object' or octet_length(q::text) > 2000 then return jsonb_build_object('erro', 'invalido'); end if;
  if private.excedeu('a_sobe', 200, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  c := private.conta_de(p_codigo); if c.id is null then return private.sem_conta(p_codigo); end if;
  if random() < 0.03 then delete from private.conta_dia where dia < private.hoje() - 30; delete from private.sessao where fora and criado < now() - interval '1 year'; end if;
  v_ap := extensions.digest(p_aparelho, 'sha256'); k := case when jsonb_typeof(q -> 'carr') = 'object' then q -> 'carr' end;
  update private.conta set nome = private.apelido(p_nome), cor = lower(p_cor), mudou = now(), visual = case when private.visual_serve(p_visual) then p_visual end, resumo = jsonb_strip_nulls(jsonb_build_object(
    'nv', greatest(private.inteiro(q, 'nv', 999), 1), 'clube', private.limpo(q ->> 'clube', 24), 'bat', private.inteiro(q, 'bat', 99), 'def', private.inteiro(q, 'def', 99), 'gols', private.inteiro(q, 'gols', 99999999), 'copas', private.inteiro(q, 'copas', 99999),
    'trave', private.inteiro(q, 'trave', 9999), 'sobre', private.inteiro(q, 'sobre', 9999), 'emba', private.inteiro(q, 'emba', 99999), 'gol', private.inteiro(q, 'gol', 99999), 'jog', private.inteiro(q, 'jog', 99999),
    'carr', case when k is not null then jsonb_build_object('clube', private.limpo(k ->> 'clube', 24), 'ano', private.inteiro(k, 'ano', 9999), 'g', private.inteiro(k, 'g', 99999), 't', private.inteiro(k, 't', 9999), 'q', case when k ->> 'q' = 'g' then 'g' else 'b' end) end)) where id = c.id;
  insert into private.conta_dia (conta, dia, lances, pts)
    select c.id, private.hoje() - n, x.v ->> 'l', least((x.v ->> 'p')::integer, 6000) from generate_series(0, 7) n join jsonb_array_elements(p_dias) x(v) on x.v ->> 'd' = to_char(private.hoje() - n, 'YYYY-MM-DD')
    where x.v ->> 'l' ~ '^[01]{5}$' and x.v ->> 'p' ~ '^[0-9]{1,4}$' on conflict do nothing;
  update private.convite v set feito = true where v.para = c.id and not v.feito and exists (select 1 from private.resposta r where r.codigo = v.desafio and r.aparelho = v_ap);
  return private.amizade_ver(c.id, v_ap);
end $$;

-- começo do apelido, a partir de três letras. Funciona também para quem ainda não tem apelido, para mostrar o convite
create function private.amizade_busca(p_codigo text, p_texto text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v text := private.arroba(p_texto); c private.conta;
begin
  if v !~ '^[a-z0-9_]{3,15}$' then return jsonb_build_object('lista', '[]'::jsonb); end if;
  if private.excedeu('a_busca', 60, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  c := private.conta_de(p_codigo);
  return jsonb_build_object('lista', coalesce((select jsonb_agg(private.cartao(x::private.conta) || jsonb_build_object('estado', case when x.id = c.id then 'eu' when exists (select 1 from private.amizade a where a.a = least(x.id, c.id) and a.b = greatest(x.id, c.id)) then 'amigo'
      when exists (select 1 from private.pedido p where p.de = c.id and p.para = x.id) then 'mandei' when exists (select 1 from private.pedido p where p.de = x.id and p.para = c.id) then 'chegou' else '' end) order by x.apelido <> v, x.apelido)
    from (select t.* from private.conta t where t.apelido like replace(v, '_', '\_') || '%' order by t.apelido <> v, t.apelido limit 8) x), '[]'::jsonb));
end $$;

-- Pede amizade. Se o outro lado já tinha pedido, viram amigos na hora. Quem foi bloqueado não fica sabendo.
create function private.amizade_pede(p_codigo text, p_apelido text, p_aparelho text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c private.conta; o private.conta; v_ap bytea := extensions.digest(coalesce(p_aparelho, ''), 'sha256');
begin
  if private.excedeu('a_pede', 60, 3600) then return jsonb_build_object('erro', 'devagar'); end if;
  c := private.conta_de(p_codigo); if c.id is null then return private.sem_conta(p_codigo); end if;
  select * into o from private.conta x where x.apelido = private.arroba(p_apelido); if not found then return jsonb_build_object('erro', 'nao_existe'); end if;
  if o.id = c.id then return jsonb_build_object('erro', 'voce'); end if;
  perform 1 from private.conta x where x.id in (c.id, o.id) order by x.id for update;   -- em fila, para os limites valerem
  delete from private.bloqueio where quem = c.id and alvo = o.id;
  if exists (select 1 from private.amizade a where a.a = least(c.id, o.id) and a.b = greatest(c.id, o.id)) then return private.amizade_ver(c.id, v_ap); end if;
  if exists (select 1 from private.pedido p where p.de = o.id and p.para = c.id) then return private.amizade_responde(p_codigo, o.apelido, true, p_aparelho); end if;
  if (select count(*) from private.pedido p where p.de = c.id) >= 50 then return jsonb_build_object('erro', 'muitos'); end if;
  insert into private.pedido (de, para) values (c.id, o.id) on conflict do nothing;
  return private.amizade_ver(c.id, v_ap);
end $$;

create function private.amizade_responde(p_codigo text, p_apelido text, p_sim boolean, p_aparelho text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c private.conta; o private.conta; v_ap bytea := extensions.digest(coalesce(p_aparelho, ''), 'sha256');
begin
  if private.excedeu('a_responde', 100, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  c := private.conta_de(p_codigo); if c.id is null then return private.sem_conta(p_codigo); end if;
  select * into o from private.conta x where x.apelido = private.arroba(p_apelido); if not found then return jsonb_build_object('erro', 'nao_existe'); end if;
  perform 1 from private.conta x where x.id in (c.id, o.id) order by x.id for update;
  if p_sim and exists (select 1 from private.pedido p where p.de = o.id and p.para = c.id) then
    if (select count(*) from private.amigos_de(c.id)) >= 100 then return jsonb_build_object('erro', 'cheio'); end if;
    if (select count(*) from private.amigos_de(o.id)) >= 100 then return jsonb_build_object('erro', 'cheio_dele'); end if;
    insert into private.amizade (a, b) values (least(c.id, o.id), greatest(c.id, o.id)) on conflict do nothing; delete from private.pedido where de = c.id and para = o.id;
  end if;
  delete from private.pedido where de = o.id and para = c.id;
  return private.amizade_ver(c.id, v_ap);
end $$;

-- p_como: 'tira' desfaz a amizade ou o pedido, 'bloqueia' faz isso e não deixa mais pedir, 'solta' desbloqueia
create function private.amizade_tira(p_codigo text, p_apelido text, p_como text, p_aparelho text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c private.conta; o private.conta;
begin
  if private.excedeu('a_tira', 100, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  if p_como is null or p_como not in ('tira', 'bloqueia', 'solta') then return jsonb_build_object('erro', 'invalido'); end if;
  c := private.conta_de(p_codigo); if c.id is null then return private.sem_conta(p_codigo); end if;
  select * into o from private.conta x where x.apelido = private.arroba(p_apelido);
  if found and o.id <> c.id then
    if p_como = 'solta' then delete from private.bloqueio where quem = c.id and alvo = o.id;
      delete from private.pedido where de = o.id and para = c.id;
    else
      delete from private.amizade where a = least(c.id, o.id) and b = greatest(c.id, o.id);
      delete from private.pedido where (de = c.id and para = o.id) or (de = o.id and para = c.id);
      delete from private.convite where (de = c.id and para = o.id) or (de = o.id and para = c.id);
      if p_como = 'bloqueia' and (select count(*) from private.bloqueio b where b.quem = c.id) < 200 then insert into private.bloqueio (quem, alvo) values (c.id, o.id) on conflict do nothing; end if;
    end if;
  end if;
  return private.amizade_ver(c.id, extensions.digest(coalesce(p_aparelho, ''), 'sha256'));
end $$;

-- o craque do amigo, para mostrar ao lado do cartão dele
create function private.amizade_perfil(p_codigo text, p_apelido text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c private.conta; v jsonb;
begin
  if private.excedeu('a_perfil', 100, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  c := private.conta_de(p_codigo); if c.id is null then return private.sem_conta(p_codigo); end if;
  select jsonb_build_object('apelido', x.apelido, 'visual', x.visual) into v from private.conta x where x.apelido = private.arroba(p_apelido) and x.id in (select a.id from private.amigos_de(c.id) a);
  return coalesce(v, jsonb_build_object('erro', 'nao_existe'));
end $$;

-- manda um desafio que este aparelho criou para um amigo
create function private.amizade_desafia(p_codigo text, p_desafio text, p_apelido text, p_aparelho text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c private.conta; o bigint;
begin
  if private.excedeu('a_desafia', 60, 3600) then return jsonb_build_object('erro', 'devagar'); end if;
  c := private.conta_de(p_codigo); if c.id is null then return private.sem_conta(p_codigo); end if;
  select x.id into o from private.conta x where x.apelido = private.arroba(p_apelido) and x.id in (select a.id from private.amigos_de(c.id) a); if not found then return jsonb_build_object('erro', 'nao_amigo'); end if;
  if not exists (select 1 from private.desafio d where d.codigo = upper(p_desafio) and d.dono = extensions.digest(coalesce(p_aparelho, ''), 'sha256')) then return jsonb_build_object('erro', 'nao_achei'); end if;
  insert into private.convite (desafio, para, de) values (upper(p_desafio), o, c.id) on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;

create function private.amizade_dispensa(p_codigo text, p_desafio text, p_aparelho text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c private.conta;
begin
  if private.excedeu('a_tira', 100, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  c := private.conta_de(p_codigo); if c.id is null then return private.sem_conta(p_codigo); end if;
  update private.convite set feito = true where para = c.id and desafio = upper(p_desafio);
  return private.amizade_ver(c.id, extensions.digest(coalesce(p_aparelho, ''), 'sha256'));
end $$;

-- ───── portas públicas ─────
create function public.conta_apelido(p_codigo text, p_apelido text, p_nome text, p_cor text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.conta_apelido(p_codigo, p_apelido, p_nome, p_cor) $$;
create function public.conta_senha(p_codigo text, p_senha text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.conta_senha(p_codigo, p_senha) $$;
create function public.conta_entrar(p_apelido text, p_senha text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.conta_entrar(p_apelido, p_senha) $$;
create function public.conta_sair(p_codigo text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.conta_sair(p_codigo) $$;
create function public.conta_apagar(p_codigo text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.conta_apagar(p_codigo) $$;
create function public.amizade_sobe(p_codigo text, p_nome text, p_cor text, p_resumo jsonb, p_dias jsonb, p_visual jsonb, p_aparelho text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.amizade_sobe(p_codigo, p_nome, p_cor, p_resumo, p_dias, p_visual, p_aparelho) $$;
create function public.amizade_busca(p_codigo text, p_texto text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.amizade_busca(p_codigo, p_texto) $$;
create function public.amizade_pede(p_codigo text, p_apelido text, p_aparelho text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.amizade_pede(p_codigo, p_apelido, p_aparelho) $$;
create function public.amizade_responde(p_codigo text, p_apelido text, p_sim boolean, p_aparelho text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.amizade_responde(p_codigo, p_apelido, p_sim, p_aparelho) $$;
create function public.amizade_tira(p_codigo text, p_apelido text, p_como text, p_aparelho text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.amizade_tira(p_codigo, p_apelido, p_como, p_aparelho) $$;
create function public.amizade_perfil(p_codigo text, p_apelido text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.amizade_perfil(p_codigo, p_apelido) $$;
create function public.amizade_desafia(p_codigo text, p_desafio text, p_apelido text, p_aparelho text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.amizade_desafia(p_codigo, p_desafio, p_apelido, p_aparelho) $$;
create function public.amizade_dispensa(p_codigo text, p_desafio text, p_aparelho text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.amizade_dispensa(p_codigo, p_desafio, p_aparelho) $$;

revoke all on private.sessao, private.conta, private.conta_dia, private.amizade, private.pedido, private.bloqueio, private.convite from public, anon, authenticated;
revoke execute on function private.dono(text), private.sumiu(text), private.codigo_novo(), private.limpo(text, integer), private.arroba(text), private.conta_de(text), private.sem_conta(text), private.inteiro(jsonb, text, integer), private.amigos_de(bigint), private.cartao(private.conta), private.amizade_ver(bigint, bytea),
  private.conta_apelido(text, text, text, text), private.conta_senha(text, text), private.conta_entrar(text, text), private.conta_sair(text), private.conta_apagar(text), private.amizade_sobe(text, text, text, jsonb, jsonb, jsonb, text), private.amizade_busca(text, text), private.amizade_pede(text, text, text), private.amizade_responde(text, text, boolean, text), private.amizade_tira(text, text, text, text), private.amizade_perfil(text, text), private.amizade_desafia(text, text, text, text), private.amizade_dispensa(text, text, text),
  public.conta_apelido(text, text, text, text), public.conta_senha(text, text), public.conta_entrar(text, text), public.conta_sair(text), public.conta_apagar(text), public.amizade_sobe(text, text, text, jsonb, jsonb, jsonb, text), public.amizade_busca(text, text), public.amizade_pede(text, text, text), public.amizade_responde(text, text, boolean, text), public.amizade_tira(text, text, text, text), public.amizade_perfil(text, text), public.amizade_desafia(text, text, text, text), public.amizade_dispensa(text, text, text) from public, anon, authenticated;
grant execute on function private.conta_apelido(text, text, text, text), private.conta_senha(text, text), private.conta_entrar(text, text), private.conta_sair(text), private.conta_apagar(text), private.amizade_sobe(text, text, text, jsonb, jsonb, jsonb, text), private.amizade_busca(text, text), private.amizade_pede(text, text, text), private.amizade_responde(text, text, boolean, text), private.amizade_tira(text, text, text, text), private.amizade_perfil(text, text), private.amizade_desafia(text, text, text, text), private.amizade_dispensa(text, text, text),
  public.conta_apelido(text, text, text, text), public.conta_senha(text, text), public.conta_entrar(text, text), public.conta_sair(text), public.conta_apagar(text), public.amizade_sobe(text, text, text, jsonb, jsonb, jsonb, text), public.amizade_busca(text, text), public.amizade_pede(text, text, text), public.amizade_responde(text, text, boolean, text), public.amizade_tira(text, text, text, text), public.amizade_perfil(text, text), public.amizade_desafia(text, text, text, text), public.amizade_dispensa(text, text, text) to anon;
notify pgrst, 'reload schema';
