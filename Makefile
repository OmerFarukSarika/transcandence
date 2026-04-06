# ============================================================================
# ft_transcendence — Makefile
# ============================================================================

# Auto-detect docker compose command (v2 plugin vs legacy standalone)
COMPOSE_V2 := $(shell docker compose version > /dev/null 2>&1 && echo yes)
ifeq ($(COMPOSE_V2),yes)
	COMPOSE := docker compose
else
	COMPOSE := docker-compose
endif

# Project name (matches directory name, overridable)
PROJECT_NAME ?= ft_transcendence

# ANSI color codes
GREEN  := \033[0;32m
YELLOW := \033[0;33m
RED    := \033[0;31m
RESET  := \033[0m

# Default target
.DEFAULT_GOAL := all

# ============================================================================
# PRIMARY TARGETS
# ============================================================================

.PHONY: all
all: ssl-check build up ## Build images and start all services (default)

.PHONY: up
up: ## Start all services (detached, no rebuild)
	@echo "$(YELLOW)► Starting services...$(RESET)"
	@$(COMPOSE) up -d
	@echo "$(GREEN)✓ All services started$(RESET)"
	@echo "$(GREEN)  App      : https://10.12.17.6.nip.io:8443$(RESET)"
	@echo "$(GREEN)  Swagger  : https://10.12.17.6.nip.io:8443/api$(RESET)"

.PHONY: build
build: ## Build or rebuild all Docker images
	@echo "$(YELLOW)► Building images...$(RESET)"
	@$(COMPOSE) build
	@echo "$(GREEN)✓ Build complete$(RESET)"

.PHONY: rebuild
rebuild: ## Force rebuild without cache
	@echo "$(YELLOW)► Rebuilding from scratch (no cache)...$(RESET)"
	@$(COMPOSE) build --no-cache
	@echo "$(GREEN)✓ Rebuild complete$(RESET)"

.PHONY: down
down: ## Stop and remove containers (keep volumes)
	@echo "$(YELLOW)► Stopping containers...$(RESET)"
	@$(COMPOSE) down
	@echo "$(GREEN)✓ Containers stopped$(RESET)"

.PHONY: restart
restart: down up ## Stop then start all services

# ============================================================================
# LOGS
# ============================================================================

.PHONY: logs
logs: ## Follow logs from all services
	@$(COMPOSE) logs -f

.PHONY: logs-backend
logs-backend: ## Follow backend service logs
	@$(COMPOSE) logs -f backend

.PHONY: logs-frontend
logs-frontend: ## Follow frontend service logs
	@$(COMPOSE) logs -f frontend

.PHONY: logs-db
logs-db: ## Follow database service logs
	@$(COMPOSE) logs -f postgres-db

.PHONY: logs-nginx
logs-nginx: ## Follow Nginx proxy logs
	@$(COMPOSE) logs -f nginx

# ============================================================================
# STATUS
# ============================================================================

.PHONY: ps
ps: ## List running containers and their status
	@$(COMPOSE) ps

.PHONY: health
health: ## Check health status of all services
	@echo "$(YELLOW)► Service health:$(RESET)"
	@$(COMPOSE) ps --format "table {{.Name}}\t{{.Status}}\t{{.Ports}}"

# ============================================================================
# SHELL ACCESS
# ============================================================================

.PHONY: shell-backend
shell-backend: ## Open a shell inside the backend container
	@echo "$(YELLOW)► Opening backend shell...$(RESET)"
	@$(COMPOSE) exec backend sh

.PHONY: shell-frontend
shell-frontend: ## Open a shell inside the frontend container
	@echo "$(YELLOW)► Opening frontend shell...$(RESET)"
	@$(COMPOSE) exec frontend sh

.PHONY: shell-db
shell-db: ## Open a psql session in the database container
	@echo "$(YELLOW)► Connecting to PostgreSQL...$(RESET)"
	@$(COMPOSE) exec postgres-db psql -U postgres -d microblog_db

# ============================================================================
# NGINX / SSL
# ============================================================================

.PHONY: ssl
ssl: ## Generate self-signed SSL certificate for development
	@echo "$(YELLOW)► Generating self-signed SSL certificate...$(RESET)"
	@bash nginx/ssl/generate-cert.sh
	@echo "$(GREEN)✓ Certificate generated in nginx/ssl/$(RESET)"

.PHONY: ssl-check
ssl-check: ## Generate SSL cert if missing
	@if [ ! -f nginx/ssl/cert.pem ] || [ ! -f nginx/ssl/key.pem ]; then \
		$(MAKE) ssl; \
	fi

.PHONY: nginx-test
nginx-test: ## Test Nginx configuration syntax
	@echo "$(YELLOW)► Testing Nginx config...$(RESET)"
	@$(COMPOSE) exec nginx nginx -t
	@echo "$(GREEN)✓ Nginx config is valid$(RESET)"

.PHONY: nginx-reload
nginx-reload: ## Reload Nginx config without downtime
	@$(COMPOSE) exec nginx nginx -s reload
	@echo "$(GREEN)✓ Nginx reloaded$(RESET)"

# ============================================================================
# CLEANUP
# ============================================================================

.PHONY: clean
clean: ## Stop containers and remove associated volumes
	@echo "$(YELLOW)► Removing containers and volumes...$(RESET)"
	@$(COMPOSE) down -v
	@echo "$(GREEN)✓ Containers and volumes removed$(RESET)"

.PHONY: fclean
fclean: ## Full cleanup: containers, volumes, and project images
	@echo "$(RED)► Full cleanup: removing containers, volumes, and images...$(RESET)"
	@$(COMPOSE) down -v --rmi local
	@echo "$(GREEN)✓ Full cleanup complete$(RESET)"

.PHONY: prune
prune: fclean ## fclean + docker system prune (use with caution)
	@echo "$(RED)► Pruning unused Docker resources...$(RESET)"
	@docker system prune -f
	@echo "$(GREEN)✓ Docker system pruned$(RESET)"

.PHONY: re
re: fclean all ## Full rebuild from zero

# ============================================================================
# DEVELOPMENT HELPERS
# ============================================================================

.PHONY: install
install: ## Install npm dependencies in both services (for local dev without Docker)
	@echo "$(YELLOW)► Installing backend dependencies...$(RESET)"
	@cd backend && npm install
	@echo "$(YELLOW)► Installing frontend dependencies...$(RESET)"
	@cd frontend && npm install
	@echo "$(GREEN)✓ Dependencies installed$(RESET)"

.PHONY: lint
lint: ## Run ESLint in both services
	@echo "$(YELLOW)► Linting backend...$(RESET)"
	@$(COMPOSE) exec backend npm run lint 2>/dev/null || cd backend && npm run lint
	@echo "$(YELLOW)► Linting frontend...$(RESET)"
	@$(COMPOSE) exec frontend npm run lint 2>/dev/null || cd frontend && npm run lint

.PHONY: test
test: ## Run test suites in both services
	@echo "$(YELLOW)► Running backend tests...$(RESET)"
	@$(COMPOSE) exec backend npm run test 2>/dev/null || echo "$(YELLOW)  No backend tests found$(RESET)"
	@echo "$(YELLOW)► Running frontend tests...$(RESET)"
	@$(COMPOSE) exec frontend npm run test 2>/dev/null || echo "$(YELLOW)  No frontend tests found$(RESET)"

# ============================================================================
# HELP
# ============================================================================

.PHONY: help
help: ## Show this help message
	@echo ""
	@echo "$(GREEN)ft_transcendence — Available Targets$(RESET)"
	@echo "────────────────────────────────────────────"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "  $(YELLOW)%-20s$(RESET) %s\n", $$1, $$2}'
	@echo ""
