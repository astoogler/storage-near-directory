#!/bin/bash
# Deploy script for directory-template
# Usage: ./deploy.sh

set -e

echo "=== Directory Template Deployment ==="
echo ""

# Check prerequisites
if ! command -v npm &> /dev/null; then
    echo "ERROR: npm is not installed."
    exit 1
fi

if ! command -v npx &> /dev/null; then
    echo "ERROR: npx is not installed."
    exit 1
fi

# Check for .env.local
if [ ! -f .env.local ]; then
    echo "ERROR: .env.local not found."
    echo "Copy .env.local.example to .env.local and fill in your values."
    exit 1
fi

echo "1. Installing dependencies..."
npm install

echo ""
echo "2. Running build..."
npm run build

echo ""
echo "3. Build successful! Ready to deploy."
echo ""
echo "To deploy to Vercel:"
echo "  npx vercel --prod"
echo ""
echo "Or connect your GitHub repo to Vercel for auto-deploy on push."
