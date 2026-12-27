-- Quem está online e conversa entre amigos. O jogo dá sinal a cada 25 segundos; sem sinal por 75, a pessoa aparece offline.
alter table private.conta add column visto timestamptz, add column onde text not null default 'fora' check (onde in ('menu', 'jogo', 'fora'));
-- até que mensagem cada lado já leu
alter table private.amizade add column lido_a bigint not null default 0, add column lido_b bigint not null default 0;

-- a conversa pertence à amizade: desfazer ou bloquear apaga tudo
create table private.mensagem (
  id     bigint generated always as identity primary key,
  a bigint not null, b bigint not null, de bigint not null,
  texto  text not null check (char_length(texto) between 1 and 200),
  marca  text not null check (char_length(marca) between 6 and 40),   -- repetir um envio que ficou sem resposta não duplica
  criado timestamptz not null default now(),
  foreign key (a, b) references private.amizade (a, b) on delete cascade, check (de in (a, b)), unique (a, b, de, marca)
);
create index mensagem_conversa on private.mensagem (a, b, id);
create index mensagem_ritmo on private.mensagem (de, criado);
alter table private.mensagem enable row level security;

-- tira controle e troca de direção, mas deixa o < do coração e os emojis compostos. Vazio quando não sobra nada visível
create function private.fala(p text) returns text language sql immutable set search_path = '' as $$
  select case when regexp_replace(t.v, '[\s\u200C\u200D\uFE0F]', '', 'g') = '' then '' else t.v end
  from (select btrim(left(btrim(regexp_replace(regexp_replace(coalesce(p, ''), '[[:cntrl:][:space:]]+', ' ', 'g'), '[\u200B\u200E\u200F\u202A-\u202E\u2060-\u2069\uFEFF]', '', 'g')), 200)) as v) t
$$;
create function private.estado(c private.conta) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_strip_nulls(jsonb_build_object('s', case when c.onde <> 'fora' and c.visto > now() - interval '75 seconds' then case c.onde when 'jogo' then 'jogo' else 'on' end else 'off' end, 'm', floor(extract(epoch from now() - c.visto) / 60)::integer))
$$;

-- Diz onde estou e devolve como estão os amigos. 'v' muda quando há pedido, amigo ou desafio novo: é a hora de buscar a lista inteira
create function private.amizade_pulso(p_codigo text, p_onde text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c private.conta;
begin
  if p_onde is null or p_onde not in ('menu', 'jogo', 'fora') then return jsonb_build_object('erro', 'invalido'); end if;
  if private.excedeu('a_pulso', 150, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  c := private.conta_de(p_codigo); if c.id is null then return private.sem_conta(p_codigo); end if;
  update private.conta set visto = now(), onde = p_onde where id = c.id;
  if p_onde = 'fora' then return jsonb_build_object('ok', true); end if;
  return jsonb_build_object(
    'v', md5(coalesce((select string_agg(x.id::text, ',' order by x.id) from private.amigos_de(c.id) x), '') || '|' || coalesce((select string_agg(p.de::text, ',' order by p.de) from private.pedido p where p.para = c.id), '') || '|' || coalesce((select string_agg(v.desafio, ',' order by v.desafio) from private.convite v where v.para = c.id and not v.feito), '')),
    'amigos', coalesce((select jsonb_object_agg(o.apelido, private.estado(o) || coalesce(n.j, '{}'::jsonb))
      from (select a.a, a.b, case when a.a = c.id then a.b else a.a end as id, case when a.a = c.id then a.lido_a else a.lido_b end as lido from private.amizade a where a.a = c.id or a.b = c.id) f join private.conta o on o.id = f.id
      left join lateral (select jsonb_build_object('n', count(*), 'u', left((array_agg(m.texto order by m.id desc))[1], 60)) as j from private.mensagem m where m.a = f.a and m.b = f.b and m.id > f.lido and m.de <> c.id having count(*) > 0) n on true), '{}'::jsonb));
end $$;

-- as mensagens depois de p_desde, e marca como lidas
create function private.conversa_le(c private.conta, p_outro private.conta, p_desde bigint) returns jsonb
language plpgsql volatile set search_path = '' as $$
declare r jsonb; v_a bigint := least(c.id, p_outro.id); v_b bigint := greatest(c.id, p_outro.id); v_ult bigint;
begin
  select coalesce(jsonb_agg(jsonb_build_object('i', m.id, 'eu', m.de = c.id, 't', m.texto, 'q', floor(extract(epoch from m.criado))::bigint) order by m.id), '[]'::jsonb), max(m.id) into r, v_ult
    from (select x.* from private.mensagem x where x.a = v_a and x.b = v_b and x.id > greatest(coalesce(p_desde, 0), 0) order by x.id desc limit 80) m;
  if v_ult is not null then update private.amizade set lido_a = case when c.id = v_a then greatest(lido_a, v_ult) else lido_a end, lido_b = case when c.id = v_b then greatest(lido_b, v_ult) else lido_b end where a = v_a and b = v_b; end if;
  return jsonb_build_object('msgs', r) || private.estado(p_outro);
end $$;

create function private.conversa_ver(p_codigo text, p_apelido text, p_desde bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c private.conta; o private.conta;
begin
  if private.excedeu('a_conversa', 500, 600) then return jsonb_build_object('erro', 'devagar'); end if;
  c := private.conta_de(p_codigo); if c.id is null then return private.sem_conta(p_codigo); end if;
  select x.* into o from private.conta x where x.apelido = private.arroba(p_apelido) and x.id in (select a.id from private.amigos_de(c.id) a); if not found then return jsonb_build_object('erro', 'nao_amigo'); end if;
  return private.conversa_le(c, o, p_desde);
end $$;

create function private.conversa_manda(p_codigo text, p_apelido text, p_texto text, p_marca text, p_desde bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c private.conta; o private.conta; t text := private.fala(p_texto); v_a bigint; v_b bigint;
begin
  if private.excedeu('a_manda', 40, 60) then return jsonb_build_object('erro', 'devagar'); end if;
  if t = '' or p_marca is null or p_marca !~ '^[A-Za-z0-9_-]{6,40}$' then return jsonb_build_object('erro', 'invalido'); end if;
  c := private.conta_de(p_codigo); if c.id is null then return private.sem_conta(p_codigo); end if;
  select x.* into o from private.conta x where x.apelido = private.arroba(p_apelido) and x.id in (select a.id from private.amigos_de(c.id) a); if not found then return jsonb_build_object('erro', 'nao_amigo'); end if;
  v_a := least(c.id, o.id); v_b := greatest(c.id, o.id);
  perform 1 from private.amizade a where a.a = v_a and a.b = v_b for update;   -- em fila: quem lê até a mensagem 11 não pode perder a 10
  if not found then return jsonb_build_object('erro', 'nao_amigo'); end if;
  if not exists (select 1 from private.mensagem m where m.a = v_a and m.b = v_b and m.de = c.id and m.marca = p_marca) then
    if (select count(*) from private.mensagem m where m.de = c.id and m.criado > now() - interval '1 minute') >= 20 then return jsonb_build_object('erro', 'devagar'); end if;
    insert into private.mensagem (a, b, de, texto, marca) values (v_a, v_b, c.id, t, p_marca);
    if random() < 0.03 then
      delete from private.mensagem where criado < now() - interval '60 days';
      delete from private.mensagem m where m.a = v_a and m.b = v_b and m.id <= (select x.id from private.mensagem x where x.a = v_a and x.b = v_b order by x.id desc offset 300 limit 1);
    end if;
  end if;
  return private.conversa_le(c, o, p_desde);
end $$;

create function public.amizade_pulso(p_codigo text, p_onde text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.amizade_pulso(p_codigo, p_onde) $$;
create function public.conversa_ver(p_codigo text, p_apelido text, p_desde bigint) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.conversa_ver(p_codigo, p_apelido, p_desde) $$;
create function public.conversa_manda(p_codigo text, p_apelido text, p_texto text, p_marca text, p_desde bigint) returns jsonb language sql volatile security invoker set search_path = '' as $$ select private.conversa_manda(p_codigo, p_apelido, p_texto, p_marca, p_desde) $$;

revoke all on private.mensagem from public, anon, authenticated;
revoke execute on function private.fala(text), private.estado(private.conta), private.conversa_le(private.conta, private.conta, bigint), private.amizade_pulso(text, text), private.conversa_ver(text, text, bigint), private.conversa_manda(text, text, text, text, bigint), public.amizade_pulso(text, text), public.conversa_ver(text, text, bigint), public.conversa_manda(text, text, text, text, bigint) from public, anon, authenticated;
grant execute on function private.amizade_pulso(text, text), private.conversa_ver(text, text, bigint), private.conversa_manda(text, text, text, text, bigint), public.amizade_pulso(text, text), public.conversa_ver(text, text, bigint), public.conversa_manda(text, text, text, text, bigint) to anon;
notify pgrst, 'reload schema';
