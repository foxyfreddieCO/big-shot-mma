#!/bin/bash
cd "$(dirname "$0")"
PORT=8765
echo "Launching Big Shot MMA — Clean Dev Build on http://localhost:$PORT"
(sleep 1 && open "http://localhost:$PORT/index.html") &
python3 -m http.server "$PORT" --bind 127.0.0.1
