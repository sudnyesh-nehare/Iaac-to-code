#!/bin/bash
echo "🚀 Starting InfraSync AI..."

# Check if LocalStack is running
if ! curl -s http://localhost:4566/_localstack/health > /dev/null; then
    echo "❌ LocalStack is not running. Starting it..."
    
    # Start LocalStack in background
    docker run -d \
        --name localstack \
        -p 4566:4566 \
        -p 4510-4559:4510-4559 \
        -e SERVICES=s3,ec2,rds,dynamodb,lambda \
        -e DEBUG=1 \
        -e DISABLE_CORS_CHECKS=1 \
        -e EXTRA_CORS_ALLOWED_ORIGINS=* \
        localstack/localstack
    
    echo "⏳ Waiting for LocalStack to start..."
    sleep 10
fi

# Check for port 3000
echo "Checking port 3000..."
if lsof -Pi :3000 -sTCP:LISTEN -t >/dev/null ; then
    echo "⚠️ Port 3000 is in use. Using port 8080 instead..."
    PORT=8080
else
    PORT=3000
fi

# Start the frontend
echo "Starting frontend on port $PORT..."
cd frontend
python3 -m http.server $PORT &
SERVER_PID=$!

echo "=========================================="
echo "✅ InfraSync AI is running!"
echo ""
echo "Frontend: http://localhost:$PORT"
echo "LocalStack: http://localhost:4566"
echo ""
echo "Press Ctrl+C to stop"
echo "=========================================="

# Wait for Ctrl+C
trap "kill $SERVER_PID; docker stop localstack; docker rm localstack" INT
wait
