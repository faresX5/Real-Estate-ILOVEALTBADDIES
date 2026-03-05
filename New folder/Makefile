.PHONY: help install build start dev test lint clean docker-build docker-up docker-down docker-logs deploy

# Default target
help:
	@echo "Real Estate Backend - Available Commands:"
	@echo ""
	@echo "  make install       - Install dependencies"
	@echo "  make build         - Build the application"
	@echo "  make start         - Start production server"
	@echo "  make dev           - Start development server"
	@echo "  make test          - Run tests"
	@echo "  make test-watch    - Run tests in watch mode"
	@echo "  make lint          - Run linter"
	@echo "  make lint-fix      - Fix linting issues"
	@echo "  make clean         - Clean build artifacts"
	@echo ""
	@echo "Docker Commands:"
	@echo "  make docker-build  - Build Docker image"
	@echo "  make docker-up     - Start Docker containers"
	@echo "  make docker-down   - Stop Docker containers"
	@echo "  make docker-logs   - View Docker logs"
	@echo "  make docker-dev    - Start development Docker environment"
	@echo ""
	@echo "Deployment:"
	@echo "  make deploy        - Run deployment script"
	@echo ""

# Install dependencies
install:
	npm install

# Build the application
build:
	npm run build

# Start production server
start:
	npm start

# Start development server
dev:
	npm run dev

# Run tests
test:
	npm test

# Run tests in watch mode
test-watch:
	npm run test:watch

# Run tests with coverage
test-coverage:
	npm run test:coverage

# Run linter
lint:
	npm run lint

# Fix linting issues
lint-fix:
	npm run lint:fix

# Clean build artifacts
clean:
	rm -rf dist
	rm -rf node_modules
	rm -rf logs/*.log
	rm -rf coverage

# Docker: Build image
docker-build:
	docker-compose build

# Docker: Start containers
docker-up:
	docker-compose up -d

# Docker: Stop containers
docker-down:
	docker-compose down

# Docker: View logs
docker-logs:
	docker-compose logs -f

# Docker: Start development environment
docker-dev:
	docker-compose -f docker-compose.dev.yml up

# Docker: Stop development environment
docker-dev-down:
	docker-compose -f docker-compose.dev.yml down

# Docker: Rebuild and restart
docker-restart: docker-down docker-build docker-up

# Run deployment script
deploy:
	@if [ -f "scripts/deploy.sh" ]; then \
		bash scripts/deploy.sh; \
	else \
		echo "Deployment script not found"; \
	fi

# Setup environment
setup:
	@if [ ! -f ".env" ]; then \
		cp .env.example .env; \
		echo ".env file created. Please configure it."; \
	else \
		echo ".env file already exists"; \
	fi
	npm install

# Full setup (for first time)
init: setup build
	@echo "Setup completed! Run 'make dev' to start development server."
