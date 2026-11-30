# Church Presenter

Sistema SaaS multi-igrejas e local de projeção para cultos (Bíblia, Músicas, Imagens, Apresentações em PDF, Vídeos e Roteiros), projetado com foco em operação rápida no computador e futura integração com backend Django e controle remoto PWA.

---

## Estrutura do Repositório

```text
presenter/
├── README.md                  # Visão geral e guia rápido do projeto
├── Makefile                   # Atalhos para rodar e testar backend + frontend juntos
├── .gitignore                 # Regras unificadas (Sistema/IDE, .env, Frontend e Backend)
├── roteiro_projeto.md         # Especificação, arquitetura modular e fases do projeto
├── backend/                   # Ambiente Python/Django (requirements.txt + .venv; projeto Django em construção)
└── frontend/                  # Aplicação React + TypeScript + Vite + Tailwind CSS
    └── DOCUMENTACAO.md        # Arquitetura, padrões React/TS e inventário do frontend
```

*(A estrutura completa do `backend/` em Python/Django + DRF + Django Channels será construída por fases conforme o [roteiro_projeto.md](./roteiro_projeto.md).)*

---

## Stack Tecnológica

- **Frontend (implementado):** React `19.3.1`, TypeScript estrito (`strict: true`, zero `any`), Vite `8.4`, Tailwind CSS v4, Lucide React e Oxlint.
- **Backend (planejado):** Python 3, Django, Django REST Framework (DRF), SimpleJWT, Django Channels (`InMemoryChannelLayer`), SQLite e `pytest`.

---

## Funcionalidades Já Disponíveis no Frontend

- **Acesso SaaS Multi-Igrejas:** login por e-mail/senha da igreja com opção **Permanecer conectado** (`localStorage`) e recuperação de senha.
- **Seleção de Perfis:** painel lateral com dados da igreja, fundo personalizável em tela cheia, perfil institucional **Admin** e perfis individuais de pregadores (iniciais ou foto própria) com fluxo automático de **1º acesso** por e-mail e troca de senha.
- **Painel Admin:** cadastro, edição e remoção confirmada de pregadores (com endereço residencial completo e CEP), troca de senha administrativa, edição dos dados/fundo da igreja, gestão dinâmica de versões da Bíblia (adicionar, importar, baixar no sistema/JSON e excluir) e gestão de mídias.
- **Workspace de Projeção:** módulo de **Bíblia** (com seletor de versões sincronizado ao Admin e histórico retrátil), player contínuo de **Músicas**, **Imagens** por pastas, **Apresentação (PDF)**, **Vídeos**, **Roteiros** clicáveis e prévia 16:9 ao vivo com temas Claro/Escuro/Sistema e layout responsivo para notebooks 14" até monitores grandes.

---

## Atalhos do Makefile (Comandos Rápidos)

Na raiz do projeto (`presenter/`), você pode usar o `make` para automatizar frontend e backend sem precisar ativar o `.venv` manualmente nem abrir vários terminais:

| Comando | O que faz |
| :--- | :--- |
| `make help` | Lista todos os atalhos disponíveis no terminal. |
| `make install` | Cria `backend/.venv` (se não existir) e instala dependências do backend e frontend. |
| `make dev` | Sobe o **backend (Django)** e o **frontend (Vite)** juntos no mesmo terminal (`Ctrl+C` encerra ambos). |
| `make backend` | Roda apenas o servidor Django (`runserver`). |
| `make frontend` | Roda apenas o servidor de desenvolvimento do frontend (`npm run dev`). |
| `make test` | Executa toda a suíte de validação: `pytest` no backend + `lint` e `build` no frontend. |
| `make test-back` | Executa apenas os testes do backend (`pytest`). |
| `make test-front` | Executa apenas `lint` (`oxlint`) e `build` (`tsc -b && vite build`) no frontend. |
| `make lint` | Executa apenas o `oxlint` no frontend. |
| `make build` | Executa apenas `tsc -b && vite build` no frontend. |
| `make migrations` | Gera novos arquivos de migração do Django (`makemigrations`). |
| `make migrate` | Aplica as migrações pendentes no banco Django (`migrate`). |
| `make createsuperuser` | Cria um superusuário administrativo no Django. |

> **Observação:** comandos que dependem do servidor Django (`make dev`, `make backend`, `make migrate`, `make migrations`, `make createsuperuser`) ficarão ativos assim que inicializarmos o `backend/manage.py` na Fase 1.

---

## Como Rodar o Frontend Localmente

```bash
make frontend
# ou manualmente:
cd frontend
npm install
npm run dev
```

### Validação (Lint e Build de Produção)

```bash
make test-front
# ou manualmente:
cd frontend
npm run lint   # Oxlint
npm run build  # TypeScript (tsc -b) + Vite build
```

---

## Documentação Complementar

- **[roteiro_projeto.md](./roteiro_projeto.md):** especificação completa, regras de engenharia e roadmap do backend/frontend.
- **[frontend/DOCUMENTACAO.md](./frontend/DOCUMENTACAO.md):** detalhamento da arquitetura React, fluxo unidirecional, componentes reutilizáveis e utilitários.
