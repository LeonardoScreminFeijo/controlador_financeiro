-- ============================================================
-- 001_initial.sql — Schema inicial do Controlador Financeiro
-- ============================================================

-- categorias
create table if not exists categories (
  id         uuid        primary key default gen_random_uuid(),
  name       text        not null,
  color      text        not null default '#9E9E9E',
  icon       text        not null default '💳',
  keywords   text[]      not null default '{}'
);

-- transações
create table if not exists transactions (
  id          uuid           primary key default gen_random_uuid(),
  user_id     uuid           not null references auth.users on delete cascade,
  amount      integer        not null check (amount > 0),  -- centavos
  description text           not null,
  category_id uuid           references categories on delete set null,
  date        date           not null,
  source      text           not null check (source in ('whatsapp', 'pdf_upload', 'manual')),
  bank        text,
  hash        text           unique,
  created_at  timestamptz    not null default now()
);

-- importações de PDF
create table if not exists pdf_imports (
  id                 uuid        primary key default gen_random_uuid(),
  user_id            uuid        not null references auth.users on delete cascade,
  filename           text        not null,
  bank               text        not null,
  period             text,
  transactions_count integer     not null default 0,
  file_url           text,
  imported_at        timestamptz not null default now()
);

-- índices para performance
create index if not exists transactions_user_id_date_idx on transactions (user_id, date desc);
create index if not exists transactions_category_id_idx  on transactions (category_id);
create index if not exists pdf_imports_user_id_idx       on pdf_imports (user_id);

-- RLS
alter table transactions enable row level security;
alter table pdf_imports  enable row level security;

create policy "transactions: own rows only"
  on transactions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "pdf_imports: own rows only"
  on pdf_imports for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- categories é leitura pública (sem RLS) — seed compartilhado
-- ============================================================
-- Seed: categorias padrão
-- ============================================================
insert into categories (name, color, icon, keywords) values
  ('Alimentação', '#4CAF50', '🛒', array['mercado','supermercado','ifood','rappi','padaria','açougue','feira','hortifruti','restaurante','lanche','pizza']),
  ('Transporte',  '#2196F3', '🚗', array['uber','99','cabify','combustível','gasolina','estacionamento','metrô','ônibus','passagem','táxi','pedágio']),
  ('Moradia',     '#9C27B0', '🏠', array['aluguel','condomínio','água','luz','internet','gás','iptu','energia','conta','boleto']),
  ('Saúde',       '#F44336', '💊', array['farmácia','remédio','médico','consulta','exame','hospital','dentista','plano','saúde','clínica']),
  ('Lazer',       '#FF9800', '🎮', array['cinema','netflix','spotify','disney','viagem','bar','show','teatro','game','academia','streaming']),
  ('Vestuário',   '#E91E63', '👕', array['roupa','calçado','shopping','zara','renner','hering','nike','adidas','tênis','bolsa']),
  ('Educação',    '#00BCD4', '📚', array['curso','livro','faculdade','alura','udemy','escola','mensalidade','material','livraria']),
  ('Outros',      '#9E9E9E', '💳', array[]::text[])
on conflict do nothing;
