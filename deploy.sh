#!/bin/bash
# Deployment script for Server Monitor

set -e

echo "🚀 Deploying Server Monitor..."

# Configuration
ENVIRONMENT=${1:-production}
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "📦 Environment: $ENVIRONMENT"
echo "📁 Project Directory: $PROJECT_DIR"

# Function to display colored output
print_header() {
    echo ""
    echo "================================"
    echo "🔧 $1"
    echo "================================"
}

# Backend setup
print_header "Setting up Backend"

cd "$PROJECT_DIR/backend"

# Create virtual environment if it doesn't exist
if [ ! -d "venv" ]; then
    echo "📝 Creating Python virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
source venv/bin/activate

# Install dependencies
echo "📦 Installing backend dependencies..."
pip install -r requirements.txt

# Check for .env file
if [ ! -f ".env" ]; then
    echo "⚠️  .env file not found. Copying from .env.example..."
    cp .env.example .env
    echo "✏️  Please edit backend/.env with your configuration"
fi

echo "✅ Backend setup complete!"

# Frontend setup
print_header "Setting up Frontend"

cd "$PROJECT_DIR/frontend"

# Install dependencies
if [ ! -d "node_modules" ]; then
    echo "📦 Installing frontend dependencies..."
    npm install
else
    echo "📦 Frontend dependencies already installed"
fi

# Check for .env.local file
if [ ! -f ".env.local" ]; then
    echo "⚠️  .env.local file not found. Copying from .env.example..."
    cp .env.example .env.local
    echo "✏️  Please edit frontend/.env.local with your configuration"
fi

# Build frontend
echo "🔨 Building frontend..."
npm run build

echo "✅ Frontend setup complete!"

# Production build
if [ "$ENVIRONMENT" = "production" ]; then
    print_header "Production Build Summary"
    
    echo "📊 Backend:"
    echo "   - Start with: gunicorn -w 4 -k uvicorn.workers.UvicornWorker main:app --bind 0.0.0.0:8000"
    echo "   - Or use: docker-compose up -d"
    
    echo ""
    echo "📊 Frontend:"
    echo "   - Ready in: frontend/dist"
    echo "   - Serve with: npm install -g serve && serve -s dist -l 3000"
    echo "   - Or deploy to: Vercel, Netlify, or your static host"
else
    print_header "Development Setup Complete"
    
    echo "🚀 To start development:"
    echo ""
    echo "Terminal 1 (Backend):"
    echo "  cd backend"
    echo "  source venv/bin/activate"
    echo "  uvicorn main:app --reload"
    echo ""
    echo "Terminal 2 (Frontend):"
    echo "  cd frontend"
    echo "  npm run dev"
    echo ""
    echo "Then open: http://localhost:5173"
fi

print_header "Deployment Complete! ✨"
