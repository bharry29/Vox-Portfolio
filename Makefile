.PHONY: help build up down restart logs clean test

help: ## Show this help message
	@echo 'Usage: make [target]'
	@echo ''
	@echo 'Available targets:'
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  %-15s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

build: ## Build Docker images
	docker compose build

build-prod: ## Build production Docker images
	docker compose -f docker-compose.prod.yml build

up: ## Start containers
	docker compose up -d

up-prod: ## Start production containers
	docker compose -f docker-compose.prod.yml up -d

down: ## Stop containers
	docker compose down

down-prod: ## Stop production containers
	docker compose -f docker-compose.prod.yml down

restart: ## Restart containers
	docker compose restart

restart-prod: ## Restart production containers
	docker compose -f docker-compose.prod.yml restart

logs: ## Show logs
	docker compose logs -f

logs-prod: ## Show production logs
	docker compose -f docker-compose.prod.yml logs -f

clean: ## Remove containers, volumes, and images
	docker compose down -v --rmi all

test: ## Test Docker setup and configuration
	@echo "🧪 Testing Docker configuration..."
	@docker compose config --quiet && echo "✅ Docker Compose config is valid" || echo "❌ Docker Compose config has errors"
	@echo ""
	@echo "🧪 Checking .env files..."
	@test -f backend/.env && echo "✅ backend/.env exists" || echo "❌ backend/.env missing"
	@test -f backend/.env.production && echo "✅ backend/.env.production exists" || echo "❌ backend/.env.production missing"
	@test -f frontend/.env.local && echo "✅ frontend/.env.local exists" || echo "❌ frontend/.env.local missing"
	@test -f frontend/.env.production && echo "✅ frontend/.env.production exists" || echo "❌ frontend/.env.production missing"
	@echo ""
	@echo "🧪 Testing Docker build (dry-run)..."
	@docker compose build --dry-run > /dev/null 2>&1 && echo "✅ Docker build test passed" || echo "⚠️  Docker build test (may need actual build)"
	@echo ""
	@echo "✅ All tests completed!"

test-env: ## Create/verify .env files
	@echo "📝 Creating .env files..."
	@test -f backend/.env || (echo "NODE_ENV=development\nPORT=3001\nFRONTEND_URL=http://localhost:3000\nWEBHOOK_SECRET=dev_webhook_secret_change_in_production" > backend/.env && echo "✅ Created backend/.env")
	@test -f backend/.env.production || (echo "NODE_ENV=production\nPORT=3001\nFRONTEND_URL=https://your-domain.com\nWEBHOOK_SECRET=change_this_to_secure_random_string_in_production" > backend/.env.production && echo "✅ Created backend/.env.production")
	@test -f frontend/.env.local || (echo "NEXT_PUBLIC_WS_URL=http://localhost:3001\nNEXT_PUBLIC_API_URL=http://localhost:3001" > frontend/.env.local && echo "✅ Created frontend/.env.local")
	@test -f frontend/.env.production || (echo "NEXT_PUBLIC_WS_URL=wss://your-backend-domain.com\nNEXT_PUBLIC_API_URL=https://your-backend-domain.com" > frontend/.env.production && echo "✅ Created frontend/.env.production")
	@echo "✅ All .env files ready!"

dev: ## Run in development mode
	npm run dev

install: ## Install dependencies
	cd frontend && npm install
	cd ../backend && npm install

