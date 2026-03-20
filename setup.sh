#!/bin/bash
set -e

echo "Installing root dependencies..."
npm install

echo "Installing and building client..."
cd client && npm install && npm run build && cd ..

echo "Installing and building server..."
cd server && npm install && npm run build && cd ..

# ── Tagalog content migration ──────────────────────────────────────────────────
echo "Migrating Tagalog lesson content to language-scoped paths..."

mkdir -p content/lessons/tagalog/a2
mkdir -p content/lessons/tagalog/b1
mkdir -p content/lessons/tagalog/b2

cp content/lessons/a2/*.json content/lessons/tagalog/a2/
cp content/lessons/b1/*.json content/lessons/tagalog/b1/
cp content/lessons/b2/*.json content/lessons/tagalog/b2/

echo "Migrating Tagalog vocabulary to language-scoped path..."

mkdir -p content/vocabulary/tagalog

if command -v python3 &>/dev/null; then
  python3 - <<'PYEOF'
import json, sys, os

src = "content/vocabulary/master-word-list.json"
dst = "content/vocabulary/tagalog/master-word-list.json"

with open(src, "r", encoding="utf-8") as f:
    data = json.load(f)

for key, entry in data.items():
    entry["languageCode"] = "tagalog"
    if "tagalog" in entry:
        entry["targetWord"] = entry["tagalog"]

with open(dst, "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=2)

print(f"Wrote {len(data)} entries to {dst}")
PYEOF
else
  echo "python3 not found — falling back to jq for vocabulary migration"
  jq 'to_entries | map(.value += {"languageCode": "tagalog", "targetWord": .value.tagalog}) | from_entries' \
    content/vocabulary/master-word-list.json \
    > content/vocabulary/tagalog/master-word-list.json
fi

# ── Dutch content scaffolding ──────────────────────────────────────────────────
echo "Creating Dutch content directory scaffolding..."

mkdir -p content/lessons/dutch/a2
mkdir -p content/lessons/dutch/b1
mkdir -p content/lessons/dutch/b2
mkdir -p content/vocabulary/dutch

touch content/lessons/dutch/a2/.gitkeep
touch content/lessons/dutch/b1/.gitkeep
touch content/lessons/dutch/b2/.gitkeep
touch content/vocabulary/dutch/.gitkeep

echo "Setup complete."
echo "Starting server..."
node server/dist/index.js
