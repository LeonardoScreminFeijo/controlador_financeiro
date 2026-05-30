# Controlador Financeiro — CLAUDE.md

Aplicativo web de controle financeiro pessoal para uso exclusivo de Leo e sua noiva.

## Objetivo

Controle financeiro conjunto a dois, com:
- Registro de gastos via WhatsApp (enviar mensagem → app categoriza)
- Upload e parsing de extratos PDF (bancários e cartão de crédito)
- Dashboard com gráficos de análise financeira
- Categorização inteligente de despesas
- Login seguro (apenas 2 usuários fixos)
- **Custo operacional zero**

---

## Stack

| Camada | Tecnologia |
|---|---|
| Framework | Next.js 14 (App Router) + TypeScript |
| Estilização | Tailwind CSS + shadcn/ui |
| Banco de dados | Supabase (PostgreSQL) |
| Auth | Supabase Auth (email/senha) |
| Storage | Supabase Storage (PDFs) |
| Hosting | Vercel (Hobby, gratuito) |
| WhatsApp | Evolution API (Docker no Render.com, gratuito) |
| Categorização IA | Google Gemini API (free tier: 1M tokens/dia) |
| PDF parsing | `pdf-parse` (Node.js) |
| Gráficos | Recharts |

---

## Arquitetura

```
[WhatsApp do Leo / da Noiva]
         │ mensagem "Mercado 85,90"
         ▼
[Evolution API] ── Render.com (Docker, free tier)
         │ POST webhook
         ▼
[/api/whatsapp] ── Next.js API Route (Vercel)
         │ regex extrai valor + descrição
         │ Gemini categoriza
         ▼
[Supabase PostgreSQL]
         │
         ▼
[Dashboard Next.js] ── gráficos, filtros, relatórios
```

**PDF flow:**
```
[Upload PDF na UI] → [/api/import-pdf] → [pdf-parse] → [extrai transações] → [Gemini categoriza] → [Supabase]
```

---

## Estrutura de Pastas

```
controlador_financeiro/
├── app/
│   ├── (auth)/
│   │   └── login/
│   │       └── page.tsx
│   ├── (protected)/
│   │   ├── layout.tsx          # middleware de auth + sidebar
│   │   ├── dashboard/
│   │   │   └── page.tsx
│   │   ├── transacoes/
│   │   │   └── page.tsx
│   │   ├── importar/
│   │   │   └── page.tsx
│   │   ├── categorias/
│   │   │   └── page.tsx
│   │   └── relatorios/
│   │       └── page.tsx
│   └── api/
│       ├── whatsapp/
│       │   └── route.ts        # webhook Evolution API
│       ├── import-pdf/
│       │   └── route.ts        # parsing de PDFs
│       └── transactions/
│           └── route.ts        # CRUD transações
├── components/
│   ├── charts/                 # componentes Recharts
│   ├── transactions/           # tabela, form, filtros
│   └── ui/                    # shadcn/ui components
├── lib/
│   ├── supabase/
│   │   ├── client.ts           # client-side Supabase
│   │   └── server.ts           # server-side Supabase
│   ├── parsers/
│   │   ├── nubank.ts           # regex para extrato Nubank
│   │   ├── itau.ts
│   │   ├── bradesco.ts
│   │   └── inter.ts
│   ├── categorize.ts           # lógica de categorização (keywords + Gemini)
│   └── whatsapp.ts             # parse de mensagens WhatsApp
├── middleware.ts               # protege rotas sem sessão
├── supabase/
│   └── migrations/
│       └── 001_initial.sql     # schema completo
└── .env.local                  # variáveis de ambiente (nunca commitar)
```

---

## Schema do Banco de Dados

```sql
-- categorias
create table categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  color text not null default '#9E9E9E',
  icon text not null default '💳',
  keywords text[] not null default '{}'
);

-- transações
create table transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  amount decimal(10,2) not null,
  description text not null,
  category_id uuid references categories,
  date date not null,
  source text not null check (source in ('whatsapp', 'pdf_upload', 'manual')),
  bank text,
  hash text unique,             -- evita duplicatas em imports PDF
  created_at timestamptz default now()
);

-- importações de PDF
create table pdf_imports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  filename text not null,
  bank text not null,
  period text,                  -- ex: "2026-05"
  transactions_count int default 0,
  file_url text,
  imported_at timestamptz default now()
);

-- RLS: usuários só veem suas próprias transações
alter table transactions enable row level security;
create policy "own transactions" on transactions
  using (auth.uid() = user_id);
```

---

## Variáveis de Ambiente (.env.local)

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Google Gemini (categorização IA)
GEMINI_API_KEY=

# Evolution API (WhatsApp)
EVOLUTION_API_URL=         # URL do serviço no Render.com
EVOLUTION_API_KEY=         # chave de autenticação
EVOLUTION_INSTANCE=        # nome da instância criada

# Segurança do webhook
WHATSAPP_WEBHOOK_SECRET=   # token para validar chamadas do Evolution
```

---

## Categorias Padrão (seed)

| Ícone | Categoria | Keywords |
|---|---|---|
| 🛒 | Alimentação | mercado, supermercado, ifood, rappi, padaria, açougue, feira |
| 🚗 | Transporte | uber, 99, combustível, gasolina, estacionamento, metrô, ônibus |
| 🏠 | Moradia | aluguel, condomínio, água, luz, internet, gás, iptu |
| 💊 | Saúde | farmácia, médico, consulta, exame, hospital, dentista |
| 🎮 | Lazer | cinema, netflix, spotify, disney, viagem, restaurante, bar |
| 👕 | Vestuário | roupa, calçado, shopping, zara, renner |
| 📚 | Educação | curso, livro, faculdade, alura, udemy |
| 💳 | Outros | — (fallback) |

---

## Formato de Mensagem WhatsApp

Mensagens em **linguagem natural livre**, sem formato obrigatório. Exemplos:

```
"gastamos 35,90 no mercado"
"hoje a gente teve um gasto de 72,90 na livrarias curitiba e 23,90 no Muffato"
"paguei 150 de conta de luz"
"uber pra academia 18,50"
"comprei remédio 43 reais"
```

Uma única mensagem pode conter **múltiplas transações**.

---

## Lógica de Parsing e Categorização (Gemini)

O Gemini faz **tudo em uma chamada**: extrai as transações da linguagem natural e já categoriza cada uma.

**Prompt enviado ao Gemini:**
```
Você é um assistente de controle financeiro brasileiro.
Extraia todas as transações financeiras da mensagem abaixo e retorne um JSON válido.

Categorias disponíveis: Alimentação, Transporte, Moradia, Saúde, Lazer, Vestuário, Educação, Outros

Regras:
- Extraia todas as transações mencionadas (pode haver mais de uma)
- Identifique o estabelecimento/descrição pelo contexto (ex: "Muffato" = supermercado = Alimentação, "Livrarias Curitiba" = Educação)
- Valores no formato brasileiro (vírgula como decimal)
- Se não conseguir identificar um valor claramente, ignore aquela transação

Mensagem: "{mensagem do usuário}"

Retorne SOMENTE o JSON, sem explicações:
[
  {
    "description": "nome do estabelecimento ou descrição",
    "amount": 0.00,
    "category": "nome da categoria"
  }
]
```

**Resposta no WhatsApp** para múltiplas transações:
```
✅ 2 gastos registrados:
• 🛒 Livrarias Curitiba — R$ 72,90 → 📚 Educação
• 🛒 Muffato — R$ 23,90 → 🛒 Alimentação
```

**Resposta para transação única:**
```
✅ *Mercado* R$ 35,90 → 🛒 Alimentação
```

**Se o Gemini não encontrar transação válida:**
```
❓ Não consegui identificar um gasto na sua mensagem. Tente: "gastei 50 reais no mercado"
```

---

## Configuração Evolution API (Render.com)

1. Criar conta em render.com
2. New Web Service → Docker → imagem: `atendai/evolution-api:latest`
3. Variáveis de ambiente no Render:
   - `AUTHENTICATION_API_KEY` = chave gerada
   - `DATABASE_PROVIDER` = sqlite
   - `CORS_ORIGIN` = URL do Vercel
4. Após deploy → acessar painel Evolution API → criar instância → escanear QR Code
5. Configurar webhook: `https://[seu-app].vercel.app/api/whatsapp`

> **Cold start**: Render free tier pode ter delay de ~30s após inatividade. Normal para uso pessoal.

---

## Configuração Supabase Auth (2 usuários fixos)

Não haverá página de cadastro pública. Os 2 usuários são criados manualmente:
1. Acessar painel Supabase → Authentication → Users
2. "Invite user" com os emails de Leo e da noiva
3. Desabilitar confirmação de email (ou configurar provider de email)
4. **Não** expor nenhuma rota de signup na UI

---

## Páginas

| Rota | Descrição |
|---|---|
| `/login` | Autenticação |
| `/dashboard` | Visão geral, gráficos do mês |
| `/transacoes` | Lista completa com filtros |
| `/importar` | Upload de PDFs |
| `/categorias` | Gestão de categorias |
| `/relatorios` | Análise histórica, export CSV |

---

## Skills de Desenvolvimento

Este projeto usa duas skills especializadas que **devem ser ativadas** sempre que o contexto se aplicar. Elas garantem padrões de qualidade consistentes e evitam código genérico.

### `/backend-engineer` — obrigatório para código de servidor

Ativar sempre que for implementar ou revisar:

| Contexto | Exemplos |
|---|---|
| API Routes (`/api/*`) | webhook WhatsApp, import-pdf, CRUD de transações |
| Repositórios e acesso ao banco | queries Supabase, paginação, filtros |
| Casos de uso / lógica de negócio | categorização, deduplicação por hash, parsing |
| Middlewares e autenticação | verificação de sessão, validação de webhook secret |
| Parsers de PDF | extração de transações por banco |
| Integração com Gemini | prompt, retry, tratamento de resposta malformada |

**Padrões que a skill impõe:** Clean Architecture (domain → application → infrastructure), validação Zod em toda entrada externa, erros nomeados com contexto, logs estruturados, paginação obrigatória em listagens, checklist OWASP Top 10.

---

### `/web-designer` — obrigatório para código de interface

Ativar sempre que for implementar ou revisar:

| Contexto | Exemplos |
|---|---|
| Páginas (`app/(protected)/*`) | dashboard, transações, importar, categorias, relatórios |
| Layout e navegação | sidebar, navbar, layout responsivo |
| Componentes visuais | cards, tabelas, formulários, modais, empty states |
| Gráficos (Recharts) | configuração visual, cores, tipografia dos eixos |
| Página de login | formulário de autenticação |

**Padrões que a skill impõe:** layout assimétrico, paleta máxima de 3 cores, tipografia com contraste de peso, sem gradientes genéricos, sem emojis decorativos, sem sombras empilhadas, espaçamento em escala de 8pt.

---

## Convenções de Código

- TypeScript estrito em todo o projeto
- Server Components por padrão; `"use client"` apenas onde necessário
- Chamadas ao Supabase em Server Components/Actions, nunca expor `service_role_key` no client
- Valores monetários sempre em centavos internamente (integer), converter apenas na exibição
- Datas em UTC no banco, converter para horário de Brasília na exibição
- Validação de entrada com `zod` em todas as API routes

---

## Convenção de Branches

- Branch principal de desenvolvimento: `dev`
- `master` é exclusivo para releases aprovados (merge de `dev` → `master`)
- **Nunca commitar direto em `dev` ou `master`** — sempre criar sub-branch a partir de `dev`

| Prefixo | Uso | Exemplo |
|---|---|---|
| `feat/` | Nova funcionalidade | `feat/pdf-import` |
| `bugfix/` | Correção de bug | `bugfix/date-range-april` |
| `refactor/` | Refatoração sem nova feature | `refactor/transaction-repository` |
| `chore/` | Tarefas de manutenção (deps, config) | `chore/update-dependencies` |

**Fluxo:**
1. `git checkout dev && git pull`
2. `git checkout -b feat/nome-da-feature`
3. Desenvolver e commitar na sub-branch
4. Abrir PR: sub-branch → `dev`

---

## Ordem de Implementação

1. **Fase 1** — Base: Next.js + Supabase + Auth + middleware
2. **Fase 2** — Dashboard e Transações: CRUD + gráficos
3. **Fase 3** — Import PDF: parsers por banco + preview
4. **Fase 4** — WhatsApp: Evolution API + webhook + resposta
5. **Fase 5** — Polimento: relatórios, mobile, deploy final

---

## Verificação

- Auth: acessar `/dashboard` sem login → redireciona para `/login`
- Transação manual: adicionar → aparece no dashboard imediatamente
- PDF: upload extrato Nubank → transações extraídas e categorizadas
- WhatsApp: enviar "Mercado 120,00" → confirmação no WhatsApp + transação salva
- Gráficos: trocar mês → gráficos atualizam corretamente
- Mobile: layout responsivo funciona no celular
