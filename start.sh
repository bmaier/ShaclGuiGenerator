#!/bin/bash

# Function to clean up background processes
cleanup() {
    echo "� Stopping services..."
    [ -n "$BACKEND_PID" ] && kill $BACKEND_PID 2>/dev/null
    [ -n "$FRONTEND_PID" ] && kill $FRONTEND_PID 2>/dev/null
    exit
}

trap cleanup EXIT SIGINT SIGTERM

echo "�🚀 Starting SHACL Generator Environment..."

# 1. Backend Setup
echo "📦 Setting up Python Backend..."
cd backend
if [ ! -d "venv" ]; then
    python3 -m venv venv
fi
source venv/bin/activate
pip install -q fastapi uvicorn watchfiles rdflib pydantic python-multipart pyld requests pyshacl

# Start Backend in background
echo "📡 Launching API on http://localhost:8000 ..."
uvicorn main:app --reload --port 8000 &
BACKEND_PID=$!
cd ..

# 2. Frontend Setup
echo "🎨 Setting up React Frontend..."
cd frontend
if [ ! -d "node_modules" ]; then
    echo "Installing frontend dependencies..."
    npm install
fi

# Only init tailwind if configs are missing
if [ ! -f "tailwind.config.js" ] || [ ! -f "postcss.config.js" ]; then
    echo "Initializing Tailwind CSS..."
    npx tailwindcss init -p
fi

# Start Frontend
echo "✨ Launching UI on http://localhost:3000 ..."
npm run dev &
FRONTEND_PID=$!
cd ..

echo "✅ All systems go! Press Ctrl+C to stop."

# Wait for background processes
wait