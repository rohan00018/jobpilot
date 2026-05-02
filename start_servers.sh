#!/bin/bash

# Stop execution on failure
set -e

echo "Starting Backend API (Port 8000)..."
cd backend
source venv/bin/activate
uvicorn main:app --reload --port 8000 &
BACKEND_PID=$!

echo "Starting Next.js Frontend (Port 3000)..."
cd ../frontend
# Ensure npm is in the path
export PATH=$PATH:/usr/local/bin:/opt/homebrew/bin:/opt/homebrew/opt/node/bin
source ~/.bash_profile 2>/dev/null || source ~/.zshrc 2>/dev/null || true
npm run dev &
FRONTEND_PID=$!

echo "Both servers are running!"
echo "Press Ctrl+C to stop both servers."

# Wait for Ctrl+C and then kill both processes
trap "kill $BACKEND_PID $FRONTEND_PID" EXIT
wait
