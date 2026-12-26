-- As embaixadinhas ficaram mais difíceis e os recordes recomeçam do zero. Quem ainda está com a versão antiga aberta chama
-- turma_atualizar, que passa a ignorar o recorde de embaixadinhas (nulo = não mexe); a versão nova chama turma_sobe.
create or replace function private.turma_atualizar(p_nome text, p_cor text, p_dias jsonb, p_trave integer, p_sobre integer, p_emba integer, p_aparelho text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_eu bytea;
begin
  if not private.turma_quem_serve(p_cor, p_aparelho) or jsonb_typeof(p_dias) is distinct from 'array' or jsonb_array_length(p_dias) > 8 then return jsonb_build_object('erro', 'invalido'); end if;
  if private.excedeu('t_atualizar', 200, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  v_eu := extensions.digest(p_aparelho, 'sha256');
  if not exists (select 1 from private.membro m where m.aparelho = v_eu) then return jsonb_build_object('lista', '[]'::jsonb); end if;
  update private.jogador set nome = private.apelido(p_nome), cor = lower(p_cor), trave = least(greatest(coalesce(p_trave, 0), 0), 9999), sobre = least(greatest(coalesce(p_sobre, 0), 0), 9999), emba = least(greatest(coalesce(p_emba, emba), 0), 99999), mudou = now() where aparelho = v_eu;
  insert into private.diario (aparelho, dia, lances, pts)
    select v_eu, private.hoje() - n, x.v ->> 'l', least((x.v ->> 'p')::integer, 6000) from generate_series(0, 7) n join jsonb_array_elements(p_dias) x(v) on x.v ->> 'd' = to_char(private.hoje() - n, 'YYYY-MM-DD')
    where x.v ->> 'l' ~ '^[01]{5}$' and x.v ->> 'p' ~ '^[0-9]{1,4}$' on conflict do nothing;
  return jsonb_build_object('lista', coalesce((select jsonb_agg(private.turma_ver(m.codigo, v_eu) order by m.entrou) from private.membro m where m.aparelho = v_eu), '[]'::jsonb));
end $$;
create or replace function public.turma_atualizar(p_nome text, p_cor text, p_dias jsonb, p_trave integer, p_sobre integer, p_emba integer, p_aparelho text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.turma_atualizar(p_nome, p_cor, p_dias, p_trave, p_sobre, null, p_aparelho) $$;
create function public.turma_sobe(p_nome text, p_cor text, p_dias jsonb, p_trave integer, p_sobre integer, p_emba integer, p_aparelho text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.turma_atualizar(p_nome, p_cor, p_dias, p_trave, p_sobre, p_emba, p_aparelho) $$;
revoke execute on function public.turma_sobe(text, text, jsonb, integer, integer, integer, text) from public, anon, authenticated;
grant execute on function public.turma_sobe(text, text, jsonb, integer, integer, integer, text) to anon;
update private.jogador set emba = 0 where emba <> 0;
