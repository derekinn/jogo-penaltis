-- Troca de figurinhas entre amigos. Cada conta guarda o álbum como um algarismo por figurinha (quantas tem, de 0 a 9). O álbum que vale é o do progresso; este espelho serve para o amigo ver as repetidas.
create table private.figura (
  conta bigint primary key references private.conta on delete cascade,
  q     text not null check (q ~ '^[0-9]*$' and length(q) <= 300), mudou timestamptz not null default now()
);
alter table private.figura enable row level security;

create table private.troca (
  id     bigint generated always as identity primary key,
  de     bigint not null references private.conta on delete cascade, para bigint not null references private.conta on delete cascade,
  dou    smallint not null check (dou between 0 and 299), quero smallint not null check (quero between 0 and 299),   -- quem propõe dá `dou` e recebe `quero`
  estado text not null default 'aberta' check (estado in ('aberta', 'feita', 'nao')),
  criado timestamptz not null default now(), fechou timestamptz,
  check (de <> para), check (dou <> quero)
);
create index troca_de on private.troca (de, estado); create index troca_para on private.troca (para, estado);
create unique index troca_igual on private.troca (de, para, dou, quero) where estado = 'aberta';
alter table private.troca enable row level security;

create function private.fig_tem(p_q text, p_n integer) returns integer language sql immutable set search_path = '' as $$ select coalesce(nullif(substr(p_q, p_n + 1, 1), ''), '0')::integer $$;
create function private.fig_poe(p_q text, p_n integer, p_d integer) returns text language sql immutable set search_path = '' as $$
  select overlay(x.q placing least(9, greatest(0, private.fig_tem(x.q, p_n) + p_d))::text from p_n + 1 for 1) from (select rpad(p_q, greatest(length(p_q), p_n + 1), '0') as q) x
$$;
-- quantas repetidas ainda estão livres, tirando as prometidas em propostas abertas
create function private.fig_livre(p_conta bigint, p_n integer) returns integer language sql stable set search_path = '' as $$
  select coalesce((select private.fig_tem(f.q, p_n) from private.figura f where f.conta = p_conta), 0) - 1 - (select count(*) from private.troca t where t.de = p_conta and t.dou = p_n and t.estado = 'aberta' and t.criado > now() - interval '7 days')::integer
$$;

-- meus pedidos abertos, os que chegaram, os que deram certo no último mês e o álbum dos amigos
create function private.album_ver(p_eu bigint) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'trocas', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'eu', t.de = p_eu, 'com', o.apelido, 'nome', private.cartao(o) ->> 'nome', 'dou', case when t.de = p_eu then t.dou else t.quero end, 'recebo', case when t.de = p_eu then t.quero else t.dou end, 'feita', t.estado = 'feita') order by t.id desc)
      from (select x.* from private.troca x where (x.de = p_eu or x.para = p_eu) and ((x.estado = 'aberta' and x.criado > now() - interval '7 days') or (x.estado = 'feita' and x.fechou > now() - interval '30 days')) order by x.id desc limit 150) t
      join private.conta o on o.id = case when t.de = p_eu then t.para else t.de end), '[]'::jsonb),
    'amigos', coalesce((select jsonb_object_agg(c.apelido, f.q) from private.amigos_de(p_eu) a join private.conta c on c.id = a.id join private.figura f on f.conta = a.id), '{}'::jsonb))
$$;

create function private.album_sobe(p_codigo text, p_q text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c private.conta;
begin
  if coalesce(p_q !~ '^[0-9]*$' or length(p_q) > 300, true) then return jsonb_build_object('erro', 'invalido'); end if;
  if private.excedeu('f_sobe', 200, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  c := private.conta_de(p_codigo); if c.id is null then return private.sem_conta(p_codigo); end if;
  insert into private.figura as f (conta, q) values (c.id, p_q) on conflict (conta) do update set q = excluded.q, mudou = now() where f.q <> excluded.q;
  if random() < 0.02 then delete from private.troca t where t.criado < now() - interval '45 days'; end if;
  return private.album_ver(c.id);
end $$;

create function private.album_propoe(p_codigo text, p_apelido text, p_dou integer, p_quero integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c private.conta; o private.conta;
begin
  if p_dou is null or p_quero is null or p_dou = p_quero or p_dou not between 0 and 299 or p_quero not between 0 and 299 then return jsonb_build_object('erro', 'invalido'); end if;
  if private.excedeu('f_propoe', 60, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  c := private.conta_de(p_codigo); if c.id is null then return private.sem_conta(p_codigo); end if;
  select x.* into o from private.conta x where x.apelido = private.arroba(p_apelido) and x.id in (select a.id from private.amigos_de(c.id) a); if not found then return jsonb_build_object('erro', 'nao_amigo'); end if;
  perform 1 from private.figura f where f.conta = c.id for update;   -- em fila: a mesma repetida não é prometida duas vezes
  if private.fig_livre(c.id, p_dou) < 1 then return jsonb_build_object('erro', 'sem_repetida'); end if;
  if private.fig_tem((select f.q from private.figura f where f.conta = o.id), p_quero) < 2 then return jsonb_build_object('erro', 'ele_nao_tem'); end if;
  if (select count(*) from private.troca t where t.de = c.id and t.estado = 'aberta' and t.criado > now() - interval '7 days') >= 20 then return jsonb_build_object('erro', 'muitas'); end if;
  delete from private.troca t where t.de = c.id and t.para = o.id and t.dou = p_dou and t.quero = p_quero and t.estado = 'aberta' and t.criado <= now() - interval '7 days';
  insert into private.troca (de, para, dou, quero) values (c.id, o.id, p_dou, p_quero) on conflict do nothing;
  return private.album_ver(c.id);
end $$;

-- quem recebeu aceita ou recusa; quem propôs só pode desistir
create function private.album_responde(p_codigo text, p_id bigint, p_sim boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c private.conta; t private.troca;
begin
  if private.excedeu('f_responde', 100, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  c := private.conta_de(p_codigo); if c.id is null then return private.sem_conta(p_codigo); end if;
  select x.* into t from private.troca x where x.id = p_id and (x.para = c.id or x.de = c.id) for update;
  if not found or t.estado = 'nao' or t.criado <= now() - interval '7 days' then return jsonb_build_object('erro', 'sumiu') || private.album_ver(c.id); end if;
  if t.estado = 'feita' then return private.album_ver(c.id); end if;
  if not coalesce(p_sim, false) then update private.troca set estado = 'nao', fechou = now() where id = t.id; return private.album_ver(c.id); end if;
  if t.para <> c.id then return jsonb_build_object('erro', 'invalido'); end if;
  perform 1 from private.figura f where f.conta in (t.de, t.para) order by f.conta for update;
  if private.fig_livre(t.para, t.quero) < 1 then return jsonb_build_object('erro', 'sem_repetida') || private.album_ver(c.id); end if;
  if private.fig_tem((select f.q from private.figura f where f.conta = t.de), t.dou) < 2 then update private.troca set estado = 'nao', fechou = now() where id = t.id; return jsonb_build_object('erro', 'ele_nao_tem') || private.album_ver(c.id); end if;
  update private.figura f set q = private.fig_poe(private.fig_poe(f.q, case when f.conta = t.de then t.dou else t.quero end, -1), case when f.conta = t.de then t.quero else t.dou end, 1), mudou = now() where f.conta in (t.de, t.para);
  update private.troca set estado = 'feita', fechou = now() where id = t.id;
  return private.album_ver(c.id);
end $$;

-- desfazer a amizade cancela o que estava em aberto
create function private.troca_fim() returns trigger language plpgsql set search_path = '' as $$ begin update private.troca set estado = 'nao', fechou = now() where estado = 'aberta' and ((de = old.a and para = old.b) or (de = old.b and para = old.a)); return null; end $$;
create trigger troca_fim after delete on private.amizade for each row execute function private.troca_fim();

create function public.album_sobe(p_codigo text, p_q text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.album_sobe(p_codigo, p_q) $$;
create function public.album_propoe(p_codigo text, p_apelido text, p_dou integer, p_quero integer) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.album_propoe(p_codigo, p_apelido, p_dou, p_quero) $$;
create function public.album_responde(p_codigo text, p_id bigint, p_sim boolean) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.album_responde(p_codigo, p_id, p_sim) $$;

revoke all on private.figura, private.troca from public, anon, authenticated;
revoke execute on function private.fig_tem(text, integer), private.fig_poe(text, integer, integer), private.fig_livre(bigint, integer), private.album_ver(bigint), private.troca_fim(), private.album_sobe(text, text), private.album_propoe(text, text, integer, integer), private.album_responde(text, bigint, boolean), public.album_sobe(text, text), public.album_propoe(text, text, integer, integer), public.album_responde(text, bigint, boolean) from public, anon, authenticated;
grant execute on function private.album_sobe(text, text), private.album_propoe(text, text, integer, integer), private.album_responde(text, bigint, boolean), public.album_sobe(text, text), public.album_propoe(text, text, integer, integer), public.album_responde(text, bigint, boolean) to anon;
notify pgrst, 'reload schema';
