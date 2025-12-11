#!/bin/bash

# Docker Start Script for Vox Portfolio
# This script helps start the application in Docker

set -e

echo "🚀 Starting Vox Portfolio with Docker..."

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker and try again."
    exit 1
fi

# Check if docker compose is available
if ! docker compose version &> /dev/null; then
    echo "❌ docker compose is not available. Please install Docker and try again."
    exit 1
fi

# Check for production mode
if [ "$1" == "prod" ]; then
    echo "📦 Starting in PRODUCTION mode..."
    
    # Check for production env files
    if [ ! -f "backend/.env.production" ]; then
        echo "⚠️  backend/.env.production not found. Creating from example..."
        cp backend/.env.production.example backend/.env.production
        echo "⚠️  Please update backend/.env.production with your production values!"
    fi
    
    if [ ! -f "frontend/.env.production" ]; then
        echo "⚠️  frontend/.env.production not found. Creating from example..."
        cp frontend/.env.production.example frontend/.env.production
        echo "⚠️  Please update frontend/.env.production with your production values!"
    fi
    
    # Build and start
    docker compose -f docker-compose.prod.yml build
    docker compose -f docker-compose.prod.yml up -d
    
    echo "✅ Production containers started!"
    echo "📊 View logs: docker compose -f docker-compose.prod.yml logs -f"
else
    echo "🔧 Starting in DEVELOPMENT mode..."
    
    # Build and start
    docker compose build
    docker compose up -d
    
    echo "✅ Development containers started!"
    echo "📊 View logs: docker compose logs -f"
    echo ""
    echo "🌐 Frontend: http://localhost:3000"
    echo "🌐 Backend:  http://localhost:3001"
    echo "💚 Health:   http://localhost:3001/health"
fi

echo ""
echo "📋 Container status:"
docker compose ps

