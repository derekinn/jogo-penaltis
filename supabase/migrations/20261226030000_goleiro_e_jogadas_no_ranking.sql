-- Recordes do modo goleiro (gol) e das jogadas de falta (jog) no ranking da turma. Os dois parâmetros novos são opcionais:
-- quem está com a versão antiga aberta não os manda, e nulo quer dizer que o recorde guardado fica como está.
alter table private.jogador add column gol integer not null default 0, add column jog integer not null default 0;

create or replace function private.turma_ver(p_codigo text, p_eu bytea) returns jsonb
language sql stable set search_path = '' as $$
  with c as (select private.hoje() as hoje, date_trunc('week', private.hoje()::timestamp)::date as seg),
  g as (select m.aparelho, m.entrou, j.nome, j.cor, j.trave, j.sobre, j.emba, j.gol, j.jog from private.membro m join private.jogador j using (aparelho) where m.codigo = p_codigo),
  d as (select x.* from private.diario x, c where x.aparelho in (select g.aparelho from g) and x.dia between c.seg - 7 and c.hoje)
  select jsonb_build_object('codigo', t.codigo, 'nome', t.nome, 'hoje', c.hoje, 'minha', p_eu = (select g.aparelho from g order by g.entrou limit 1),
    'membros', (select jsonb_agg(jsonb_build_object('id', private.cracha(p_codigo, g.aparelho), 'eu', g.aparelho = p_eu, 'nome', g.nome, 'cor', g.cor, 'trave', g.trave, 'sobre', g.sobre, 'emba', g.emba, 'gol', g.gol, 'jog', g.jog,
        'dia', (select jsonb_build_object('l', d.lances, 'p', d.pts) from d where d.aparelho = g.aparelho and d.dia = c.hoje),
        'sem', (select jsonb_build_object('g', sum(d.gols), 'p', sum(d.pts), 'n', count(*)) from d where d.aparelho = g.aparelho and d.dia >= c.seg having count(*) > 0)) order by g.entrou) from g),
    'campeao', (select jsonb_build_object('nome', g.nome, 'eu', g.aparelho = p_eu, 'g', sum(d.gols)) from d join g using (aparelho) where d.dia < c.seg group by g.aparelho, g.nome order by sum(d.gols) desc, sum(d.pts) desc limit 1))
  from private.turma t, c where t.codigo = p_codigo
$$;

drop function public.turma_sobe(text, text, jsonb, integer, integer, integer, text);
drop function private.turma_atualizar(text, text, jsonb, integer, integer, integer, text);
create function private.turma_atualizar(p_nome text, p_cor text, p_dias jsonb, p_trave integer, p_sobre integer, p_emba integer, p_aparelho text, p_gol integer, p_jog integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_eu bytea;
begin
  if not private.turma_quem_serve(p_cor, p_aparelho) or jsonb_typeof(p_dias) is distinct from 'array' or jsonb_array_length(p_dias) > 8 then return jsonb_build_object('erro', 'invalido'); end if;
  if private.excedeu('t_atualizar', 200, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  v_eu := extensions.digest(p_aparelho, 'sha256');
  if not exists (select 1 from private.membro m where m.aparelho = v_eu) then return jsonb_build_object('lista', '[]'::jsonb); end if;
  update private.jogador set nome = private.apelido(p_nome), cor = lower(p_cor), trave = least(greatest(coalesce(p_trave, 0), 0), 9999), sobre = least(greatest(coalesce(p_sobre, 0), 0), 9999), emba = least(greatest(coalesce(p_emba, emba), 0), 99999), gol = least(greatest(coalesce(p_gol, gol), 0), 99999), jog = least(greatest(coalesce(p_jog, jog), 0), 99999), mudou = now() where aparelho = v_eu;
  insert into private.diario (aparelho, dia, lances, pts)
    select v_eu, private.hoje() - n, x.v ->> 'l', least((x.v ->> 'p')::integer, 6000) from generate_series(0, 7) n join jsonb_array_elements(p_dias) x(v) on x.v ->> 'd' = to_char(private.hoje() - n, 'YYYY-MM-DD')
    where x.v ->> 'l' ~ '^[01]{5}$' and x.v ->> 'p' ~ '^[0-9]{1,4}$' on conflict do nothing;
  return jsonb_build_object('lista', coalesce((select jsonb_agg(private.turma_ver(m.codigo, v_eu) order by m.entrou) from private.membro m where m.aparelho = v_eu), '[]'::jsonb));
end $$;
create or replace function public.turma_atualizar(p_nome text, p_cor text, p_dias jsonb, p_trave integer, p_sobre integer, p_emba integer, p_aparelho text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.turma_atualizar(p_nome, p_cor, p_dias, p_trave, p_sobre, null, p_aparelho, null, null) $$;
create function public.turma_sobe(p_nome text, p_cor text, p_dias jsonb, p_trave integer, p_sobre integer, p_emba integer, p_aparelho text, p_gol integer default null, p_jog integer default null) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.turma_atualizar(p_nome, p_cor, p_dias, p_trave, p_sobre, p_emba, p_aparelho, p_gol, p_jog) $$;
revoke execute on function private.turma_atualizar(text, text, jsonb, integer, integer, integer, text, integer, integer), public.turma_sobe(text, text, jsonb, integer, integer, integer, text, integer, integer) from public, anon, authenticated;
grant execute on function private.turma_atualizar(text, text, jsonb, integer, integer, integer, text, integer, integer), public.turma_sobe(text, text, jsonb, integer, integer, integer, text, integer, integer) to anon;
notify pgrst, 'reload schema';
