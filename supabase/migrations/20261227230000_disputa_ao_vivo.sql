-- Disputa de pênaltis ao vivo entre amigos. A partida corre pelo Realtime, num canal com nome sorteado; o banco só cuida do convite.
-- canal: por onde o jogo aberto fica sabendo na hora que há convite. Quem descobrir o nome só consegue pedir para ele olhar de novo.
alter table private.conta add column canal uuid not null default gen_random_uuid();

create table private.chamada (
  para   bigint primary key references private.conta on delete cascade,      -- um convite por vez para cada pessoa
  de     bigint not null unique references private.conta on delete cascade,  -- e cada pessoa chama uma só
  sala   uuid not null default gen_random_uuid(),
  criado timestamptz not null default now(), check (de <> para)
);
alter table private.chamada enable row level security;

create function private.vivo_avisa(p_topico text, p_dados jsonb) returns void language plpgsql volatile set search_path = '' as $$
begin perform realtime.send(p_dados, 'j', p_topico, false); exception when others then null; end $$;   -- sem o aviso, o convite ainda chega no próximo sinal

create function private.chamada_para(p_id bigint) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('de', o.apelido, 'nome', o.nome, 'sala', x.sala) from private.chamada x join private.conta o on o.id = x.de where x.para = p_id and x.criado > now() - interval '45 seconds' and x.de in (select a.id from private.amigos_de(p_id) a)
$$;

create or replace function private.amizade_pulso(p_codigo text, p_onde text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c private.conta;
begin
  if p_onde is null or p_onde not in ('menu', 'jogo', 'fora') then return jsonb_build_object('erro', 'invalido'); end if;
  if private.excedeu('a_pulso', 150, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  c := private.conta_de(p_codigo); if c.id is null then return private.sem_conta(p_codigo); end if;
  update private.conta set visto = now(), onde = p_onde where id = c.id;
  if p_onde = 'fora' then return jsonb_build_object('ok', true); end if;
  return jsonb_build_object('canal', c.canal, 'vivo', private.chamada_para(c.id)) || jsonb_build_object(
    'v', md5(coalesce((select string_agg(x.id::text, ',' order by x.id) from private.amigos_de(c.id) x), '') || '|' || coalesce((select string_agg(p.de::text, ',' order by p.de) from private.pedido p where p.para = c.id), '') || '|' || coalesce((select string_agg(v.desafio, ',' order by v.desafio) from private.convite v where v.para = c.id and not v.feito), '')),
    'amigos', coalesce((select jsonb_object_agg(o.apelido, private.estado(o) || coalesce(n.j, '{}'::jsonb))
      from (select a.a, a.b, case when a.a = c.id then a.b else a.a end as id, case when a.a = c.id then a.lido_a else a.lido_b end as lido from private.amizade a where a.a = c.id or a.b = c.id) f join private.conta o on o.id = f.id
      left join lateral (select jsonb_build_object('n', count(*), 'u', left((array_agg(m.texto order by m.id desc))[1], 60)) as j from private.mensagem m where m.a = f.a and m.b = f.b and m.id > f.lido and m.de <> c.id having count(*) > 0) n on true), '{}'::jsonb));
end $$;

-- Chama um amigo. Se ele já estava me chamando, entro na sala dele em vez de abrir outra
create function private.vivo_chama(p_codigo text, p_apelido text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c private.conta; o private.conta; v_sala uuid;
begin
  if private.excedeu('v_chama', 40, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  c := private.conta_de(p_codigo); if c.id is null then return private.sem_conta(p_codigo); end if;
  select x.* into o from private.conta x where x.apelido = private.arroba(p_apelido) and x.id in (select a.id from private.amigos_de(c.id) a); if not found then return jsonb_build_object('erro', 'nao_amigo'); end if;
  perform pg_advisory_xact_lock(hashtextextended('vivo:' || least(c.id, o.id) || ':' || greatest(c.id, o.id), 0));   -- os dois chamando ao mesmo tempo
  delete from private.chamada where para = c.id and de = o.id and criado > now() - interval '45 seconds' returning sala into v_sala;
  if found then return jsonb_build_object('sala', v_sala, 'entra', true); end if;
  delete from private.chamada where de = c.id or criado < now() - interval '45 seconds';
  insert into private.chamada (para, de) values (o.id, c.id) on conflict do nothing returning sala into v_sala;
  if v_sala is null then return jsonb_build_object('erro', 'ocupado'); end if;
  perform private.vivo_avisa('u:' || o.canal, '{"e":"olha"}');
  return jsonb_build_object('sala', v_sala);
end $$;

-- Fecha o convite: quem recebeu aceita ou recusa; quem chamou desiste
create function private.vivo_fecha(p_codigo text, p_sala uuid, p_sim boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c private.conta; r private.chamada;
begin
  if private.excedeu('v_fecha', 80, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  c := private.conta_de(p_codigo); if c.id is null then return private.sem_conta(p_codigo); end if;
  delete from private.chamada x where x.sala = p_sala and (x.para = c.id or x.de = c.id) returning x.* into r;
  if not found or r.criado < now() - interval '60 seconds' then return jsonb_build_object('erro', 'acabou'); end if;
  if r.de = c.id then perform private.vivo_avisa('u:' || o.canal, '{"e":"olha"}') from private.conta o where o.id = r.para;
  elsif p_sim is not true then perform private.vivo_avisa('s:' || r.sala, '{"e":"nao"}'); end if;
  return jsonb_build_object('ok', true);
end $$;

create function public.vivo_chama(p_codigo text, p_apelido text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.vivo_chama(p_codigo, p_apelido) $$;
create function public.vivo_fecha(p_codigo text, p_sala uuid, p_sim boolean) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.vivo_fecha(p_codigo, p_sala, p_sim) $$;

revoke all on private.chamada from public, anon, authenticated;
revoke execute on function private.vivo_avisa(text, jsonb), private.chamada_para(bigint), private.vivo_chama(text, text), private.vivo_fecha(text, uuid, boolean), public.vivo_chama(text, text), public.vivo_fecha(text, uuid, boolean) from public, anon, authenticated;
grant execute on function private.vivo_chama(text, text), private.vivo_fecha(text, uuid, boolean), public.vivo_chama(text, text), public.vivo_fecha(text, uuid, boolean) to anon;
notify pgrst, 'reload schema';
