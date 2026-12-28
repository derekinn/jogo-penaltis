-- Liga o relógio do banco: avisos a cada minuto e copas a cada dez. Só depois de a função `avisos` estar publicada.
-- as tarefas de hora marcada só existem no banco de verdade; o Postgres dos testes não tem essas extensões
do $$ begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') and exists (select 1 from pg_available_extensions where name = 'pg_net') then
    create extension if not exists pg_net with schema extensions; create extension if not exists pg_cron;
    execute $x$ select cron.schedule('avisos', '* * * * *', 'select private.avisos_chama()'), cron.schedule('copas', '*/10 * * * *', 'select private.copas_andam()'), cron.schedule('avisos-limpa', '17 6 * * *', 'select private.avisos_limpa()') $x$;
  end if;
end $$;
