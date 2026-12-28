#!/bin/bash
# Copies the live database (Oregon) into the new one (Singapore) and compares
# the row counts. See docs/MOVE_TO_SINGAPORE.md. It only reads the old database;
# everything in the new one is replaced. The addresses are typed in, never saved.
set -euo pipefail
umask 077
export PGSSLMODE=require PGCONNECT_TIMEOUT=20
PATH="$(brew --prefix postgresql@18)/bin:$PATH"

read -rsp "Paste the OLD (Oregon) External Database URL, then Enter: " OLD; echo
read -rsp "Paste the NEW (Singapore) External Database URL, then Enter: " NEW; echo
old_host=${OLD##*@}; new_host=${NEW##*@}

# Render puts the region in the address, so a mix-up is caught here.
[[ $OLD == postgres*://*@*oregon-postgres.render.com* ]] || { echo "STOP: the OLD address is not an Oregon External Database URL."; exit 1; }
[[ $NEW == postgres*://*@*singapore-postgres.render.com* ]] || { echo "STOP: the NEW address is not a Singapore External Database URL."; exit 1; }

echo; echo "Copy FROM: $old_host"; echo "Copy TO:   $new_host  (everything in it is replaced)"
read -rp "Type COPY to go on: " answer
[[ $answer == COPY ]] || { echo "Stopped. Nothing was changed."; exit 1; }

folder="$HOME/vms-move"; mkdir -p "$folder"; file="$folder/vms-$(date +%Y%m%d-%H%M%S).dump"; SECONDS=0
echo "1/3 Saving the old data..."
pg_dump --dbname="$OLD" --format=custom --no-owner --no-privileges --file="$file"
echo "2/3 Loading it into Singapore..."
psql "$NEW" -v ON_ERROR_STOP=1 -q -c 'SET client_min_messages = warning' -c 'DROP SCHEMA public CASCADE' -c 'CREATE SCHEMA public'
pg_restore --dbname="$NEW" --no-owner --no-privileges --exit-on-error "$file"
echo "3/3 Comparing every table..."
counts="select table_name, (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from %I.%I', table_schema, table_name), false, true, '')))[1]::text from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE' order by 1"
psql "$OLD" -Atc "$counts" > "$folder/old-counts.txt"
psql "$NEW" -Atc "$counts" > "$folder/new-counts.txt"
echo "Tables: $(wc -l < "$folder/old-counts.txt" | tr -d ' '). Time: $SECONDS seconds. Saved file: $file"
if diff "$folder/old-counts.txt" "$folder/new-counts.txt"; then
  echo "SUCCESS: all tables match."
else
  echo "The tables above differ (< old, > new). In practice, a few are normal while people use the site."
  echo "On the switch evening there must be none."
  exit 2
fi
