.PHONY: help install dev backend frontend test test-back test-front lint build migrations migrate createsuperuser

.DEFAULT_GOAL := help

PYTHON := backend/.venv/bin/python
PIP := backend/.venv/bin/pip
PYTEST := .venv/bin/pytest
NVM_NODE_BIN := $(shell ls -d $$HOME/.nvm/versions/node/*/bin 2>/dev/null | sort -V | tail -n 1)
export PATH := $(if $(NVM_NODE_BIN),$(NVM_NODE_BIN):,)$(PATH)

help: ## Mostra esta lista de comandos disponíveis
	@echo "Comandos disponíveis no Church Presenter:"
	@echo ""
	@awk 'BEGIN {FS = ":.*## "} /^[a-zA-Z_-]+:.*## / {printf "  make %-16s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

install: ## Instala dependências do backend (.venv) e do frontend (npm)
	@if [ ! -d backend/.venv ]; then python3 -m venv backend/.venv; fi
	$(PIP) install -r backend/requirements.txt
	cd frontend && npm install

dev: ## Sobe backend (Django) e frontend (Vite) juntos no mesmo terminal
	@if [ ! -f backend/manage.py ]; then \
		echo "Erro: backend/manage.py ainda não foi criado. Inicie o projeto Django primeiro ou rode 'make frontend'."; \
		exit 1; \
	fi
	@bash -c 'trap "kill 0" INT TERM EXIT; ($(PYTHON) backend/manage.py runserver) & (cd frontend && npm run dev) & wait'

backend: ## Roda apenas o servidor Django (backend)
	@if [ ! -f backend/manage.py ]; then \
		echo "Erro: backend/manage.py ainda não foi criado."; \
		exit 1; \
	fi
	$(PYTHON) backend/manage.py runserver

frontend: ## Roda apenas o servidor Vite (frontend)
	cd frontend && npm run dev

test: test-back test-front ## Roda testes do backend (pytest) e validações do frontend (lint + build)

test-back: ## Roda os testes automatizados do backend com pytest
	@if [ ! -f backend/manage.py ]; then \
		echo "Aviso: backend/manage.py ainda não foi criado; pulando pytest por enquanto."; \
	else \
		cd backend && $(PYTEST); \
	fi

test-front: lint build ## Roda lint (oxlint) e build de produção do frontend

lint: ## Executa o linter (oxlint) no frontend
	cd frontend && npm run lint

build: ## Executa checagem TypeScript (tsc -b) e build Vite no frontend
	cd frontend && npm run build

migrations: ## Gera novas migrações do banco Django (makemigrations)
	@if [ ! -f backend/manage.py ]; then \
		echo "Erro: backend/manage.py ainda não foi criado."; \
		exit 1; \
	fi
	$(PYTHON) backend/manage.py makemigrations

migrate: ## Aplica migrações pendentes no banco Django (migrate)
	@if [ ! -f backend/manage.py ]; then \
		echo "Erro: backend/manage.py ainda não foi criado."; \
		exit 1; \
	fi
	$(PYTHON) backend/manage.py migrate

createsuperuser: ## Cria um superusuário administrativo no Django
	@if [ ! -f backend/manage.py ]; then \
		echo "Erro: backend/manage.py ainda não foi criado."; \
		exit 1; \
	fi
	$(PYTHON) backend/manage.py createsuperuser
