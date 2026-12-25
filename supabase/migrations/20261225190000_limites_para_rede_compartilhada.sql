-- Operadoras e escolas põem muita gente no mesmo IP: limites mais folgados, em um lugar só.
create or replace function private.excedeu(p_tipo text, p_max integer, p_segundos integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare h json := nullif(current_setting('request.headers', true), '')::json; v_quem bytea; v_n integer;
begin
  select extensions.digest(s.valor || convert_to(coalesce(h->>'cf-connecting-ip', split_part(h->>'x-forwarded-for', ',', 1), '?'), 'UTF8'), 'sha256') into v_quem from private.sal s;
  insert into private.uso as u (quem, tipo, janela) values (v_quem, p_tipo, to_timestamp(floor(extract(epoch from now()) / p_segundos) * p_segundos))
    on conflict (quem, tipo, janela) do update set n = u.n + 1 returning u.n into v_n;
  if random() < 0.02 then delete from private.uso where janela < now() - interval '1 day'; end if;
  return v_n > p_max * 5;
end $$;
