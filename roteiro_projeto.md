# Especificação e Roteiro: Sistema Local de Projeção para Igrejas

## 1. Visão Geral
Aplicação full-stack que roda localmente no computador da igreja (Ubuntu/Desktop) para projeção em telão via cabo HDMI (modo estender).
- **PC-First:** O pastor pode operar tudo diretamente pelo notebook/PC.
- **Controle Remoto Opcional (PWA):** Qualquer celular (Android ou iOS) na mesma rede Wi-Fi pode se conectar via QR Code e controlar a projeção em tempo real, além de enviar e excluir mídias.
- **100% Offline:** Não depende de internet para funcionar durante o culto.

---

## 2. Stack Tecnológica Obrigatória
- **Backend:** Python 3, Django, Django REST Framework (DRF), Django Channels (`InMemoryChannelLayer`, sem Redis), `djangorestframework-simplejwt`, `django-cors-headers`, SQLite.
- **Testes Backend:** `pytest`, `pytest-django`, `model-bakery`.
- **Frontend:** React, TypeScript (modo estrito, **proibido usar `any`**), Vite, Tailwind CSS, PWA (`manifest.json`).

---

## 3. Regras Estritas de Engenharia e Estudo
1. **Nativo Primeiro (Sem Reinventar a Roda):** Utilize sempre recursos nativos do Django e DRF (`AbstractUser`, `ModelViewSet`, `GenericAPIView`, `Permissions`, `Serializers`, `FileField`, `Signals`). Só crie métodos customizados se não existir solução nativa.
2. **Simplicidade e Reaproveitamento (KISS e DRY):** Crie componentes React reutilizáveis (ex: `<Modal>`, `<MediaCard>`, `<Button>`) e evite abstrações desnecessárias.
3. **Documentação Didática:** Todo arquivo/módulo criado deve conter comentários objetivos explicando **o porquê** do uso de cada método nativo do Django/DRF/React, pois este projeto será usado como material de estudo para reconstrução manual futura.
4. **Testes Obrigatórios:** Toda funcionalidade de backend (Models, APIs, Permissões, Exclusão de arquivos) deve vir acompanhada de testes automatizados em `pytest`.
5. **Execução por Fases:** NÃO gere o projeto inteiro de uma vez. Execute uma fase por vez, valide os testes e aguarde aprovação antes de avançar.

---

## 4. Arquitetura Modular

### Backend (`backend/`)
- `accounts/`: `AbstractUser` customizado (`nome_exibicao`, `foto_perfil`), autenticação JWT (login apenas com `username` e `password`, sem exigir e-mail), endpoint público de listagem de perfis (estilo Netflix), setup inicial (quando não há usuários no banco) e CRUD de pastores restrito a `is_staff`.
- `projecao/`: Model `TemaProjecao` (por usuário) e `Consumer` WebSocket (Django Channels) com autenticação via token JWT para sincronizar `/controle` (PC/Celular) e `/projetor`.
- `biblia/`: Gerenciamento de múltiplos arquivos `.sqlite` na pasta `biblias/` (instalar/desinstalar traduções) e busca rápida por livro/capítulo/versículo/texto.
- `midias/`: Upload, listagem e exclusão física (`FileField` + signal `post_delete`) de vídeos (MP4), áudios (MP3), imagens e PDFs. Separação entre mídias pessoais do pastor e mídias fixas/compartilhadas da igreja.

### Frontend (`frontend/src/`)
- `types/`: Interfaces TypeScript espelhando os serializers do Django.
- `services/`: Cliente HTTP (com interceptor JWT) e hook/serviço de WebSocket com reconexão automática.
- `components/`: Componentes reutilizáveis com Tailwind CSS.
- `pages/`:
  - `LoginPerfis`: Tela estilo Netflix (cards com foto e nome) + botão `Config` protegido por senha de admin. No celular, opção "Manter conectado" (`localStorage` vs `sessionStorage`).
  - `PainelControle`: Responsivo (painel completo lado a lado no PC; abas no celular). Inclui atalhos de teclado no PC (`←`/`→`, `Espaço`, `B` = tela preta, `L` = limpar texto) e botão "Assumir Controle" para evitar interferência entre pastores.
  - `TelaProjetor` (`/projetor`): Tela limpa em fullscreen para o cabo HDMI.

---

## 5. Requisitos Funcionais Críticos
- **Exclusão Remota Limpa:** Ao excluir uma mídia pelo celular ou PC, o backend interrompe a reprodução se estiver ativa, apaga o arquivo físico do disco e notifica os clientes via WebSocket.
- **Rotatividade de Pastores:** Ao remover um pastor nas Configurações, excluir automaticamente sua pasta/arquivos pessoais do disco.
- **Redefinição de Senha Offline:** Feita localmente pelo Administrador na tela de Configurações (definindo senha temporária ou código local).
- **Personalização da Bíblia:** Configuração de fonte, tamanho (unidades relativas `vw`/`clamp`), cor, alinhamento, sombra, fundo (cor, imagem ou vídeo) e slider de opacidade escura (*overlay*), com pré-visualização 16:9 no painel.
- **Acesso Fácil:** Geração de QR Code na tela de Configurações com o IP local do servidor para pareamento instantâneo no celular.

---

## 6. Fases de Desenvolvimento

### Fase 1: Setup, Autenticação e Perfis (Estilo Netflix)
- Configurar projeto Django + DRF + SimpleJWT + CORS + Pytest.
- Criar app `accounts` com `AbstractUser` customizado (`nome_exibicao`, `foto_perfil`).
- Criar endpoints:
  - `GET /api/perfis/` (público: retorna apenas `id`, `username`, `nome_exibicao`, `foto_perfil`).
  - `POST /api/token/` e `POST /api/token/refresh/` (SimpleJWT).
  - CRUD de pastores em `/api/admin/pastores/` (restrito a `IsAdminUser`, com limpeza de arquivos ao deletar).
- Escrever testes em `pytest` cobrindo listagem, login, permissões e exclusão.
- Configurar frontend (Vite + React + TS + Tailwind) com a tela `LoginPerfis` e o modal de `Config`.

### Fase 2: Tempo Real (WebSockets) e Tela do Projetor
- Configurar Django Channels (`InMemoryChannelLayer`) com validação de JWT no handshake.
- Criar rota `/projetor` e estrutura base do `PainelControle` sincronizados em tempo real.
- Implementar atalhos de teclado no PC (`B`, `L`, setas) e trava de controle ("Assumir controle").
- Testes de conexão e envio de eventos no WebSocket.

### Fase 3: Módulo da Bíblia e Temas Visuais
- Implementar app `biblia` lendo arquivos `.sqlite` dinâmicos (listar, instalar via upload, desinstalar e buscar versículos).
- Implementar `TemaProjecao` no app `projecao` (CRUD por usuário) e aplicar CSS dinâmico com *overlay* e pré-visualização 16:9 no React.
- Testes em `pytest` para busca bíblica e CRUD de temas.

### Fase 4: Mídias (Vídeo/Áudio/Imagem) e PDFs
- Implementar app `midias` com upload, separação pessoal vs. igreja, botão "Limpar envios de hoje" e exclusão física via `post_delete`.
- Integrar player HTML5 (`<video>`, `<audio>`) e visualizador de PDF na rota `/projetor`, controlados remotamente via WebSocket.
- Testes em `pytest` validando upload, isolamento por usuário e remoção física do arquivo no disco.

### Fase 5: Experiência Desktop e PWA
- Endpoint para detectar IP local da máquina e gerar QR Code no modal de Configurações.
- Configurar `manifest.json` e ícones para instalação como PWA no Android e iOS.
- Criar script de inicialização e atalho `.desktop` para Ubuntu (rodar sem precisar abrir terminal).

---

## Instrução Inicial para a IA
Leia todo este documento e inicie **estritamente pela Fase 1** (começando pelo setup do backend Django + Pytest e o app `accounts`). Explique cada decisão nativa do Django tomada antes de avançar para o frontend.