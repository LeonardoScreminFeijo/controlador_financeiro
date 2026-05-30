# Plano de Implementação — Controlador Financeiro

## Stack (100% gratuita)

| Camada | Tecnologia | Free Tier |
|---|---|---|
| Frontend | Next.js 14 (App Router) + TypeScript + Tailwind CSS + shadcn/ui | — |
| Hosting | Vercel (Hobby) | 150k req/mês, funções 10s |
| Banco de dados | Supabase PostgreSQL | 500 MB |
| Storage (PDFs) | Supabase Storage | 1 GB |
| Auth | Supabase Auth (email/senha) | 50k MAUs |
| WhatsApp | Evolution API via webhook | Open-source |
| Hosting do bot | Render.com (free web service, Docker) | 750h/mês |
| Categorização IA | Google Gemini API (free tier) | 1M tokens/dia |
| Gráficos | Recharts | — |

---

## Arquitetura

```
[Leo / Noiva]
     │ mensagem em linguagem natural
     ▼
[WhatsApp]
     │
     ▼
[Evolution API] ── Render.com (Docker)
     │ webhook POST
     ▼
[Next.js /api/whatsapp] ── Vercel
     │ envia mensagem ao Gemini
     │ Gemini extrai transações + categoriza
     ▼
[Supabase PostgreSQL]
     │
     ▼
[Dashboard Next.js]
```

**Fluxo PDF:**
```
[Upload PDF] → [/api/import-pdf] → [pdf-parse] → [Gemini categoriza] → [Supabase]
```

---

## Banco de Dados

```sql
categories (
  id uuid PK,
  name text,
  color text,
  icon text
)

transactions (
  id uuid PK,
  user_id uuid FK → auth.users,
  amount decimal(10,2),
  description text,
  category_id uuid FK → categories,
  date date,
  source text,   -- "whatsapp" | "pdf_upload" | "manual"
  bank text,
  hash text,     -- evita duplicatas em imports PDF
  created_at timestamptz
)

pdf_imports (
  id uuid PK,
  user_id uuid FK,
  filename text,
  bank text,
  period text,   -- "2026-05"
  transactions_count int,
  file_url text,
  imported_at timestamptz
)
```

---

## Páginas

| Rota | Descrição |
|---|---|
| `/login` | Email + senha, sem signup público |
| `/dashboard` | Visão geral do mês, gráficos de pizza e linha |
| `/transacoes` | Lista paginada, filtros, edição de categoria |
| `/importar` | Upload de PDF, preview antes de confirmar |
| `/categorias` | Criar/editar categorias com cor e ícone |
| `/relatorios` | Comparativo mensal, Leo vs Noiva, export CSV |

---

## WhatsApp — Mensagem Livre

Qualquer formato em português, uma ou várias transações por mensagem:

```
"gastamos 35,90 no mercado"
"hoje a gente teve um gasto de 72,90 na livrarias curitiba e 23,90 no Muffato"
"paguei 150 de conta de luz"
```

O Gemini faz o parsing completo (sem regex) e retorna array JSON:
```json
[
  { "description": "Livrarias Curitiba", "amount": 72.90, "category": "Educação" },
  { "description": "Muffato", "amount": 23.90, "category": "Alimentação" }
]
```

**Resposta no WhatsApp:**
```
✅ 2 gastos registrados:
• 📚 Livrarias Curitiba — R$ 72,90 → Educação
• 🛒 Muffato — R$ 23,90 → Alimentação
```

---

## Categorias Padrão (seed)

| Ícone | Categoria | Cor |
|---|---|---|
| 🛒 | Alimentação | #4CAF50 |
| 🚗 | Transporte | #2196F3 |
| 🏠 | Moradia | #9C27B0 |
| 💊 | Saúde | #F44336 |
| 🎮 | Lazer | #FF9800 |
| 👕 | Vestuário | #E91E63 |
| 📚 | Educação | #00BCD4 |
| 💳 | Outros | #9E9E9E |

---

## Skills de Desenvolvimento

Usar as skills abaixo sempre que o contexto se aplicar — elas garantem padrões consistentes e evitam código genérico ou visual de IA.

| Skill | Quando usar |
|---|---|
| `/backend-engineer` | API routes, repositórios, casos de uso, parsers, middlewares, integração Gemini/Supabase |
| `/web-designer` | Páginas, componentes, layout, gráficos, formulários, estados visuais |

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

## Fases de Implementação

### ✅ Fase 1 — Base
> Skills: `/backend-engineer` para middleware e configuração Supabase
- [ ] `npx create-next-app@latest controlador_financeiro --typescript --tailwind --app`
- [ ] Instalar: `@supabase/supabase-js`, `shadcn/ui`, `recharts`, `pdf-parse`, `@google/generative-ai`
- [ ] Criar projeto Supabase + executar migrations SQL
- [ ] Criar 2 usuários manualmente no painel Supabase Auth
- [ ] Middleware Next.js para proteger rotas sem sessão

### ✅ Fase 2 — Dashboard e Transações
> Skills: `/web-designer` para layout e componentes visuais · `/backend-engineer` para CRUD e paginação
- [ ] Layout base com sidebar/navbar
- [ ] Página `/transacoes` com CRUD e paginação
- [ ] Página `/dashboard` com gráficos Recharts
- [ ] Página `/categorias` com seed das categorias padrão

### ✅ Fase 3 — Importação PDF
> Skills: `/backend-engineer` para parsers e API route · `/web-designer` para UI de preview
- [ ] API route `/api/import-pdf`
- [ ] Parsers por banco: Nubank, Itaú, Bradesco, Inter (regex por formato de extrato)
- [ ] Gemini categoriza transações extraídas do PDF
- [ ] UI de preview e confirmação antes de salvar

### ✅ Fase 4 — WhatsApp
> Skills: `/backend-engineer` para webhook, tratamento de erros e integração Gemini
- [ ] Deploy Evolution API no Render.com (Docker: `atendai/evolution-api:latest`)
- [ ] Configurar webhook → `https://[app].vercel.app/api/whatsapp`
- [ ] API route `/api/whatsapp`: recebe mensagem → Gemini extrai transações → salva → responde
- [ ] Conectar número WhatsApp via QR Code no painel Evolution API

### ✅ Fase 5 — Polimento
> Skills: `/web-designer` para responsividade e refinamento visual · `/backend-engineer` para export CSV
- [ ] Página `/relatorios` com comparativo e export CSV
- [ ] Design responsivo mobile
- [ ] Deploy final no Vercel

---

## Variáveis de Ambiente (.env.local)

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=
EVOLUTION_API_URL=
EVOLUTION_API_KEY=
EVOLUTION_INSTANCE=
WHATSAPP_WEBHOOK_SECRET=
```

---

## Setup Evolution API (Render.com)

1. Criar conta em render.com
2. New Web Service → Docker → imagem: `atendai/evolution-api:latest`
3. Env vars: `AUTHENTICATION_API_KEY`, `DATABASE_PROVIDER=sqlite`, `CORS_ORIGIN=[URL Vercel]`
4. Após deploy: painel Evolution API → criar instância → QR Code
5. Configurar webhook para a URL do Vercel

> Cold start no Render free tier: ~30s de delay após inatividade. Aceitável para uso pessoal.

---

## Verificação Final

- [ ] Acessar `/dashboard` sem login → redireciona para `/login`
- [ ] Adicionar transação manual → aparece no dashboard
- [ ] Upload extrato Nubank → transações extraídas e categorizadas
- [ ] WhatsApp: "gastei 50 no mercado" → confirmação + transação salva
- [ ] Gráficos atualizam ao trocar o filtro de mês
- [ ] Layout funciona no celular
