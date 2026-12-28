#!/bin/bash
# Postgres descartável com todas as migrações, para testar as regras sem tocar no banco de verdade. Precisa do Postgres 16 instalado.
# bash test/banco-local.sh PASTA [liga|desliga]     depois: psql -h PASTA -p 54399 -U postgres
set -e; P=$1; B=/usr/lib/postgresql/16/bin; C="su postgres -s /bin/bash -c"; [ "$(id -u)" = 0 ] || C="bash -c"
if [ "$2" = desliga ]; then $C "$B/pg_ctl -D $P/dados -m immediate stop" >/dev/null; exit; fi
mkdir -p "$P"; [ "$(id -u)" = 0 ] && chown postgres "$P"; [ -d "$P/dados" ] || $C "$B/initdb -D $P/dados -U postgres -A trust -E UTF8 --locale=C.UTF-8" >/dev/null
$C "$B/pg_ctl -D $P/dados -w -l $P/log -o '-c listen_addresses= -c unix_socket_directories=$P -c port=54399 -c fsync=off' start" >/dev/null
Q="psql -h $P -p 54399 -U postgres -v ON_ERROR_STOP=1 -q"; $Q -c 'drop database if exists jogo' -c 'create database jogo'; Q="$Q -d jogo"
$Q -c "do \$\$ begin create role anon; exception when duplicate_object then null; end \$\$; do \$\$ begin create role authenticated; exception when duplicate_object then null; end \$\$; do \$\$ begin create role service_role bypassrls; exception when duplicate_object then null; end \$\$; create schema extensions; create extension pgcrypto schema extensions; grant usage on schema extensions, public to anon"
# no lugar do Realtime: guarda os avisos para o teste entregar
$Q -c "create schema realtime; create table realtime.avisos (id bigserial, topico text, dados jsonb); create function realtime.send(payload jsonb, event text, topic text, private boolean default true) returns void language sql as \$\$ insert into realtime.avisos (topico, dados) values (topic, payload) \$\$"
for m in "$(dirname "$0")"/../supabase/migrations/*.sql; do $Q -f "$m"; done; echo "pronto: $P"
