#!/bin/bash
# InfraSync AI - Quick Start Script

echo "🚀 Starting InfraSync AI..."

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
fi

# Start LocalStack
echo "Starting LocalStack..."
docker-compose up -d localstack

# Wait for LocalStack to be ready
echo "Waiting for LocalStack to be ready..."
sleep 10

# Test LocalStack
echo "Testing LocalStack connection..."
curl -f http://localhost:4566/_localstack/health && echo "✅ LocalStack is ready!"

# Start backend (optional)
# echo "Starting backend..."
# docker-compose up -d backend

# Start frontend with simple HTTP server
echo "Starting frontend..."
cd frontend && python3 -m http.server 3000 &
cd ..

echo "=========================================="
echo "✅ InfraSync AI is running!"
echo ""
echo "Frontend: http://localhost:3000"
echo "LocalStack: http://localhost:4566"
echo "Health Check: http://localhost:4566/_localstack/health"
echo ""
echo "Press Ctrl+C to stop"
echo "=========================================="

# Keep script running
wait