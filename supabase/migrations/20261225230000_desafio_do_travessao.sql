-- O desafio entre amigos também pode ser no travessão. Nos lances, 1 quer dizer que a bola bateu nele.
alter table private.desafio drop constraint desafio_modo_check;
alter table private.desafio add constraint desafio_modo_check check (modo in ('pen', 'falta', 'trave'));

create or replace function private.desafio_criar(p_modo text, p_nivel integer, p_semente integer, p_nome text, p_cor text, p_lances text, p_pts integer, p_aparelho text) returns jsonb
language plpgsql security definer set search_path = '' as $$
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
    insert into private.desafio (codigo, dono, modo, nivel, semente, nome, cor, lances, pts) values (c, v_dono, p_modo, p_nivel, p_semente, private.apelido(p_nome), lower(p_cor), p_lances, p_pts) on conflict do nothing;
    if found then return private.desafio_ver(c, v_dono); end if;
  end loop;
  return jsonb_build_object('erro', 'tente');
end $$;
