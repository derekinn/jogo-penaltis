-- Avisos no celular (Web Push). Cada aparelho que aceita guarda aqui o endereço que o navegador deu. Os gatilhos põem o aviso numa fila e a função `avisos` (supabase/functions/avisos) entrega.
-- De madrugada nada sai: o que acontece entre 22h e 9h (Brasília) espera até as 9h. Quem está com o jogo aberto não recebe aviso do que já está vendo.
create table private.inscricao (
  aparelho  bytea primary key,                                              -- sha256 do identificador do aparelho
  conta     bigint references private.conta on delete set null,
  endereco  text not null unique check (length(endereco) <= 600 and endereco ~ '^https://(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)/[!-~]+$'),
  p256dh    text not null check (p256dh ~ '^[A-Za-z0-9_-]{87}$'), auth text not null check (auth ~ '^[A-Za-z0-9_-]{22}$'),
  amigos    boolean not null default true,                                  -- avisos do que os outros fizeram; os lembretes quem manda é o próprio jogo
  mudou     timestamptz not null default now()
);
create index inscricao_conta on private.inscricao (conta);
alter table private.inscricao enable row level security;

-- a linha fica depois de entregue, para o mesmo aviso não sair duas vezes
create table private.aviso (
  id       bigint generated always as identity primary key,
  aparelho bytea not null references private.inscricao on delete cascade,
  chave    text not null, titulo text not null, texto text not null, abre text not null default '',
  agenda   boolean not null default false,
  quando   timestamptz not null, vence timestamptz not null,
  tentou   timestamptz, vezes smallint not null default 0, saiu timestamptz, criado timestamptz not null default now(),
  unique (aparelho, chave)
);
create index aviso_fila on private.aviso (quando) where saiu is null;
create index aviso_criado on private.aviso (criado);
alter table private.aviso enable row level security;

-- a senha com que o banco chama a função e o par de chaves que assina os avisos. O par nasce dentro da função, na primeira chamada
create table private.segredo (nome text primary key, valor text not null);
alter table private.segredo enable row level security;
insert into private.segredo values ('avisos', encode(extensions.gen_random_bytes(32), 'hex'));

create function private.hora_boa(p timestamptz) returns timestamptz language sql stable set search_path = '' as $$
  select case when extract(hour from x.l) < 9 then (date_trunc('day', x.l) + interval '9 hours') at time zone 'America/Sao_Paulo' when extract(hour from x.l) >= 22 then (date_trunc('day', x.l) + interval '33 hours') at time zone 'America/Sao_Paulo' else p end
  from (select p at time zone 'America/Sao_Paulo' as l) x
$$;

-- põe na fila de todos os aparelhos da conta, ou de um aparelho só. No máximo oito por dia em cada um
create function private.avisa(p_conta bigint, p_aparelho bytea, p_chave text, p_titulo text, p_texto text, p_abre text, p_vale interval default interval '1 day') returns void
language sql volatile set search_path = '' as $$
  insert into private.aviso (aparelho, chave, titulo, texto, abre, quando, vence)
    select i.aparelho, p_chave, left(p_titulo, 60), left(p_texto, 140), p_abre, private.hora_boa(now()), private.hora_boa(now()) + p_vale from private.inscricao i left join private.conta c on c.id = i.conta
    where (i.conta = p_conta or i.aparelho = p_aparelho) and i.amigos and not coalesce(c.onde <> 'fora' and c.visto > now() - interval '75 seconds', false)
      and (select count(*) from private.aviso a where a.aparelho = i.aparelho and not a.agenda and a.criado > now() - interval '1 day') < 8
    on conflict do nothing
$$;
create function private.quem(p_id bigint) returns text language sql stable set search_path = '' as $$ select private.cartao(c) ->> 'nome' from private.conta c where c.id = p_id $$;

-- ───── o que vira aviso. Um erro aqui nunca pode derrubar a jogada, a mensagem ou o convite de ninguém ─────
create function private.aviso_social() returns trigger language plpgsql set search_path = '' as $$
declare n integer;
begin
  begin
    if tg_table_name = 'pedido' then
      if not exists (select 1 from private.bloqueio b where b.quem = new.para and b.alvo = new.de) then perform private.avisa(new.para, null, 'pedido:' || new.de, 'Pedido de amizade', private.quem(new.de) || ' quer ser seu amigo.', 'gente', interval '3 days'); end if;
    elsif tg_table_name = 'convite' then
      select length(replace(d.lances, '0', '')) into n from private.desafio d where d.codigo = new.desafio;
      perform private.avisa(new.para, null, 'convite:' || new.desafio, 'Desafio de ' || private.quem(new.de), 'Fez ' || n || ' de 5. Consegue passar?', 'gente', interval '3 days');
    elsif tg_table_name = 'resposta' then
      perform private.avisa(null, d.dono, 'resposta:' || new.codigo || ':' || encode(new.aparelho, 'hex'), 'Responderam ao seu desafio', new.nome || ' fez ' || length(replace(new.lances, '0', '')) || ' de 5. Você fez ' || length(replace(d.lances, '0', '')) || '.', 'desafio') from private.desafio d where d.codigo = new.codigo and d.dono <> new.aparelho;
    elsif tg_table_name = 'mensagem' then   -- uma por pessoa a cada hora
      perform private.avisa(case when new.de = new.a then new.b else new.a end, null, 'mensagem:' || new.de || ':' || to_char(now(), 'YYYYMMDDHH24'), private.quem(new.de), new.texto, 'gente');
    elsif tg_table_name = 'troca' then
      if tg_op = 'INSERT' then perform private.avisa(new.para, null, 'troca:' || new.id, 'Troca de figurinhas', private.quem(new.de) || ' quer trocar uma figurinha com você.', 'album', interval '3 days');
      elsif new.estado = 'feita' then perform private.avisa(new.de, null, 'trocou:' || new.id, 'Troca feita', private.quem(new.para) || ' aceitou a sua troca. A figurinha nova já é sua.', 'album', interval '3 days'); end if;
    end if;
  exception when others then raise warning 'aviso: %', sqlerrm; end;
  return null;
end $$;
create trigger aviso_pedido after insert on private.pedido for each row execute function private.aviso_social();
create trigger aviso_convite after insert on private.convite for each row execute function private.aviso_social();
create trigger aviso_resposta after insert on private.resposta for each row execute function private.aviso_social();
create trigger aviso_mensagem after insert on private.mensagem for each row execute function private.aviso_social();
create trigger aviso_troca after insert on private.troca for each row execute function private.aviso_social();
create trigger aviso_trocou after update of estado on private.troca for each row when (old.estado = 'aberta' and new.estado = 'feita') execute function private.aviso_social();

-- alguém passou você no desafio de hoje: no máximo um por dia, venha da turma ou dos amigos
create function private.aviso_passou() returns trigger language plpgsql set search_path = '' as $$
declare k text := 'passou:' || new.dia;
begin
  if new.dia <> private.hoje() then return null; end if;
  begin
    if tg_table_name = 'diario' then
      perform private.avisa(null, x.aparelho, k, 'Passaram você', x.nome || ' fez ' || new.gols || ' de 5 no desafio de hoje e passou você.', 'turma', interval '6 hours')
        from (select distinct on (d.aparelho) d.aparelho, j.nome from private.membro eu join private.membro m on m.codigo = eu.codigo and m.aparelho <> eu.aparelho join private.diario d on d.aparelho = m.aparelho and d.dia = new.dia join private.jogador j on j.aparelho = new.aparelho where eu.aparelho = new.aparelho and (d.gols, d.pts) < (new.gols, new.pts)) x;
    else
      perform private.avisa(d.conta, null, k, 'Passaram você', private.quem(new.conta) || ' fez ' || new.gols || ' de 5 no desafio de hoje e passou você.', 'gente', interval '6 hours') from private.conta_dia d where d.conta in (select a.id from private.amigos_de(new.conta) a) and d.dia = new.dia and (d.gols, d.pts) < (new.gols, new.pts);
    end if;
  exception when others then raise warning 'aviso: %', sqlerrm; end;
  return null;
end $$;
create trigger aviso_passou after insert on private.diario for each row execute function private.aviso_passou();
create trigger aviso_passou after insert on private.conta_dia for each row execute function private.aviso_passou();

-- copa da turma: abriu, começou uma fase, acabou
create function private.aviso_copa() returns trigger language plpgsql set search_path = '' as $$
declare v_nome text; v_camp bytea;
begin
  begin
    select t.nome into v_nome from private.turma t where t.codigo = new.turma;
    if tg_op = 'INSERT' then
      perform private.avisa(null, m.aparelho, 'copa:' || new.id, 'Copa da turma', coalesce((select j.nome from private.jogador j where j.aparelho = new.criador), 'Alguém') || ' abriu uma copa em ' || v_nome || '. Entre antes do sorteio.', 'copa:' || new.turma) from private.membro m where m.codigo = new.turma and m.aparelho is distinct from new.criador;
    elsif new.estado = 'jogo' and new.fase <> old.fase then
      perform private.avisa(null, x.eu, 'copa:' || new.id || ':' || new.fase, case when new.fase = new.fases then 'Final da copa' else 'Copa da turma' end, 'Seu jogo é contra ' || coalesce(o.nome, 'alguém') || '. Vale até ' || to_char((new.prazo - interval '1 minute') at time zone 'America/Sao_Paulo', 'DD/MM') || ', meia-noite.', 'copa:' || new.turma)
        from (select j.a as eu, j.b as ele from private.copa_jogo j where j.copa = new.id and j.fase = new.fase and not j.pronto union all select j.b, j.a from private.copa_jogo j where j.copa = new.id and j.fase = new.fase and not j.pronto) x left join private.jogador o on o.aparelho = x.ele;
    elsif new.estado = 'fim' and old.estado <> 'fim' then
      select j.venceu into v_camp from private.copa_jogo j where j.copa = new.id and j.fase = new.fases;
      if v_camp is not null then perform private.avisa(null, g.aparelho, 'copa:' || new.id || ':fim', case when g.aparelho = v_camp then 'Você é campeão!' else 'A copa acabou' end, case when g.aparelho = v_camp then 'A copa de ' || v_nome || ' é sua. Venha buscar o prêmio.' else (select j.nome from private.jogador j where j.aparelho = v_camp) || ' ganhou a copa de ' || v_nome || '. Seu prêmio está guardado.' end, 'copa:' || new.turma, interval '3 days') from private.copa_gente g where g.copa = new.id; end if;
    end if;
  exception when others then raise warning 'aviso: %', sqlerrm; end;
  return null;
end $$;
create trigger aviso_copa after insert or update of estado, fase on private.copa for each row execute function private.aviso_copa();

-- a cada dez minutos: a copa anda sozinha no prazo e, nas últimas seis horas, lembra quem ainda não bateu
create function private.copas_andam() returns void language plpgsql set search_path = '' as $$
declare t text;
begin
  for t in select c.turma from private.copa c where c.estado <> 'fim' and c.prazo <= now() loop
    begin perform private.copa_anda(t); exception when others then raise warning 'copa %: %', t, sqlerrm; end;
  end loop;
  perform private.avisa(null, x.eu, 'copa:' || c.id || ':' || c.fase || ':falta', 'Falta você bater', 'Seu jogo da copa acaba à meia-noite.', 'copa:' || c.turma, interval '5 hours')
    from private.copa c join lateral (select j.a as eu from private.copa_jogo j where j.copa = c.id and j.fase = c.fase and not j.pronto and j.la is null union all select j.b from private.copa_jogo j where j.copa = c.id and j.fase = c.fase and not j.pronto and j.lb is null) x on x.eu is not null
    where c.estado = 'jogo' and c.prazo between now() + interval '2 hours' and now() + interval '6 hours';
end $$;

-- ───── o que o jogo chama ─────
-- a chave pública com que o navegador se inscreve. Nula enquanto a função ainda não rodou
create function private.avisos_chave() returns jsonb language sql stable security definer set search_path = '' as $$ select jsonb_build_object('chave', (select s.valor::jsonb ->> 'pub' from private.segredo s where s.nome = 'vapid')) $$;

-- Liga ou renova. Vem a cada abertura do jogo: o que estava na fila a pessoa já está vendo. A agenda são até oito lembretes que só dizem respeito a este aparelho
create function private.avisos_liga(p_codigo text, p_aparelho text, p_endereco text, p_p256dh text, p_auth text, p_amigos boolean, p_agenda jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_ap bytea := extensions.digest(coalesce(p_aparelho, ''), 'sha256'); v_conta bigint;
begin
  if coalesce(length(p_aparelho), 0) not between 12 and 64 or jsonb_typeof(p_agenda) is distinct from 'array' or jsonb_array_length(p_agenda) > 8 or octet_length(p_agenda::text) > 4000 then return jsonb_build_object('erro', 'invalido'); end if;
  if private.excedeu('v_liga', 120, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  select c.id into v_conta from private.conta c where c.progresso = private.dono(p_codigo);
  delete from private.inscricao where endereco = p_endereco and aparelho <> v_ap;   -- os dados do site foram apagados e o navegador manteve o endereço
  begin
    insert into private.inscricao (aparelho, conta, endereco, p256dh, auth, amigos) values (v_ap, v_conta, p_endereco, p_p256dh, p_auth, coalesce(p_amigos, true))
      on conflict (aparelho) do update set conta = excluded.conta, endereco = excluded.endereco, p256dh = excluded.p256dh, auth = excluded.auth, amigos = excluded.amigos, mudou = now();
  exception when check_violation or not_null_violation then return jsonb_build_object('erro', 'invalido'); end;
  update private.aviso set saiu = now() where aparelho = v_ap and saiu is null and not agenda;
  delete from private.aviso where aparelho = v_ap and agenda and saiu is null;
  insert into private.aviso (aparelho, chave, titulo, texto, abre, agenda, quando, vence)
    select v_ap, 'agenda:' || (x.v ->> 'k'), private.limpo(x.v ->> 't', 60), private.limpo(x.v ->> 'x', 140), case when x.v ->> 'a' ~ '^[a-z]{1,12}$' then x.v ->> 'a' else '' end, true, private.hora_boa(q.q), private.hora_boa(q.q) + interval '4 hours'
    from jsonb_array_elements(p_agenda) x(v) cross join lateral (select to_timestamp((x.v ->> 'q')::bigint) as q where x.v ->> 'q' ~ '^[0-9]{10}$') q
    where x.v ->> 'k' ~ '^[a-z0-9:-]{1,40}$' and coalesce(private.limpo(x.v ->> 't', 60), '') <> '' and coalesce(private.limpo(x.v ->> 'x', 140), '') <> '' and q.q between now() and now() + interval '15 days' on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;
create function private.avisos_desliga(p_aparelho text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if private.excedeu('v_liga', 120, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  delete from private.inscricao where aparelho = extensions.digest(coalesce(p_aparelho, ''), 'sha256'); return jsonb_build_object('ok', true);
end $$;

-- ───── o que só a função `avisos` chama ─────
create function private.avisos_senha(p text) returns boolean language sql stable set search_path = '' as $$ select coalesce(extensions.digest(p, 'sha256') = (select extensions.digest(s.valor, 'sha256') from private.segredo s where s.nome = 'avisos'), false) $$;
create function private.avisos_pega(p_senha text, p_par jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_par jsonb; v_fila jsonb;
begin
  if not private.avisos_senha(p_senha) then return jsonb_build_object('erro', 'senha'); end if;
  if p_par is not null then insert into private.segredo values ('vapid', p_par::text) on conflict do nothing; end if;
  select s.valor::jsonb into v_par from private.segredo s where s.nome = 'vapid'; if v_par is null then return jsonb_build_object('par', null, 'fila', '[]'::jsonb); end if;
  delete from private.aviso where saiu is null and vence < now();
  with p as (
      update private.aviso a set tentou = now(), vezes = a.vezes + 1 where a.id in (select x.id from private.aviso x where x.saiu is null and x.quando <= now() and x.vezes < 4 and (x.tentou is null or x.tentou < now() - interval '5 minutes') order by x.quando limit 40 for update skip locked) returning a.*)
    select jsonb_agg(jsonb_build_object('id', p.id, 'endereco', i.endereco, 'p256dh', i.p256dh, 'auth', i.auth, 'vale', greatest(60, floor(extract(epoch from p.vence - now()))::integer), 'corpo', jsonb_build_object('t', p.titulo, 'x', p.texto, 'a', p.abre, 'k', split_part(p.chave, ':', 1) || ':' || split_part(p.chave, ':', 2)))) into v_fila from p join private.inscricao i using (aparelho);
  return jsonb_build_object('par', v_par, 'fila', coalesce(v_fila, '[]'::jsonb));
end $$;
-- p_foi saiu; p_morto é endereço que não existe mais
create function private.avisos_fim(p_senha text, p_foi bigint[], p_morto bigint[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.avisos_senha(p_senha) then return jsonb_build_object('erro', 'senha'); end if;
  update private.aviso set saiu = now() where id = any (p_foi);
  delete from private.inscricao where aparelho in (select a.aparelho from private.aviso a where a.id = any (p_morto));
  return jsonb_build_object('ok', true);
end $$;

-- a cada minuto: só acorda a função se houver o que entregar, ou se o par de chaves ainda não nasceu
create function private.avisos_chama() returns void language plpgsql set search_path = '' as $$
begin
  if to_regnamespace('net') is null then return; end if;
  if exists (select 1 from private.segredo s where s.nome = 'vapid') and not exists (select 1 from private.aviso a where a.saiu is null and a.quando <= now() and a.vezes < 4 and (a.tentou is null or a.tentou < now() - interval '5 minutes')) then return; end if;
  execute $x$ select net.http_post(url := 'https://ztpovhedyrmrnqkjkxlu.supabase.co/functions/v1/avisos', body := '{}'::jsonb, headers := jsonb_build_object('content-type', 'application/json', 'x-avisos', (select s.valor from private.segredo s where s.nome = 'avisos')), timeout_milliseconds := 30000) $x$;
end $$;
create function private.avisos_limpa() returns void language plpgsql set search_path = '' as $$
begin
  delete from private.aviso where criado < now() - interval '40 days'; delete from private.inscricao where mudou < now() - interval '120 days';
  if to_regclass('cron.job_run_details') is not null then execute $x$ delete from cron.job_run_details where end_time < now() - interval '3 days' $x$; end if;
end $$;

create function public.avisos_chave() returns jsonb language sql stable security invoker set search_path = '' as $$ select private.avisos_chave() $$;
create function public.avisos_liga(p_codigo text, p_aparelho text, p_endereco text, p_p256dh text, p_auth text, p_amigos boolean, p_agenda jsonb) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.avisos_liga(p_codigo, p_aparelho, p_endereco, p_p256dh, p_auth, p_amigos, p_agenda) $$;
create function public.avisos_desliga(p_aparelho text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.avisos_desliga(p_aparelho) $$;
create function public.avisos_pega(p_senha text, p_par jsonb default null) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.avisos_pega(p_senha, p_par) $$;
create function public.avisos_fim(p_senha text, p_foi bigint[], p_morto bigint[]) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.avisos_fim(p_senha, p_foi, p_morto) $$;

revoke all on private.inscricao, private.aviso, private.segredo from public, anon, authenticated;
revoke execute on function private.hora_boa(timestamptz), private.avisa(bigint, bytea, text, text, text, text, interval), private.quem(bigint), private.aviso_social(), private.aviso_passou(), private.aviso_copa(), private.copas_andam(), private.avisos_chave(), private.avisos_liga(text, text, text, text, text, boolean, jsonb), private.avisos_desliga(text), private.avisos_senha(text), private.avisos_pega(text, jsonb), private.avisos_fim(text, bigint[], bigint[]), private.avisos_chama(), private.avisos_limpa(),
  public.avisos_chave(), public.avisos_liga(text, text, text, text, text, boolean, jsonb), public.avisos_desliga(text), public.avisos_pega(text, jsonb), public.avisos_fim(text, bigint[], bigint[]) from public, anon, authenticated;
grant execute on function private.avisos_chave(), private.avisos_liga(text, text, text, text, text, boolean, jsonb), private.avisos_desliga(text), public.avisos_chave(), public.avisos_liga(text, text, text, text, text, boolean, jsonb), public.avisos_desliga(text) to anon;
grant usage on schema private to service_role;
grant execute on function private.avisos_pega(text, jsonb), private.avisos_fim(text, bigint[], bigint[]), public.avisos_pega(text, jsonb), public.avisos_fim(text, bigint[], bigint[]) to service_role;

-- as tarefas de hora marcada só existem no banco de verdade; o Postgres dos testes não tem essas extensões
do $$ begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') and exists (select 1 from pg_available_extensions where name = 'pg_net') then
    create extension if not exists pg_net with schema extensions; create extension if not exists pg_cron;
    execute $x$ select cron.schedule('avisos', '* * * * *', 'select private.avisos_chama()'), cron.schedule('copas', '*/10 * * * *', 'select private.copas_andam()'), cron.schedule('avisos-limpa', '17 6 * * *', 'select private.avisos_limpa()') $x$;
  end if;
end $$;
notify pgrst, 'reload schema';
