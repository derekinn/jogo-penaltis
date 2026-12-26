-- O desafio guarda a aparência do craque de quem criou, para o amigo jogar contra ele. O jogo confere cada campo ao ler; aqui só entra um objeto pequeno, sem nada dentro de nada.
alter table private.desafio add column visual jsonb;

create function private.visual_serve(v jsonb) returns boolean language plpgsql immutable set search_path = '' as $$
begin
  if v is null or jsonb_typeof(v) <> 'object' or octet_length(v::text) > 2400 then return false; end if;
  return not exists (select 1 from jsonb_each(v) e where jsonb_typeof(e.value) not in ('string', 'number') or octet_length(e.value::text) > 80 or length(e.key) > 12);
end $$;
alter table private.desafio add constraint desafio_visual_ok check (visual is null or private.visual_serve(visual));

create or replace function private.desafio_ver(p_codigo text, p_eu bytea) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('codigo', d.codigo, 'modo', d.modo, 'nivel', d.nivel, 'semente', d.semente, 'nome', d.nome, 'cor', d.cor, 'lances', d.lances, 'pts', d.pts, 'criado', d.criado, 'meu', d.dono = p_eu, 'visual', d.visual,
    'total', (select count(*) from private.resposta r where r.codigo = d.codigo),
    'respostas', coalesce((select jsonb_agg(jsonb_build_object('nome', x.nome, 'cor', x.cor, 'lances', x.lances, 'pts', x.pts, 'eu', x.aparelho = p_eu) order by x.gols desc, x.pts desc, x.criado)
      from (select r.*, length(replace(r.lances, '0', '')) as gols from private.resposta r where r.codigo = d.codigo order by (r.aparelho = p_eu) desc, gols desc, r.pts desc limit 50) x), '[]'::jsonb))
  from private.desafio d where d.codigo = p_codigo and d.criado > now() - interval '60 days'
$$;

-- p_visual tem valor padrão: quem está com a versão antiga do jogo aberta continua criando desafios
drop function public.desafio_criar(text, integer, integer, text, text, text, integer, text);
drop function private.desafio_criar(text, integer, integer, text, text, text, integer, text);
create function private.desafio_criar(p_modo text, p_nivel integer, p_semente integer, p_nome text, p_cor text, p_lances text, p_pts integer, p_aparelho text, p_visual jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare letras constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; b bytea; c text; v_dono bytea; v_antes text;
begin
  if not private.lance_serve(p_cor, p_lances, p_pts, p_aparelho) or p_modo is null or p_modo not in ('pen', 'falta', 'trave') or p_nivel is null or p_nivel not between 0 and 3 or p_semente is null then return jsonb_build_object('erro', 'invalido'); end if;
  if private.excedeu('d_criar', 30, 3600) then return jsonb_build_object('erro', 'devagar'); end if;
  if random() < 0.05 then delete from private.desafio where criado < now() - interval '60 days'; end if;
  v_dono := extensions.digest(p_aparelho, 'sha256');
  for t in 1..5 loop
    select d.codigo into v_antes from private.desafio d where d.dono = v_dono and d.semente = p_semente;
    if found then return private.desafio_ver(v_antes, v_dono); end if;
    b := extensions.gen_random_bytes(16); c := '';
    for i in 0..7 loop c := c || substr(letras, (get_byte(b, i * 2) * 256 + get_byte(b, i * 2 + 1)) % 31 + 1, 1); end loop;
    -- visual que não serve é deixado de fora: o resultado de quem jogou não se perde
    insert into private.desafio (codigo, dono, modo, nivel, semente, nome, cor, lances, pts, visual) values (c, v_dono, p_modo, p_nivel, p_semente, private.apelido(p_nome), lower(p_cor), p_lances, p_pts, case when private.visual_serve(p_visual) then p_visual end) on conflict do nothing;
    if found then return private.desafio_ver(c, v_dono); end if;
  end loop;
  return jsonb_build_object('erro', 'tente');
end $$;
create function public.desafio_criar(p_modo text, p_nivel integer, p_semente integer, p_nome text, p_cor text, p_lances text, p_pts integer, p_aparelho text, p_visual jsonb default null) returns jsonb language sql set search_path = '' as $$ select private.desafio_criar(p_modo, p_nivel, p_semente, p_nome, p_cor, p_lances, p_pts, p_aparelho, p_visual) $$;

revoke all on function private.visual_serve(jsonb) from public, anon, authenticated;
revoke all on function private.desafio_criar(text, integer, integer, text, text, text, integer, text, jsonb), public.desafio_criar(text, integer, integer, text, text, text, integer, text, jsonb) from public, anon, authenticated;
grant execute on function private.desafio_criar(text, integer, integer, text, text, text, integer, text, jsonb), public.desafio_criar(text, integer, integer, text, text, text, integer, text, jsonb) to anon;
