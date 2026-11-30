# Documentação Técnica do Frontend — Church Presenter

Este documento descreve a arquitetura, os padrões do React/TypeScript adotados, os componentes reutilizáveis e o motivo técnico de cada escolha feita no frontend (`frontend/`).

---

## 1. Stack e Ferramentas Utilizadas

| Tecnologia / Ferramenta | Versão / Configuração | Por que foi utilizada |
| :--- | :--- | :--- |
| **React** (`react`, `react-dom`) | `^19.3.1` | Construção declarativa da interface baseada em componentes funcionais e hooks nativos (`useState`, `useEffect`, `useMemo`, `useRef`, `useId`, `useCallback`). |
| **TypeScript** (`typescript`) | `~7.0.2` (`strict: true`, `noImplicitAny: true`, `noUnusedLocals`, `noUnusedParameters`) | Segurança estrita de tipos em tempo de compilação, eliminando bugs de propriedades inexistentes e impedindo uso de `any`. |
| **Vite** (`vite`, `@vitejs/plugin-react`) | `^8.4.0` | Empacotador rápido para desenvolvimento com HMR e build de produção otimizado. |
| **Tailwind CSS v4** (`@tailwindcss/vite`) | `^4.3.5` | Estilização utilitária direta no JSX com variáveis CSS de tema (`bg-(--bg-panel)`, `text-(--text-primary)`) e responsividade desktop (`lg:`, `xl:`, `2xl:`). |
| **Lucide React** (`lucide-react`) | `^1.83.0` | Biblioteca leve e consistente de ícones vetoriais SVG com suporte nativo a `aria-hidden="true"`. |
| **Oxlint** (`oxlint`) | `^1.94.0` (`plugins: ["react", "typescript", "oxc"]`) | Verificação estática ultrarrápida garantindo boas práticas de hooks (`react/rules-of-hooks`) e qualidade de código. |

---

## 2. Padrão Arquitetural Adotado (Padrão Direto do React)

O projeto segue o **padrão idiomático oficial do React moderno**:

1. **Componentes Funcionais + Hooks (sem classes):**
   Toda interface e lógica de apresentação usa funções puras com hooks nativos (`useState`, `useEffect`, `useMemo`, `useRef`, `useId`, `useCallback`).
2. **Fluxo Unidirecional de Dados e *Lifting State Up* (Elevação de Estado):**
   O estado global compartilhado da igreja — sessão conectada (`church`), senha administrativa (`adminPassword`), lista de pregadores (`preachers`), versões bíblicas (`bibleVersions`, `enabledBibleVersions`) e acervo de mídias (`images`, `presentations`, `videos`, `tracks`) — vive no componente raiz [`App.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/App.tsx).
   - Os dados descem via **props** para as telas (`ChurchLoginPage`, `ProfileSelectionPage`, `AdminPanelPage`, `PresenterWorkspace`).
   - As ações sobem via **callbacks** (`onAddPreacher`, `onUpdatePreacher`, `onRemovePreacher`, `onAddBibleVersion`, etc.).
   - **Por que usar isso?** Evita complexidade prematura de gerenciadores externos (Redux/Zustand) enquanto a árvore de telas é enxuta e previsível, facilitando a futura troca dos callbacks em `App.tsx` por chamadas HTTP/WebSocket ao backend Django/DRF.
3. **Composição e Genéricos TypeScript (`<T>`):**
   Em vez de duplicar componentes por tipo de mídia ou lista, usamos genéricos tipados e *render props*:
   - [`MediaGalleryBrowser.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/ui/MediaGalleryBrowser.tsx) (`<T extends BaseMediaItem>`) serve tanto para **Imagens** quanto para **Apresentação (PDF)**.
   - [`SelectableList.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/ui/SelectableList.tsx) (`<T>`) exibe tanto strings (`Livros` da Bíblia) quanto números (`Capítulos`).
4. **Componentes Controlados com Fallback Não-Controlado:**
   Os browsers de mídia aceitam estado controlado vindo de `PresenterWorkspace` (permitindo que o **Roteiro** troque aba e seleção remotamente) ou gerenciam estado local se usados isoladamente.
5. **Nativo Primeiro (Plataforma Web Sem Reinventar a Roda):**
   - Modais usam `<dialog>` nativo (`showModal()`, `::backdrop`, `Esc`, retorno automático de foco ao gatilho e `closedby="any"` com fallback) em [`Modal.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/ui/Modal.tsx).
   - Temas Claro/Escuro/Sistema usam CSS nativo `color-scheme` e `light-dark()` sincronizados com `<meta name="color-scheme">` em [`index.css`](file:///home/ronilson/Documentos/presenter/frontend/src/index.css) e [`useColorScheme.ts`](file:///home/ronilson/Documentos/presenter/frontend/src/hooks/useColorScheme.ts).
   - Formulários usam `<form method="POST">`, `<fieldset>` + `<legend>`, `required`, `useId()` para associação `<label htmlFor>` e tokens semânticos de `autocomplete`.

---

## 3. Fluxo de Navegação e Estado da Aplicação

```text
ChurchLoginPage (E-mail/Senha da igreja + "Permanecer conectado" em localStorage)
       │
       ▼
ProfileSelectionPage (Fundo personalizado + Dados da igreja + Card Admin + Cards dos Pregadores)
       ├──► Card Admin (sem foto) ──► AdminPanelPage
       │                                ├── Pregadores (Cadastrar, Editar, Remover com ConfirmDialog)
       │                                ├── Senha do Admin (3 campos: atual, nova, confirmar)
       │                                ├── Dados da Igreja (endereço + imagem de fundo)
       │                                ├── Versões da Bíblia (adicionar, baixar no sistema/JSON, excluir)
       │                                └── Acervos de Mídia (Músicas, Vídeos, Imagens, PDFs)
       │
       └──► Card Pregador (1º acesso automático por e-mail / Senha / Trocar senha)
                                    │
                                    ▼
                            PresenterWorkspace (Home de Projeção)
                                ├── ScheduleSidebar (Roteiros clicáveis com reprodução livre)
                                ├── MainTabs + Módulos (Bíblia, Músicas, Imagens, Apresentação, Vídeos)
                                ├── SettingsModal (Tema + Meu Perfil: foto própria e troca de senha)
                                └── QuickBackgroundsSidebar (Limpar tela + Prévia 16:9 ao vivo)
```

---

## 4. Estrutura de Pastas e Papel de Cada Módulo (`frontend/src/`)

### `types/`
- [`presenter.ts`](file:///home/ronilson/Documentos/presenter/frontend/src/types/presenter.ts): contratos TypeScript estritos de toda a aplicação (`AppScreen`, `ChurchProfile`, `PreacherProfile`, `PreacherAddress`, `BibleVersionOption`, `ImageItem`, `MusicTrackItem`, `VideoItem`, `PresentationItem`, `SchedulePlan`, `ScheduleItem`, `ProjectionFontSettings`, `ProjectionBackground`).

### `hooks/`
- [`useColorScheme.ts`](file:///home/ronilson/Documentos/presenter/frontend/src/hooks/useColorScheme.ts): gerencia a preferência `dark | light | system`, persiste em `localStorage` e escuta mudanças do sistema operacional (`matchMedia`).
- [`useTransientMessage.ts`](file:///home/ronilson/Documentos/presenter/frontend/src/hooks/useTransientMessage.ts): exibe mensagens temporárias de sucesso que somem automaticamente após 5 segundos (reiniciando o temporizador a cada novo aviso).

### `utils/`
- [`preacher.ts`](file:///home/ronilson/Documentos/presenter/frontend/src/utils/preacher.ts): geração de iniciais (`getPreacherInitials`), verificação de senha (`verifyStoredPassword`), conversão e validação completa de cadastro/edição (`preacherToFormDraft`, `normalizePreacherDraft`, `hasAllRequiredPreacherFields`).
- [`mediaFactories.ts`](file:///home/ronilson/Documentos/presenter/frontend/src/utils/mediaFactories.ts): fábrica centralizada para transformar arquivos `File` selecionados pelo usuário em itens tipados (`createTrackFromFile`, `createVideoFromFile`, `createImageFromFile`, `createPresentationFromFile`, `stripFileExtension`), evitando duplicação entre o Admin e as abas do operador.
- [`spatialNavigation.ts`](file:///home/ronilson/Documentos/presenter/frontend/src/utils/spatialNavigation.ts): algoritmo geométrico de navegação por setas (`← ↑ ↓ →`) nas grades visuais de imagens e apresentações.

### `components/ui/` (Blocos Reutilizáveis Base — DRY & KISS)
- [`Button.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/ui/Button.tsx): `Button` e `IconButton` padronizados com variantes (`default`, `primary`, `accent`, `success`, `live`, `ghost`, `danger`) e `aria-label` obrigatório em botões somente de ícone.
- [`Modal.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/ui/Modal.tsx): base acessível sobre `<dialog>` nativo com animação na top layer.
- [`ConfirmDialog.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/ui/ConfirmDialog.tsx): modal padronizado de confirmação destrutiva ("Não" / "Sim") com foco inicial automático no botão seguro **Não**.
- [`StatusBanner.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/ui/StatusBanner.tsx): banner padronizado de feedback positivo com `role="status"` e `aria-live="polite"`.
- [`TextField.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/ui/TextField.tsx): campo de entrada com `<label>` associado via `useId()`, sinalização de obrigatório (`*`) e classe visual unificada (`FORM_INPUT_CLASS`).
- [`PasswordField.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/ui/PasswordField.tsx): campo de senha acessível com botão alternar visualização (`aria-pressed`).
- [`ChangePasswordForm.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/ui/ChangePasswordForm.tsx): formulário de troca de senha com 3 campos (atual, nova, confirmar) e mensagem auto-ocultada em 5s.
- [`ProfileAvatar.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/ui/ProfileAvatar.tsx) e [`AvatarPhotoField.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/ui/AvatarPhotoField.tsx): renderização e upload da foto pessoal do pregador com fallback automático para iniciais.
- [`Panel.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/ui/Panel.tsx), [`SearchToolbar.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/ui/SearchToolbar.tsx), [`MediaCard.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/ui/MediaCard.tsx), [`SelectableList.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/ui/SelectableList.tsx) e [`MediaGalleryBrowser.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/ui/MediaGalleryBrowser.tsx).

### `components/admin/`
- [`PreacherFormFields.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/admin/PreacherFormFields.tsx) e [`PreacherAddressFieldset.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/admin/PreacherAddressFieldset.tsx): campos compartilhados entre criação e edição de pregadores (todos obrigatórios, exceto ponto de referência).
- [`ChurchProfileSection.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/admin/ChurchProfileSection.tsx): upload de imagem de fundo da tela de perfis e edição completa dos dados cadastrais da igreja.
- [`BibleVersionsSection.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/admin/BibleVersionsSection.tsx): inclusão manual/importação de Bíblias, download no sistema, exportação `.json`, controle de visibilidade e exclusão confirmada.

### Módulos do Operador (`components/bible/`, `music/`, `image/`, `presentation/`, `video/`, `schedule/`, `projection/`, `settings/`, `layout/`)
- [`BibleBrowser.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/bible/BibleBrowser.tsx), [`MusicBrowser.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/music/MusicBrowser.tsx) (+ `MusicMiniPlayer.tsx`), [`ImageBrowser.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/image/ImageBrowser.tsx), [`PresentationBrowser.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/presentation/PresentationBrowser.tsx), [`VideoBrowser.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/video/VideoBrowser.tsx).
- [`ScheduleSidebar.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/schedule/ScheduleSidebar.tsx), `PickScheduleModal.tsx`, `ScheduleFormModal.tsx`.
- [`QuickBackgroundsSidebar.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/projection/QuickBackgroundsSidebar.tsx) e `ProjectionPreviewCanvas.tsx`.
- [`MainTabs.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/layout/MainTabs.tsx), [`SettingsModal.tsx`](file:///home/ronilson/Documentos/presenter/frontend/src/components/settings/SettingsModal.tsx), `FontEditorModal.tsx` e `BackgroundPickerField.tsx`.

---

## 5. Como Validar Localmente

Dentro da pasta `frontend/`:

```bash
npm run lint   # Oxlint: valida hooks, TypeScript e boas práticas React
npm run build  # TypeScript (tsc -b) + bundle de produção Vite
```
