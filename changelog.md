# Changelog — Shara-EF

Todas as alterações notáveis do projeto são documentadas neste arquivo.

## [1.4.0] - 2026-12-26

### Alterado
- **Redesenho completo da interface seguindo os parâmetros exatos do PsicoFlow:**
  - Paleta **Zinc Dark** (`#09090b`, `#121215`, `#18181b`, `#27272a`) e **Slate Light** (`#f8fafc`, `#ffffff`, `#f1f5f9`, `#e2e8f0`) com destaque **Indigo → Violeta** (`#4f46e5` → `#7c3aed`), removendo halos neon e gradientes azuis antigos.
  - **Tema Claro e Escuro dinâmico** via `data-theme` com alternância no menu da professora, sincronização automática do `<meta name="theme-color">` (`#0c0c0e` / `#ffffff`) e persistência apenas da preferência visual (`shara_ef_tema_v1`).
  - **Relógio isolado no cabeçalho** (`RelogioCabecalho.tsx`) em `JetBrains Mono` (sem causar re-renderização global).
  - Cartões planos com bordas precisas (`10px`), botões limpos (`8px`), inputs com foco `--borda-foco` e uso consistente de variáveis CSS em `Cabecalho.tsx`, `PainelProfessor.tsx` e `AbaFinanceiro.tsx`.

## [1.3.0] - 2026-12-26

### Corrigido
- **Query `GET /api/alunos` (`backend/src/servidor.js`):** corrigido fallback de `COALESCE(json_agg(...), '[]'::jsonb)` para `'[]'::json`, eliminando erro `42846` no PostgreSQL 16.

### Adicionado
- **Notificações Push via serviço compartilhado `vlfp-hub` (`app_id: shara-fit`):**
  - Service Worker (`public/sw.js`) atualizado com handlers `push` e `notificationclick` mantendo operação *network-only*.
  - Cliente frontend (`src/servicos/notificacoesPush.ts`) + `ModalNotificacoesPush.tsx` acessível no menu da professora e no botão `🔔` do aluno (Ativar, Desativar, Enviar Teste e sincronização de lembretes nos dias/horário da anamnese).
  - Bridge autenticada por JWT no backend (`backend/src/servidor.js`: `/api/push/*`) encaminhando para `VLFP_HUB_URL` + `VLFP_HUB_SERVICE_TOKEN`.
- **Módulo Financeiro / Mensalidades (100% PostgreSQL na VPS):**
  - Tabela `transacoes_financeiras` adicionada ao `backend/db/init.sql` e auto-criada no boot do `servidor.js` (`CREATE TABLE IF NOT EXISTS`) com rotas autenticadas restritas à professora (`GET/POST/PATCH/DELETE /api/financeiro`).
  - Nova aba **Financeiro** no `PainelProfessor.tsx` (`AbaFinanceiro.tsx` + `src/servicos/financeiro.ts`): navegador mensal (`< Mês / Ano >` e `Ver tudo`), filtros (`Todos`, `Receitas`, `Despesas`, `Pendentes`), cards de Receitas Recebidas + *A receber*, Despesas e Saldo Líquido, vínculo opcional com aluno, suporte a vírgula brasileira (`180,00`), **Recibo em PDF** offline com escape HTML, exclusão com `BotaoSegurarExcluir` (3s) e exportação **CSV protegida contra CSV Injection**.

## [1.2.0] - 2026-12-26

### Adicionado
- **Templates de ficha em 1 toque** (`src/dados/templatesFicha.ts` + `ConstrutorFicha.tsx`): 4 modelos prontos (**Full Body / Adaptação**, **AB Inferior + Superior**, **ABC Foco Glúteos** e **Metabólico / HIIT**) com distribuição automática nos dias disponíveis do aluno.
- **Rascunho automático em `sessionStorage`:**
  - `TelaNovoAluno.tsx`: salva automaticamente respostas das 13 perguntas, e-mail e etapa atual (nunca salva senhas), com aviso e botão *Recomeçar do zero*.
  - `ConstrutorFicha.tsx`: salva rascunho por aluno (`shara_rascunho_ficha_<id>`) com botão *Descartar rascunho* e limpeza automática ao salvar.

### Alterado
- **PDF de Treino (`geradorPdfTreino.ts`):** dados da professora (Nome e CREF) lidos dinamicamente de `ServicoArmazenamento.obterDadosProfessora()`, tipografia atualizada (`Inter` / `JetBrains Mono`) e escape HTML (`escaparHtml`) aplicado em todos os campos interpolados para proteção contra XSS.
- **UI mais amigável:** rótulo `"Configurar VPS / Domínio"` simplificado para `"Configurações de Conexão"` no menu da professora (`Cabecalho.tsx`).

## [1.1.0] - 2026-12-26

### Adicionado
- **Tipografia local 100% offline:** fontes `Inter` (pesos 300–800) e `JetBrains Mono` (pesos 400–700) embutidas em `public/fonts/*.woff2` via `@font-face` (`--font-ui` e `--font-mono`).
- **PWA completo para iOS e Android:** ícones PNG reais (`apple-touch-icon.png` 180×180, `icone-192.png` 192×192, `icone-512.png` 512×512) gerados a partir de `public/icone.svg`, manifesto atualizado e Service Worker *network-only* (`public/sw.js`) registrado em produção (sem cache offline de dados, respeitando a operação 100% VPS).
- **Segurança Web:** `<meta http-equiv="Content-Security-Policy">` estrito em `index.html` e cabeçalhos HTTP de segurança em `vercel.json` (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy` com `frame-ancestors 'none'`).
- **Tela bloqueante offline automática** (`navigator.onLine`) em `src/App.tsx`, evitando perda de alterações quando o dispositivo perde conexão com a VPS.
- **Indicador de salvamento no cabeçalho** (`Salvo` / `Salvando...` / `Erro ao salvar`) integrado aos eventos de persistência do `ServicoArmazenamento`.
- **Botão "Segurar 3s para Excluir"** (`src/componentes/comum/BotaoSegurarExcluir.tsx`) com barra de progresso e contagem regressiva aplicado no `ModalExcluirAluno.tsx`.
- **WhatsApp em 1 toque** (`src/utils/whatsapp.ts` + `IconeWhatsApp`) nos cards e tabela do `PainelProfessor.tsx` com mensagem pronta e sanitização do número.
- **Otimização Mobile / iOS Safari:** `viewport-fit=cover`, Safe Areas (`env(safe-area-inset-*)`), `100dvh`, bloqueio de *pull-to-refresh* (`overscroll-behavior-y: none`), inputs `16px` no mobile (evita auto-zoom no Safari), `type="tel"` no campo de contato do `ModalEditarAluno.tsx` e modais em formato **Bottom Sheet** (`<= 480px`).
- **Code splitting:** chunk `vendor` (`react`, `react-dom`) configurado em `vite.config.ts`.

## [1.0.0] - 2026-03-01

### Adicionado
- Versão inicial em produção do Shara-EF: autenticação JWT + bcrypt na VPS (`matrix.vlfp.com.br`), PostgreSQL 16, wizard de anamnese (4 etapas), painel da professora, construtor de fichas, painel do aluno com cronômetro de descanso, modo simulação e exportação PDF A4 offline.
