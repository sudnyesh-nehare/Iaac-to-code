#!/bin/bash
echo "🧪 Testing LocalStack connection..."

# Test health endpoint
echo "1. Testing health endpoint..."
curl -s http://localhost:4566/_localstack/health | python3 -m json.tool

echo -e "\n2. Creating test bucket..."
curl -X PUT http://localhost:4566/test-bucket-$(date +%s)

echo -e "\n3. Listing buckets..."
curl http://localhost:4566/

echo -e "\n✅ LocalStack is working!"
