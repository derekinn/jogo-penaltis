-- Ranking geral da semana: soma os pontos do desafio do dia, de segunda a domingo (Brasília), em quatro divisões: 0 Bronze, 1 Prata, 2 Ouro, 3 Craque.
-- Só entra quem pede para entrar. O lugar fica preso ao progresso, então vale em todos os aparelhos da mesma conta. Para os outros aparecem só nome, cor da camisa e pontos.
-- Não há tarefa agendada: quem chega primeiro na semana nova fecha a anterior.
create table private.ranking (
  id        bigint generated always as identity primary key,
  progresso bytea not null unique references private.progresso on update cascade on delete cascade,
  nome text not null, cor text not null,
  divisao   smallint not null default 0 check (divisao between 0 and 3),
  entrou    timestamptz not null default now()
);
alter table private.ranking enable row level security;

create table private.ranking_dia (
  quem   bigint not null references private.ranking on delete cascade,
  dia    date not null, lances text not null, pts integer not null,
  gols   smallint not null generated always as (length(replace(lances, '0', ''))) stored,
  primary key (quem, dia)                 -- vale a primeira tentativa do dia
);
create index ranking_dia_dia on private.ranking_dia (dia);
alter table private.ranking_dia enable row level security;

-- como cada um terminou cada semana. vai: 1 subiu, -1 caiu, 0 ficou
create table private.ranking_fim (
  quem   bigint not null references private.ranking on delete cascade,
  semana date not null, divisao smallint not null, pts integer not null, dias smallint not null,
  pos integer not null, total integer not null, vai smallint not null,
  primary key (quem, semana)
);
create index ranking_fim_semana on private.ranking_fim (semana);
alter table private.ranking_fim enable row level security;

create function private.ranking_segunda() returns date language sql stable set search_path = '' as $$ select date_trunc('week', private.hoje()::timestamp)::date $$;

-- a tabela de uma semana, já com o lugar de cada um na sua divisão
create function private.ranking_soma(p_semana date) returns table (quem bigint, divisao smallint, pts integer, dias smallint, pos integer, total integer)
language sql stable set search_path = '' as $$
  select r.id, r.divisao, s.pts, s.dias, (row_number() over (partition by r.divisao order by s.pts desc, s.gols desc, r.id))::integer, (count(*) over (partition by r.divisao))::integer
  from (select d.quem, sum(d.pts)::integer as pts, sum(d.gols) as gols, count(*)::smallint as dias from private.ranking_dia d where d.dia between p_semana and p_semana + 6 group by d.quem) s join private.ranking r on r.id = s.quem
$$;

-- Fecha as semanas que já acabaram, da mais antiga para a mais nova. Sobe o terço de cima, se jogou três dias ou mais; cai o terço de baixo.
create function private.ranking_fecha() returns void
language plpgsql set search_path = '' as $$
declare v_seg date := private.ranking_segunda(); v_sem date;
begin
  if not exists (select 1 from private.ranking_dia d where d.dia < v_seg) then return; end if;
  perform pg_advisory_xact_lock(hashtext('ranking_fecha'));   -- um de cada vez; quem esperou encontra tudo feito
  loop
    select date_trunc('week', min(d.dia)::timestamp)::date into v_sem from private.ranking_dia d where d.dia < v_seg; exit when v_sem is null;
    insert into private.ranking_fim (quem, semana, divisao, pts, dias, pos, total, vai)
      select s.quem, v_sem, s.divisao, s.pts, s.dias, s.pos, s.total,
        case when s.pos <= ceil(s.total / 3.0) and s.dias >= 3 and s.divisao < 3 then 1 when s.pos > s.total - s.total / 3 and s.divisao > 0 then -1 else 0 end
      from private.ranking_soma(v_sem) s on conflict do nothing;
    update private.ranking r set divisao = f.divisao + f.vai from private.ranking_fim f where f.quem = r.id and f.semana = v_sem and f.vai <> 0;
    delete from private.ranking_dia d where d.dia between v_sem and v_sem + 6;
  end loop;
  delete from private.ranking_fim f where f.semana < v_seg - 90;
end $$;

create function private.ranking_ver(p_eu bigint, p_div integer) returns jsonb
language sql stable set search_path = '' as $$
  with eu as (select r.id, r.divisao from private.ranking r where r.id = p_eu), v as (select coalesce(p_div, eu.divisao::integer) as d from eu),
  t as materialized (select * from private.ranking_soma(private.ranking_segunda()))
  select jsonb_build_object('hoje', private.hoje(), 'divisao', eu.divisao, 'ver', v.d,
    'total', (select count(*) from t where t.divisao = v.d),
    'gente', (select jsonb_agg((select count(*) from t where t.divisao = n) order by n) from generate_series(0, 3) n),
    'eu', (select jsonb_build_object('pos', t.pos, 'pts', t.pts, 'dias', t.dias, 'total', t.total) from t where t.quem = eu.id),
    'lista', coalesce((select jsonb_agg(jsonb_build_object('pos', t.pos, 'nome', r.nome, 'cor', r.cor, 'pts', t.pts, 'dias', t.dias, 'eu', t.quem = eu.id) order by t.pos) from t join private.ranking r on r.id = t.quem where t.divisao = v.d and (t.pos <= 30 or t.quem = eu.id)), '[]'::jsonb),
    'fim', (select jsonb_build_object('semana', f.semana, 'divisao', f.divisao, 'pos', f.pos, 'total', f.total, 'vai', f.vai, 'pts', f.pts, 'dias', f.dias) from private.ranking_fim f where f.quem = eu.id order by f.semana desc limit 1))
  from eu, v
$$;

-- Manda os resultados da semana e recebe a tabela. Com p_entrar falso, quem ainda não está dentro não é gravado.
create function private.ranking_sobe(p_codigo text, p_nome text, p_cor text, p_dias jsonb, p_div integer, p_entrar boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k bytea; v_eu bigint; v_seg date := private.ranking_segunda();
begin
  if coalesce(p_cor !~ '^#[0-9a-fA-F]{6}$', true) or jsonb_typeof(p_dias) is distinct from 'array' or jsonb_array_length(p_dias) > 8 or p_div not between 0 and 3 then return jsonb_build_object('erro', 'invalido'); end if;
  if private.excedeu('r_sobe', 200, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  k := private.dono(p_codigo); if k is null then return jsonb_build_object('erro', private.sumiu(p_codigo)); end if;
  perform private.ranking_fecha();
  if p_entrar then insert into private.ranking as r (progresso, nome, cor) values (k, private.apelido(p_nome), lower(p_cor)) on conflict (progresso) do update set nome = excluded.nome, cor = excluded.cor returning r.id into v_eu;
  else update private.ranking r set nome = private.apelido(p_nome), cor = lower(p_cor) where r.progresso = k returning r.id into v_eu; end if;
  if v_eu is null then return jsonb_build_object('erro', 'fora'); end if;
  -- cinco cobranças não passam de uns 600 pontos por gol: o que vier acima disso é cortado
  insert into private.ranking_dia (quem, dia, lances, pts)
    select v_eu, private.hoje() - n, x.v ->> 'l', least((x.v ->> 'p')::integer, 100 + 700 * length(replace(x.v ->> 'l', '0', ''))) from generate_series(0, private.hoje() - v_seg) n join jsonb_array_elements(p_dias) x(v) on x.v ->> 'd' = to_char(private.hoje() - n, 'YYYY-MM-DD')
    where x.v ->> 'l' ~ '^[01]{5}$' and x.v ->> 'p' ~ '^[0-9]{1,4}$' on conflict do nothing;
  return private.ranking_ver(v_eu, p_div);
end $$;

-- sai do ranking e apaga tudo o que é dele
create function private.ranking_sair(p_codigo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if private.excedeu('r_sair', 60, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  delete from private.ranking where progresso = private.dono(p_codigo);
  return jsonb_build_object('ok', true);
end $$;

create function public.ranking_sobe(p_codigo text, p_nome text, p_cor text, p_dias jsonb, p_div integer default null, p_entrar boolean default false) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.ranking_sobe(p_codigo, p_nome, p_cor, p_dias, p_div, p_entrar) $$;
create function public.ranking_sair(p_codigo text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.ranking_sair(p_codigo) $$;

revoke all on private.ranking, private.ranking_dia, private.ranking_fim from public, anon, authenticated;
revoke execute on function private.ranking_segunda(), private.ranking_soma(date), private.ranking_fecha(), private.ranking_ver(bigint, integer), private.ranking_sobe(text, text, text, jsonb, integer, boolean), private.ranking_sair(text), public.ranking_sobe(text, text, text, jsonb, integer, boolean), public.ranking_sair(text) from public, anon, authenticated;
grant execute on function private.ranking_sobe(text, text, text, jsonb, integer, boolean), private.ranking_sair(text), public.ranking_sobe(text, text, text, jsonb, integer, boolean), public.ranking_sair(text) to anon;
notify pgrst, 'reload schema';
