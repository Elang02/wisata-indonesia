#!/usr/bin/env bash
# Tes integrasi opsional: memastikan API nearby benar-benar bekerja di atas PostGIS.
# Prasyarat: DATABASE_URL terisi, schema.sql Sprint 1 + sql/seed_sample.sql sudah dijalankan,
#            server berjalan (npm start) di PORT (default 3000), perintah curl dan jq tersedia.
set -euo pipefail
BASE="http://localhost:${PORT:-3000}"
Q="lat=-7.7889&lng=110.3633"

names=$(curl -s "$BASE/api/v1/destinations/nearby?$Q&radius=5000" | jq -r '.data[].name' | paste -sd, -)
expected="Jalan Malioboro,Tugu Yogyakarta,Keraton Yogyakarta,Taman Sari"
[ "$names" = "$expected" ] && echo "OK  radius 5000 : $names" || { echo "GAGAL radius 5000: $names"; exit 1; }

count=$(curl -s "$BASE/api/v1/destinations/nearby?$Q&radius=20000" | jq '.data | length')
[ "$count" = "5" ] && echo "OK  radius 20000: $count destinasi" || { echo "GAGAL radius 20000: $count"; exit 1; }

echo "Semua pemeriksaan lolos."
