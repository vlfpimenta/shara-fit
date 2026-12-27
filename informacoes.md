# Shara-EF — Sistema de Gestão de Treinos

PWA para a professora **Sara** e seus alunos (inspirado no mFit).

## 1. Arquitetura

| Camada | Stack | Onde |
|---|---|---|
| Frontend | React 18 + Vite 6 + TypeScript (PWA) | Vercel (`vlfpimenta/shara-fit`) |
| Backend | Fastify + Node.js (Docker) | VPS `matrix.vlfp.com.br` |
| Banco | PostgreSQL 16 Alpine | Container `shara_postgres_banco` |
| Auth | JWT 30 dias + bcrypt | API REST HTTPS |

- **Domínio da API**: `https://matrix.vlfp.com.br` (SSL Let's Encrypt + Nginx Proxy Manager)
- **Troca de domínio**: Botão "⚙️ Configurar VPS" no painel OU variável `VITE_API_URL` na Vercel

### ⚠️ REGRA INVIOLÁVEL: OPERAÇÃO 100% NA VPS

> **NUNCA sobrepor ou modificar esta regra.**
>
> - **Fonte única**: PostgreSQL na VPS é a ÚNICA fonte de dados.
> - **localStorage proibido** para dados operacionais (alunos, treinos, fichas, anamneses, senhas, mocks).
> - **localStorage permitido** apenas para: `shara_ef_jwt_token_v1`, `shara_ef_sessao_v1`, `shara_ef_url_api_v1`, `shara_ef_tema_v1` (preferência visual de tema claro/escuro).
> - **Limpeza ativa** de chaves legadas na inicialização.

## 2. Estrutura de Arquivos

```text
shara-fit/
├── backend/
│   ├── db/init.sql                  # Esquema PostgreSQL
│   ├── src/servidor.js              # API REST Fastify (JWT + bcrypt)
│   ├── docker-compose.yml           # Orquestração Docker
│   ├── Dockerfile                   # Build Alpine
│   └── README_VPS.md                # Guia de deploy
├── public/
│   ├── apple-touch-icon.png         # Ícone PNG iOS (180×180)
│   ├── fonts/                       # Fontes locais WOFF2 (Inter + JetBrains Mono)
│   ├── icone-192.png                # Ícone PNG PWA (192×192)
│   ├── icone-512.png                # Ícone PNG PWA (512×512)
│   ├── icone.svg                    # Logo SVG Shara.ef
│   ├── logo-vlfp.png               # Logo VLFP Info (rodapé)
│   ├── manifest.webmanifest         # PWA manifest
│   ├── privacidade.html             # Política LGPD
│   └── sw.js                        # Service Worker network-only (sem cache offline)
├── src/
│   ├── componentes/
│   │   ├── cabecalho/Cabecalho.tsx  # Barra superior + menu dropdown + indicador de salvamento
│   │   ├── comum/BotaoSegurarExcluir.tsx # Botão segurar 3s com barra de progresso
│   │   ├── cronometro/CronometroDescanso.tsx # Cronômetro com Web Audio (mobile only)
│   │   ├── icones/index.tsx         # Ícones inline SVG
│   │   ├── modal_privacidade/ModalPrivacidade.tsx # LGPD modal
│   │   ├── modal_vps/ModalConfigVps.tsx # Config VPS / teste conexão
│   │   ├── notificacoes/ModalNotificacoesPush.tsx # Ativar/desativar/testar Web Push (vlfp-hub)
│   │   └── pwa/BotaoInstalarApp.tsx # Instalação PWA (iOS/Android)
│   ├── dados/
│   │   ├── iniciais.ts              # PROFESSORA_PADRAO + BIBLIOTECA_EXERCICIOS (20 exercícios)
│   │   └── templatesFicha.ts        # Templates de ficha em 1 toque (Full Body, AB, ABC, HIIT)
│   ├── servicos/
│   │   ├── armazenamento.ts         # Classe central: API REST, cache em memória, sync VPS
│   │   ├── financeiro.ts            # API Financeiro VPS, CSV seguro e Recibo PDF
│   │   ├── geradorPdfTreino.ts      # PDF A4 offline (sem deps externas)
│   │   └── notificacoesPush.ts      # Web Push + sincronização de lembretes via vlfp-hub
│   ├── telas/
│   │   ├── apresentacao/TelaApresentacao.tsx # Landing page / Hero
│   │   ├── login/
│   │   │   ├── ModalLogin.tsx       # Login aluno
│   │   │   └── ModalLoginProfessor.tsx # Login professora (5 toques no logo VLFP)
│   │   ├── novo_aluno/TelaNovoAluno.tsx # Wizard anamnese (4 etapas, 13 perguntas)
│   │   ├── painel_aluno/PainelAluno.tsx # Interface de treino (mFit style)
│   │   └── painel_professor/
│   │       ├── AbaFinanceiro.tsx    # Gestão financeira (mensalidades, despesas, CSV, recibo PDF)
│   │       ├── PainelProfessor.tsx   # Gestão de alunos (tabela desktop + cards mobile + WhatsApp)
│   │       ├── ConstrutorFicha.tsx   # Prescrição de treinos (divisões + biblioteca)
│   │       ├── ModalAnamnese.tsx     # Leitura da anamnese
│   │       ├── ModalEditarAluno.tsx  # Edição cadastral
│   │       └── ModalExcluirAluno.tsx # Confirmação de exclusão (segurar 3s)
│   ├── tipos/index.ts               # Interfaces TypeScript em PT-BR
│   ├── utils/whatsapp.ts            # Sanitização de telefone e link wa.me
│   ├── App.tsx                      # Raiz: auth, popstate, navegação, status offline/salvamento
│   ├── index.css                    # Design system escuro + fontes locais + otimização iOS
│   └── main.tsx                     # Entry point + registro SW network-only
├── LICENSE / LICENSES.txt / THIRD-PARTY-NOTICES.txt
├── changelog.md                     # Histórico de versões
├── informacoes.md                   # Esta documentação
├── vercel.json                      # Headers HTTP de segurança e CSP
└── README.md
```

## 3. Conformidade

- Licença MIT. Código 100% em PT-BR.
- LGPD: `/privacidade.html` + `ModalPrivacidade.tsx`.

## 4. Funcionalidades Implementadas

### Autenticação & Sessão
- JWT 30 dias, hash bcrypt, primeiro acesso dinâmico (`/api/auth/professor/status`)
- Login professora via 5 toques silenciosos no logo VLFP Info
- History API (`pushState`/`popstate`) para botão Voltar nativo

### Painel Professora
- Navegação por abas: **Alunos** e **Financeiro**
- CRUD completo de alunos (editar, desativar/bloquear, reativar, excluir com botão segurar 3s)
- **Módulo Financeiro (100% PostgreSQL na VPS):** lançamentos de receitas/mensalidades (vinculáveis a alunos) e despesas, filtro mensal (`< Mês / Ano >` e `Ver tudo`), filtro **Pendentes**, alternância de status, **Recibo em PDF** e exportação **CSV protegida contra CSV Injection**
- **Notificações Push (`vlfp-hub`):** ativação, desativação, teste e sincronização de lembretes de treino via bridge `/api/push/*` (requer `VLFP_HUB_URL` e `VLFP_HUB_SERVICE_TOKEN` no container da VPS)
- Indicador luminoso com badge explícito `🔒 Bloqueado` e destaque visual para alunos bloqueados
- Construtor de fichas com biblioteca, botão `+ Personalizado`, **4 modelos rápidos em 1 toque** e **rascunho automático em `sessionStorage`** (também ativo no wizard de anamnese, sem armazenar senhas)
- Frequência semanal por checkboxes com tema escuro nativo
- Ações via ícones 32×32 com tooltips + tabela desktop / cards mobile
- Menu dropdown: Sincronizar, Configurações de Conexão, Sair

### Painel Aluno
- Fichas com divisões A/B/C, séries check-off, anotação de cargas
- Cronômetro de descanso com presets e Web Audio (mobile only)
- PDF A4 profissional offline (`geradorPdfTreino.ts`)
- Botão "Atualizar" com animação de giro

### Sincronização VPS
- Ficha armazenada em **dupla persistência**: Base64 no `objetivo_principal` (contém progresso) + relacional via `POST /api/alunos/:id/ficha` (backup estrutural)
- **Prioridade de leitura**: Base64 > relacional (Base64 contém séries concluídas e cargas)
- Debounce de progresso (`agendarSincroniaProgresso`)
- Trava atômica de Promise contra requisições paralelas
- Verificação pós-fetch de sessão ativa (evita restauração involuntária ao clicar "Sair")

### PWA, Segurança & Interface
- Botão de instalação PWA com guia iOS/Android, ícones PNG reais (`180×180`, `192×192`, `512×512`) e Service Worker *network-only* (`public/sw.js`)
- Tipografia local 100% offline (`Inter` + `JetBrains Mono` em `public/fonts/*.woff2`)
- CSP estrito em `index.html` e headers HTTP de segurança em `vercel.json`
- Otimização iOS/mobile: `viewport-fit=cover`, Safe Areas, `100dvh`, `overscroll-behavior-y: none`, inputs `16px` sem auto-zoom e modais Bottom Sheet (`<= 480px`)
- Indicador de salvamento no cabeçalho (`Salvo` / `Salvando...` / `Erro ao salvar`) e overlay bloqueante automático quando offline (`navigator.onLine`)
- Exclusão protegida por `BotaoSegurarExcluir` (3s) e botão de WhatsApp em 1 toque no painel da professora
- Escala MiniBOM no mobile (14px base, 50px header, 36px botões)
- Homepage com escala ampla (16px, 46-48px hero)
- Cronômetro e badges de descanso ocultos no desktop
- Rodapé visível apenas na landing page (oculto em áreas logadas)

## 5. Deploy Contínuo

Qualquer alteração em `src/`, `public/`, etc. → `git push origin main` → deploy automático Vercel.
