#!/bin/bash

set -e

echo "🚀 CERT SecuAudit 2.0 - Build Script"
echo "======================================"

# Install dependencies for all packages
echo ""
echo "📦 Installing dependencies..."
npm install

# Build web app
echo ""
echo "🌐 Building Web Application..."
npm run build:web

# Build admin app
echo ""
echo "⚙️  Building Admin Panel..."
npm run build:admin

echo ""
echo "✅ Build completed successfully!"
echo ""
echo "Next steps:"
echo "  - Run 'npm run db:migrate' to set up database"
echo "  - Run 'npm run dev' to start development server"
