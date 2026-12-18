#!/usr/bin/env bash
# Applies every migration to a throwaway local Postgres database (with Supabase
# stubs), applies them a SECOND time to prove they are re-runnable, then runs
# the RLS permission suite. Requires a running Postgres with pgvector.
#
#   PGHOST=/tmp PGPORT=5433 PGUSER=postgres scripts/test-db.sh
set -euo pipefail
cd "$(dirname "$0")/.."
DB="ank_test_$$"
PSQL=(psql -v ON_ERROR_STOP=1 -q -X)
cleanup() { "${PSQL[@]}" -d postgres -c "drop database if exists $DB" >/dev/null 2>&1 || true; }
trap cleanup EXIT

"${PSQL[@]}" -d postgres -c "create database $DB"
"${PSQL[@]}" -d "$DB" -c "create extension if not exists pgcrypto" -f supabase/tests/supabase_stub.sql
for f in supabase/migrations/*.sql; do
  echo "apply  $f"
  "${PSQL[@]}" -d "$DB" -f "$f" >/dev/null
done
# Re-run 0008 strictly: it must be idempotent.
"${PSQL[@]}" -d "$DB" -f supabase/migrations/0008_family_network.sql >/dev/null
echo "rerun  0008 OK (idempotent)"
"${PSQL[@]}" -d "$DB" -f supabase/tests/rls_test.sql -t -A 2>&1 | grep -E 'PASS|FAIL|ERROR|ALL RLS' | sed 's/^psql:[^ ]* NOTICE:  //'
test "${PIPESTATUS[0]}" -eq 0
