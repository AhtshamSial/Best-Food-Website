#!/bin/sh
# Maintainer helper: runs the server tests against a throwaway MongoDB-compatible database (FerretDB).
# With a real MongoDB, just run:  cd server && npm test   (set TEST_MONGO_URI if it is not on localhost)
set -e
SRC="$(cd "$(dirname "$0")/../server" && pwd)"
RUN=/home/claude/bf-run
mkdir -p "$RUN"
find "$RUN" -mindepth 1 -maxdepth 1 ! -name node_modules -exec rm -rf {} +   # keep node_modules between runs
cp -r "$SRC"/. "$RUN"/
cd "$RUN"
npm install --silent
if [ ! -x /tmp/ferretdb ]; then
  curl -sL -o /tmp/ferretdb https://github.com/FerretDB/FerretDB/releases/download/v1.24.2/ferretdb-linux-amd64
  chmod +x /tmp/ferretdb
fi
mkdir -p /tmp/ferret-data
if ! pgrep -x ferretdb >/dev/null 2>&1; then
  setsid nohup /tmp/ferretdb --handler=sqlite --sqlite-url="file:/tmp/ferret-data/" \
    --listen-addr=127.0.0.1:27017 --telemetry=disable --debug-addr=- > /tmp/ferretdb.log 2>&1 < /dev/null &
  sleep 3
fi
npm test
