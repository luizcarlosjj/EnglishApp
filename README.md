# WhatsApp English Simulator

Simulador de conversas em inglês no estilo WhatsApp. Uma IA interpreta um personagem; você pratica respondendo; ao final, uma segunda IA avalia seu inglês com feedback detalhado.

Uso pessoal: prática de conversação (nível A2/B1), com foco nos erros recorrentes do aluno e em entrevistas na área de tecnologia.

---

## Funcionalidades

- 10 cenários prontos (trabalho, viagem, dia-a-dia, social)
- Persona realista com personalidade e contexto definidos
- Sistema de engajamento — a conversa responde ao seu desempenho
- Botão de ajuda — digita em português, recebe 3 opções em inglês
- Avaliação completa com notas, correções e conversa ideal
- Histórico de sessões com gráfico de evolução
- Auth por email+senha (Supabase) + convites por link
- Aba Estudar com materiais e guias por cenário
- Modo voz (ditado + leitura em voz alta via Web Speech API)
- Perfil com preferências (idioma do feedback pt/en, som de notificação)

---

## Tech Stack

| Camada | Tecnologia |
|--------|-----------|
| Frontend | Next.js 15 (App Router) + TypeScript |
| Estilização | Tailwind CSS + shadcn/ui |
| Estado | Zustand |
| Backend | Next.js API Routes (serverless) |
| IA (chat/ajuda) | OpenAI `gpt-4o-mini` |
| IA (avaliação) | OpenAI `gpt-4o` (tier `evaluator`) |
| Auth + banco | Supabase (email+senha + tabelas `sessions` e `invites`) |
| Voz | Web Speech API (ditado + TTS no browser) |
| Deploy | Vercel |

---

## Pré-requisitos

- Node.js 18+
- Conta OpenAI com API key
- Projeto no Supabase

---

## Setup local

### 1. Clonar e instalar

```bash
git clone <repo-url>
cd EnglishApp
npm install
```

### 2. Variáveis de ambiente

```bash
cp .env.example .env
```

Preencha o `.env`:

```env
OPENAI_API_KEY=sk-...
NEXT_PUBLIC_SUPABASE_URL=https://<project-id>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

### 3. Banco de dados (Supabase SQL Editor)

Rode o conteúdo de [supabase/schema.sql](supabase/schema.sql) no **SQL Editor** do Supabase. Ele cria as tabelas `sessions` (histórico, RLS: cada usuário lê/insere só as suas), `invites` (convites, acessada só pelo servidor) `usage_daily` (limite diário de uso, com a função `increment_usage`) e `study_context` (digest do Notion), além de um índice em `sessions(user_id, created_at desc)`. O script é idempotente.

### 4. Criar usuário

No painel do Supabase: **Authentication → Users → Add user** — informe email e senha.

### 5. Rodar

```bash
npm run dev
```

Acesse: [http://localhost:3000](http://localhost:3000)

---

## Admin e convites

- Torne um usuário admin no SQL Editor:
  ```sql
  UPDATE auth.users SET raw_app_meta_data = raw_app_meta_data || '{"is_admin": true}' WHERE email = 'voce@exemplo.com';
  ```
  (faça logout/login para a aba aparecer)
- Admins veem a aba **Admin** em `/profile`: criam usuários diretamente e geram/revogam links de convite.
- O convidado abre `/invite/<token>` e cria a conta com email+senha. Cada link vale para um único cadastro (o convite é reivindicado de forma atômica) e pode ser revogado.

---

## Usar no celular (PWA)

O app é mobile-first e pode ser instalado como app (sem barra do navegador, ícone na tela inicial).

**Instalar**
- **Android (Chrome):** abra o site → **Perfil → Preferências → Instalar** (ou menu ⋮ → *Instalar app*).
- **iPhone (Safari):** botão **Compartilhar** (quadrado com seta ↑) → **Adicionar à Tela de Início** → **Adicionar**. As instruções também aparecem em *Perfil → Preferências*.

**Como funciona offline**
- Conversas, avaliação e voz precisam de internet (as chamadas `/api/*` **nunca** são cacheadas).
- A aba **Estudar** e os guias já abertos funcionam offline; outras telas mostram o aviso “Você está offline”.
- A cada deploy aparece **“Nova versão disponível → Atualizar”** (o service worker em `/sw.js` leva o id do commit).

**Checklist para testar no celular**
1. Chat: toque no campo de mensagem — o teclado abre, o campo e a última mensagem continuam visíveis, sem zoom.
2. Gire/role as telas em 360px: nada de rolagem horizontal.
3. Abra 💡, um cenário e uma sessão em Progresso: abrem de baixo, rolam por dentro e fecham com ✕, Esc ou arrastando para baixo.
4. Instale o app e abra pela tela inicial: header abaixo do notch, menu e campo do chat acima da barra inferior.
5. Modo avião: Estudar abre; outras telas mostram o aviso offline.
6. Ajustes de acessibilidade → *Reduzir movimento*: animações desligadas.

**Para desenvolvedores**
- Tokens de design em `app/globals.css` (variáveis `--c-*`) + `tailwind.config.ts` (`bg-surface`, `text-fg`, `text-muted`, `text-body`, `rounded-card`, `z-sheet`…). As classes `wa-*` são apelidos antigos dos mesmos tokens.
- Altura do app = `visualViewport` (`components/layout/ViewportHeight.tsx`), safe areas via `env(safe-area-inset-*)`.
- Modais: `components/ui/bottom-sheet.tsx` (Radix Dialog).
- PWA: `app/manifest.ts`, `app/sw.js/route.ts`, `app/offline`, `components/layout/PwaManager.tsx`, `lib/pwa.ts`, ícones em `public/icons` (fonte: `icon.svg`).
- O service worker só registra em produção (`npm run build && npm start`); no `npm run dev` ele fica desligado.

## Deploy (Vercel)

O projeto está configurado para Vercel com Next.js. O deploy é feito via painel ou CLI.

### Via painel (recomendado)

1. Acesse [vercel.com](https://vercel.com) → seu projeto
2. Vá em **Settings → Environment Variables**
3. Adicione as 4 variáveis abaixo para o ambiente **Production**:
   - `OPENAI_API_KEY`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Vá em **Deployments → três pontos no último deploy → Redeploy**

### Via CLI

```bash
npm install -g vercel
vercel login
vercel --prod
```

### Após o deploy

No Supabase → **Authentication → URL Configuration**, adicione a URL do Vercel como redirect URL.

---

## Estrutura do projeto

```
EnglishApp/
├── app/
│   ├── globals.css           # Estilos globais + animações
│   ├── layout.tsx            # Layout raiz (AuthProvider)
│   ├── page.tsx              # Redirect para /login ou /scenarios
│   ├── login/page.tsx        # Tela de login
│   ├── scenarios/page.tsx    # Lista de cenários
│   ├── chat/page.tsx         # Tela de chat
│   ├── evaluation/page.tsx   # Tela de avaliação
│   ├── progress/page.tsx     # Histórico e progresso
│   ├── study/page.tsx        # Aba Estudar (knowledge/ + guias de cenário)
│   ├── study/[slug]/page.tsx # Renderiza knowledge/*.md ou docs/scenarios/*.md
│   ├── profile/page.tsx      # Perfil, preferências e aba Admin
│   ├── invite/[token]/page.tsx # Cadastro via link de convite
│   └── api/
│       ├── chat/route.ts               # POST /api/chat — chama OpenAI (persona/helper/evaluator)
│       ├── sessions/route.ts           # GET/POST /api/sessions — histórico
│       ├── admin/create-user/route.ts  # POST — admin cria usuário
│       ├── admin/invites/route.ts      # GET/POST — listar/gerar convites
│       ├── admin/invites/[token]/route.ts # PATCH — revogar convite
│       ├── invite/[token]/route.ts     # GET — validar convite
│       └── invite/register/route.ts    # POST — registrar via convite
├── components/
│   ├── chat/                 # ChatHeader, MessageBubble, HelpModal, etc.
│   ├── layout/               # BottomNav
│   ├── profile/              # AdminInvites
│   ├── progress/             # SessionDetailModal
│   ├── scenarios/            # ScenarioCard, BriefModal
│   ├── study/                # MarkdownContent
│   └── ui/                   # shadcn/ui (Button, Input, etc.)
├── contexts/
│   └── auth-context.tsx      # AuthProvider + useAuth hook
├── hooks/
│   ├── useChat.ts            # Zustand store — estado do chat (persistido em sessionStorage)
│   ├── useVoice.ts           # Web Speech API — ditado + TTS
│   └── useFavorites.ts       # Cenários favoritos
├── lib/
│   ├── types.ts              # TypeScript interfaces
│   ├── scenarios.ts          # Array SCENARIOS com os 10 cenários
│   ├── prompts.ts            # prompts de persona/ajuda/avaliação (só servidor)
│   ├── server/               # ai.ts (OpenAI + JSON schemas), usage.ts (limite diário)
│   ├── api.ts                # callAPI, saveSession, fetchSessions
│   ├── preferences.ts        # Preferências do perfil (idioma do feedback, som)
│   ├── utils.ts              # cn, typingDelay, formatDate, etc.
│   └── supabase/
│       ├── client.ts         # Supabase client (browser)
│       └── server.ts         # Supabase server + requireAuth() / requireAdmin()
├── supabase/
│   └── schema.sql            # Schema completo (sessions + invites + usage_daily + RLS)
├── knowledge/                # Materiais de estudo (base para novos cenários)
├── docs/scenarios/           # Documentação de cada cenário (exibida na aba Estudar)
├── tailwind.config.ts        # Tema WhatsApp (cores wa-*)
└── components.json           # Configuração shadcn/ui
```

---

## Cenários disponíveis

| Código | Categoria | Nível | Título |
|--------|-----------|-------|--------|
| WORK_01 | Trabalho | Iniciante | Recruiter Outreach |
| WORK_02 | Trabalho | Intermediário | Culture Fit Interview |
| WORK_03 | Trabalho | Desafiador | Technical Interview Debrief |
| TRVL_01 | Viagem | Iniciante | Hotel Check-in Problem |
| TRVL_02 | Viagem | Intermediário | Airbnb Host Local Tips |
| TRVL_03 | Viagem | Desafiador | Flight Delay — Airline Support |
| DAY_01 | Dia-a-dia | Iniciante | New Coworker Introduction |
| DAY_02 | Dia-a-dia | Intermediário | Weekend Plans with a Friend |
| DAY_03 | Dia-a-dia | Desafiador | Sports Debate with a Friend |
| SOC_01 | Social | Intermediário | Catching Up with a Friend Abroad |

Para adicionar cenários: inclua um objeto no array `SCENARIOS` em [lib/scenarios.ts](lib/scenarios.ts) e salve a documentação em `docs/scenarios/<CODIGO>.md`.

---

## Notion

O app lê seus databases Vocabulary, Mistakes e Lessons do Notion (via `NOTION_TOKEN`), gera um resumo compacto e guarda em `study_context`. A persona usa suas palavras em estudo e o avaliador checa seus erros conhecidos. Sincronize pelo botão em **Perfil → Admin** ou deixe o cron diário fazer isso. Com `NOTION_WRITEBACK=1`, os erros encontrados voltam para o database Mistakes.

## Arquitetura de segurança

- `OPENAI_API_KEY` e `SUPABASE_SERVICE_ROLE_KEY` ficam **apenas no servidor** — nunca no browser
- `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` são prefixadas com `NEXT_PUBLIC_` (seguro — são chaves públicas por design do Supabase)
- Todo request autenticado valida o JWT via `supabase.auth.getUser(token)` usando a service role key
- RLS no Supabase garante que cada usuário acessa apenas suas próprias sessões
- Campos aceitos no POST `/api/sessions` são validados por whitelist e têm tamanho limitado
- Os prompts são montados **no servidor**: o cliente manda só `scenarioCode` + mensagens (papéis `user`/`assistant`), então ninguém consegue usar a chave da OpenAI como proxy
- Limite diário de requisições de IA por usuário no Supabase (`usage_daily`, `DAILY_REQUEST_LIMIT`)
