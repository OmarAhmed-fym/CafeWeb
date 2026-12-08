#!/bin/sh
# Save a database backup to ./backups
set -eu
cd "$(dirname "$0")/.."
mkdir -p backups
file="backups/cafe-$(date +%F-%H%M%S).dump"
docker compose exec -T db pg_dump -U cafe -Fc cafe > "$file.tmp"
mv "$file.tmp" "$file"
echo "Saved $file"
