-- Copa da turma: mata-mata entre quem está na mesma turma. Cada fase são cinco cobranças iguais para os dois; cada um bate quando puder, até o prazo. Não há tarefa agendada: quem abre a turma faz a copa andar.
create table private.copa (
  id      bigint generated always as identity primary key,
  turma   text not null references private.turma on delete cascade,
  estado  text not null default 'inscricao' check (estado in ('inscricao', 'jogo', 'fim')),
  criador bytea references private.jogador on delete set null,
  semente integer not null default (random() * 2000000000)::integer,
  fase smallint not null default 0, fases smallint not null default 0,
  prazo   timestamptz not null, criado timestamptz not null default now()
);
create unique index copa_uma on private.copa (turma) where estado <> 'fim';
create index copa_turma on private.copa (turma, id); create index copa_criador on private.copa (criador);
alter table private.copa enable row level security;

create table private.copa_gente (
  copa     bigint not null references private.copa on delete cascade,
  aparelho bytea not null references private.jogador on delete cascade,
  entrou   timestamptz not null default clock_timestamp(),
  primary key (copa, aparelho)
);
create index copa_gente_ap on private.copa_gente (aparelho);
alter table private.copa_gente enable row level security;

-- sem um dos lados, o outro passa direto
create table private.copa_jogo (
  copa bigint not null references private.copa on delete cascade, fase smallint not null, pos smallint not null,
  a bytea references private.jogador on delete set null, b bytea references private.jogador on delete set null,
  la text, pa integer, ta timestamptz, lb text, pb integer, tb timestamptz,
  venceu bytea references private.jogador on delete set null, pronto boolean not null default false,
  primary key (copa, fase, pos)
);
create index copa_jogo_a on private.copa_jogo (a); create index copa_jogo_b on private.copa_jogo (b); create index copa_jogo_v on private.copa_jogo (venceu);
alter table private.copa_jogo enable row level security;

-- a fase vai até o fim do dia seguinte, no horário de Brasília
create function private.copa_prazo(p_dias integer) returns timestamptz language sql stable set search_path = '' as $$ select ((private.hoje() + p_dias)::timestamp at time zone 'America/Sao_Paulo') $$;
-- positivo quando `a` leva: gols, depois pontos, depois quem bateu primeiro. Quem não bateu perde; se ninguém bateu, ninguém passa
create function private.copa_vence(j private.copa_jogo) returns bytea language sql immutable set search_path = '' as $$
  select case when j.a is null or j.b is null then coalesce(j.a, j.b) when j.la is null and j.lb is null then null when j.lb is null then j.a when j.la is null then j.b
    when (length(replace(j.la, '0', '')), j.pa, -extract(epoch from j.ta)) >= (length(replace(j.lb, '0', '')), j.pb, -extract(epoch from j.tb)) then j.a else j.b end
$$;

create function private.copa_sorteia(p_id bigint) returns void
language plpgsql set search_path = '' as $$
declare n integer; s integer := 2; k integer := 1;
begin
  select count(*) into n from private.copa_gente g where g.copa = p_id;
  while s < n loop s := s * 2; k := k + 1; end loop;
  -- primeiro um em cada jogo, depois os adversários: quem sobra sem adversário passa direto, e nunca há jogo vazio
  insert into private.copa_jogo (copa, fase, pos, a, b)
    select p_id, 1, x.i, (array_agg(x.aparelho) filter (where x.r <= s / 2))[1], (array_agg(x.aparelho) filter (where x.r > s / 2))[1]
    from (select g.aparelho, row_number() over () as r, (row_number() over () - 1) % (s / 2) as i from (select z.aparelho from private.copa_gente z where z.copa = p_id order by random()) g) x group by x.i;
  update private.copa_jogo set venceu = coalesce(a, b), pronto = true where copa = p_id and fase = 1 and (a is null or b is null);
  update private.copa set estado = 'jogo', fase = 1, fases = k, prazo = private.copa_prazo(2) where id = p_id;
end $$;

-- fecha o que já pode fechar e monta a fase seguinte
create function private.copa_anda(p_turma text) returns void
language plpgsql set search_path = '' as $$
declare c private.copa;
begin
  select x.* into c from private.copa x where x.turma = p_turma and x.estado <> 'fim' for update; if not found then return; end if;
  if c.estado = 'inscricao' then
    if c.prazo > now() then return; end if;
    if (select count(*) from private.copa_gente g where g.copa = c.id) < 2 then delete from private.copa where id = c.id; return; end if;
    perform private.copa_sorteia(c.id); return;
  end if;
  loop
    update private.copa_jogo j set venceu = private.copa_vence(j), pronto = true where j.copa = c.id and j.fase = c.fase and not j.pronto and (c.prazo <= now() or (j.la is not null and j.lb is not null) or j.a is null or j.b is null);
    if exists (select 1 from private.copa_jogo j where j.copa = c.id and j.fase = c.fase and not j.pronto) then return; end if;
    if c.fase >= c.fases then update private.copa set estado = 'fim' where id = c.id; return; end if;
    insert into private.copa_jogo (copa, fase, pos, a, b)
      select c.id, c.fase + 1, x.pos, x.a, x.b from (select j.pos / 2 as pos, (array_agg(j.venceu order by j.pos))[1] as a, (array_agg(j.venceu order by j.pos))[2] as b from private.copa_jogo j where j.copa = c.id and j.fase = c.fase group by j.pos / 2) x;
    update private.copa_jogo set venceu = coalesce(a, b), pronto = true where copa = c.id and fase = c.fase + 1 and (a is null or b is null);
    update private.copa set fase = fase + 1, prazo = private.copa_prazo(2) where id = c.id returning * into c;
  end loop;
end $$;

-- o resultado do outro só aparece quando o jogo fecha; antes disso, só se ele já bateu
create function private.copa_ver(p_turma text, p_eu bytea) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('copa', (select jsonb_build_object('id', c.id, 'estado', c.estado, 'minha', c.criador is not distinct from p_eu, 'semente', c.semente, 'fase', c.fase, 'fases', c.fases, 'prazo', floor(extract(epoch from c.prazo))::bigint, 'dentro', exists (select 1 from private.copa_gente g where g.copa = c.id and g.aparelho = p_eu),
      'gente', coalesce((select jsonb_agg(jsonb_build_object('id', private.cracha(p_turma, g.aparelho), 'nome', j.nome, 'cor', j.cor, 'eu', g.aparelho = p_eu) order by g.entrou) from private.copa_gente g join private.jogador j using (aparelho) where g.copa = c.id), '[]'::jsonb),
      'jogos', coalesce((select jsonb_agg(jsonb_build_object('f', j.fase, 'p', j.pos, 'a', private.cracha(p_turma, j.a), 'b', private.cracha(p_turma, j.b), 'ja', j.la is not null, 'jb', j.lb is not null, 'ok', j.pronto, 'v', private.cracha(p_turma, j.venceu))
          || case when j.pronto or j.a = p_eu then jsonb_build_object('la', j.la, 'pa', j.pa) else '{}'::jsonb end || case when j.pronto or j.b = p_eu then jsonb_build_object('lb', j.lb, 'pb', j.pb) else '{}'::jsonb end order by j.fase, j.pos) from private.copa_jogo j where j.copa = c.id), '[]'::jsonb))
    from private.copa c where c.turma = p_turma order by c.id desc limit 1))
$$;

-- quem sou e se estou na turma
create function private.copa_eu(p_turma text, p_aparelho text) returns bytea language sql stable set search_path = '' as $$ select m.aparelho from private.membro m where m.codigo = p_turma and m.aparelho = extensions.digest(coalesce(p_aparelho, ''), 'sha256') $$;

create function private.copa_turma(p_turma text, p_faz text, p_aparelho text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare t text := upper(coalesce(p_turma, '')); v_eu bytea; c private.copa;
begin
  if p_faz is null or p_faz not in ('ver', 'criar', 'entrar', 'sair', 'comecar') then return jsonb_build_object('erro', 'invalido'); end if;
  if private.excedeu('copa', 300, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  v_eu := private.copa_eu(t, p_aparelho); if v_eu is null then return jsonb_build_object('erro', 'fora'); end if;
  perform private.copa_anda(t);
  if p_faz = 'criar' then
    if (select count(*) from private.membro m where m.codigo = t) < 2 then return jsonb_build_object('erro', 'poucos'); end if;
    insert into private.copa (turma, criador, prazo) values (t, v_eu, private.copa_prazo(2)) on conflict do nothing returning * into c;
    if c.id is not null then insert into private.copa_gente (copa, aparelho) values (c.id, v_eu); delete from private.copa x where x.turma = t and x.estado = 'fim' and x.id < c.id and x.criado < now() - interval '60 days'; end if;
  elsif p_faz <> 'ver' then
    select x.* into c from private.copa x where x.turma = t and x.estado = 'inscricao' for update; if not found then return jsonb_build_object('erro', 'comecou') || private.copa_ver(t, v_eu); end if;
    if p_faz = 'entrar' then
      if not exists (select 1 from private.copa_gente g where g.copa = c.id and g.aparelho = v_eu) and (select count(*) from private.copa_gente g where g.copa = c.id) >= 16 then return jsonb_build_object('erro', 'cheia'); end if;
      insert into private.copa_gente (copa, aparelho) values (c.id, v_eu) on conflict do nothing;
    elsif p_faz = 'sair' then
      delete from private.copa_gente g where g.copa = c.id and g.aparelho = v_eu;
      if not exists (select 1 from private.copa_gente g where g.copa = c.id) then delete from private.copa where id = c.id; elsif c.criador = v_eu then update private.copa set criador = (select g.aparelho from private.copa_gente g where g.copa = c.id order by g.entrou limit 1) where id = c.id; end if;
    else
      if c.criador is distinct from v_eu then return jsonb_build_object('erro', 'invalido'); end if;
      if (select count(*) from private.copa_gente g where g.copa = c.id) < 2 then return jsonb_build_object('erro', 'poucos'); end if;
      perform private.copa_sorteia(c.id);
    end if;
  end if;
  return private.copa_ver(t, v_eu);
end $$;

-- vale o primeiro resultado que chega
create function private.copa_joga(p_turma text, p_copa bigint, p_fase integer, p_lances text, p_pts integer, p_aparelho text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare t text := upper(coalesce(p_turma, '')); v_eu bytea; n integer;
begin
  if coalesce(p_lances !~ '^[01]{5}$', true) or p_pts is null or p_pts < 0 then return jsonb_build_object('erro', 'invalido'); end if;
  if private.excedeu('copa_j', 60, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  v_eu := private.copa_eu(t, p_aparelho); if v_eu is null then return jsonb_build_object('erro', 'fora'); end if;
  perform private.copa_anda(t); n := least(p_pts, 100 + 700 * length(replace(p_lances, '0', '')));
  perform 1 from private.copa c where c.id = p_copa and c.turma = t and c.estado = 'jogo' and c.fase = p_fase for update;
  if not found then return jsonb_build_object('erro', 'passou') || private.copa_ver(t, v_eu); end if;
  update private.copa_jogo j set la = p_lances, pa = n, ta = clock_timestamp() where j.copa = p_copa and j.fase = p_fase and j.a = v_eu and j.la is null and not j.pronto;
  if not found then update private.copa_jogo j set lb = p_lances, pb = n, tb = clock_timestamp() where j.copa = p_copa and j.fase = p_fase and j.b = v_eu and j.lb is null and not j.pronto; end if;
  perform private.copa_anda(t);
  return private.copa_ver(t, v_eu);
end $$;

create function public.copa_turma(p_turma text, p_faz text, p_aparelho text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.copa_turma(p_turma, p_faz, p_aparelho) $$;
create function public.copa_joga(p_turma text, p_copa bigint, p_fase integer, p_lances text, p_pts integer, p_aparelho text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.copa_joga(p_turma, p_copa, p_fase, p_lances, p_pts, p_aparelho) $$;

revoke all on private.copa, private.copa_gente, private.copa_jogo from public, anon, authenticated;
revoke execute on function private.copa_prazo(integer), private.copa_vence(private.copa_jogo), private.copa_sorteia(bigint), private.copa_anda(text), private.copa_ver(text, bytea), private.copa_eu(text, text), private.copa_turma(text, text, text), private.copa_joga(text, bigint, integer, text, integer, text), public.copa_turma(text, text, text), public.copa_joga(text, bigint, integer, text, integer, text) from public, anon, authenticated;
grant execute on function private.copa_turma(text, text, text), private.copa_joga(text, bigint, integer, text, integer, text), public.copa_turma(text, text, text), public.copa_joga(text, bigint, integer, text, integer, text) to anon;
notify pgrst, 'reload schema';
