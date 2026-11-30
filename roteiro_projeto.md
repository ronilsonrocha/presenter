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
- `types/`: Interfaces TypeScript (`presenter.ts`) estritas (zero `any`) para igrejas (`ChurchProfile`), pregadores (`PreacherProfile`, `PreacherAddress`), versões bíblicas dinâmicas (`BibleVersionOption`), mídias e roteiros (`SchedulePlan`, `ScheduleItem`).
- `hooks/`: Hooks reutilizáveis como `useColorScheme` (Escuro/Claro/Sistema) e `useTransientMessage` (mensagens de feedback com fechamento automático em 5 segundos).
- `utils/`: Funções utilitárias compartilhadas (`preacher.ts` para iniciais, validação e formatação de endereço; `spatialNavigation.ts`).
- `components/`: Componentes reutilizáveis seguindo DRY e KISS (`Modal` com `<dialog>` nativo, `Button`/`IconButton`, `PasswordField`, `ChangePasswordForm`, `ProfileAvatar`, `AvatarPhotoField`, `PreacherFormFields`, `PreacherAddressFieldset`, `ChurchProfileSection`, `BibleVersionsSection`, browsers de mídia/Bíblia e barra lateral de roteiros/prévia).
- `pages/`:
  - `ChurchLoginPage`: Login SaaS da igreja com e-mail e senha, opção **"Permanecer conectado"** persistida em `localStorage` e recuperação de senha por e-mail.
  - `ProfileSelectionPage`: Fundo personalizado em tela cheia pela imagem da igreja, painel lateral com dados completos da igreja + botão **Sair**, card institucional **Admin** (sem foto) e cards dos pregadores (foto própria ou iniciais de nome + sobrenome) com detecção automática de 1º acesso, troca de senha e redefinição por e-mail.
  - `AdminPanelPage`: Painel exclusivo administrativo (sem acesso à projeção e sem foto do admin) para gerenciar pregadores (cadastro obrigatório sem senha inicial, edição completa e exclusão com modal de confirmação), senha do Admin (3 campos), dados/fundo da igreja, versões da Bíblia (adicionar, importar, baixar no sistema, exportar `.json`, habilitar e excluir) e mídias.
  - `PresenterWorkspace`: Home principal do pregador com barra de abas (`MainTabs`), avatar clicável para gerenciar própria foto e senha em `SettingsModal`, troca de perfil, roteiros clicáveis e sincronização com versões bíblicas e mídias configuradas pelo Admin.

---

## 5. Requisitos Funcionais Críticos
- **Exclusão Remota Limpa:** Ao excluir uma mídia pelo celular ou PC, o backend interrompe a reprodução se estiver ativa, apaga o arquivo físico do disco e notifica os clientes via WebSocket.
- **Rotatividade e Segurança de Pregadores:** Cada pregador é vinculado ao e-mail específico da igreja e possui e-mail próprio; não há senha definida no cadastro pelo Admin (o 1º acesso detecta automaticamente a ausência de senha e simula o envio de link ao e-mail do pregador para criação própria). A exclusão exige confirmação em modal (`Não` com foco inicial seguro / `Sim, remover`).
- **Gestão Administrativa Separada:** O Admin gerencia cadastros, senha administrativa (3 campos: senha atual, nova senha, confirmar nova senha), dados e imagem de fundo da igreja, versões bíblicas e acervo, sem acessar a tela de projeção e sem foto própria (representando a igreja). A foto individual e troca de senha pessoal do pregador ficam disponíveis dentro do próprio perfil do pregador.
- **Personalização da Bíblia:** Configuração de fonte, tamanho (unidades relativas `vw`/`clamp`), cor, alinhamento, sombra, fundo (cor, imagem ou vídeo) e slider de opacidade escura (*overlay*), com pré-visualização 16:9 no painel, além de gerenciamento dinâmico de traduções no Admin (adicionar, baixar no sistema e excluir).
- **Acesso Fácil:** Opção "Permanecer conectado" na tela da igreja e futura geração de QR Code na tela de Configurações com o IP local do servidor para pareamento instantâneo no celular.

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

## 7. Histórico de Alterações Implementadas no Frontend
- **Login SaaS e Sessão (`ChurchLoginPage` + `App`):** Login por e-mail/senha da igreja, recuperação por e-mail e checkbox **Permanecer conectado** salvo no `localStorage` (`church_presenter_saved_session`), limpo ao clicar em **Sair**.
- **Tela de Perfis (`ProfileSelectionPage`):** Painel lateral com endereço completo da igreja (nome, e-mail, rua, número, ponto de referência, cidade, telefone, pastor responsável e total de pregadores), imagem de fundo em tela cheia configurada pelo Admin, card **Admin** institucional sem foto e cards dos pregadores com foto própria ou iniciais (`getPreacherInitials`) + fluxo automático de **1º acesso** e **Trocar senha**.
- **Cadastro e Gestão de Pregadores (`AdminPanelPage` + `PreacherFormFields` + `PreacherAddressFieldset`):** Remoção da senha e foto no cadastro, obrigatoriedade de todos os campos pessoais e residenciais (`Nome`, `Sobrenome`, `E-mail`, `Telefone`, `Função`, `Sexo`, `Idade`, `Rua`, `Número`, `Bairro`, `CEP`, `Cidade`, `UF`, `País`, mantendo apenas `Ponto de referência` opcional), troca do botão de chave por **Editar**, modal de confirmação ao excluir na lixeira e mensagens temporárias de **5 segundos** (`useTransientMessage`).
- **Admin Exclusivo e Dados da Igreja (`AdminPanelPage` + `ChurchProfileSection`):** Remoção do botão de projeção e da foto do Admin; seção **Senha do Admin** com 3 campos (**Senha atual**, **Nova senha**, **Confirmar nova senha**); seção **Dados da Igreja** com upload de imagem de fundo e todos os dados cadastrais editáveis (incluindo e-mail visível).
- **Versões da Bíblia Dinâmicas (`BibleVersionsSection` + `BibleBrowser`):** Cadastro manual/importação de arquivo, catálogo para baixar Bíblias dentro do sistema, download `.json`, ativação para pregadores e exclusão confirmada.
- **Perfil do Pregador no Workspace (`MainTabs` + `SettingsModal`):** Avatar e nome do pregador conectado na barra superior com acesso rápido em **Configurações > Meu Perfil e Senha** para o próprio pregador adicionar/alterar foto e trocar sua senha.

---

## Instrução Inicial para a IA
Leia todo este documento e inicie **estritamente pela Fase 1** (começando pelo setup do backend Django + Pytest e o app `accounts`). Explique cada decisão nativa do Django tomada antes de avançar para o frontend.