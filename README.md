# Task Manager Colaborativo

Sistema de gerenciamento de tarefas colaborativo com quadro Kanban.

**Stack:** React + Vite + TypeScript | Express + TypeScript | Supabase (PostgreSQL + Auth) | Vercel

## Documentação (Spec Kit)

| Documento | Descrição |
|---|---|
| [`constitution.md`](docs/constitution.md) | Regras técnicas e padrões |
| [`schema.md`](docs/schema.md) | Modelo de dados, DDL e RLS |
| [`plan.md`](docs/plan.md) | Arquitetura, fluxos e roadmap |
| [`tasks.md`](docs/tasks.md) | Fases de implementação |

## Como Rodar Localmente

```bash
# 1. Configurar Supabase
#    Crie um projeto em supabase.com e execute docs/schema.md no SQL Editor

# 2. Backend
cd backend
npm install
cp .env.example .env  # Preencha SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
npm run dev            # http://localhost:3001

# 3. Frontend
cd frontend
npm install
cp .env.example .env  # Preencha VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_API_URL
npm run dev            # http://localhost:5173
```

## Deploy na Vercel

### 1. Push para o GitHub
```bash
git init
git add .
git commit -m "feat: implementação completa do TaskFlow"
git remote add origin <url-do-repo>
git push -u origin main
```

### 2. Frontend
1. Importe o repositório na [Vercel](https://vercel.com)
2. Configure o projeto com `Root Directory: frontend`
3. Adicione as variáveis de ambiente:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_API_URL` (URL do backend após deploy)
4. Deploy

### 3. Backend
1. Crie outro projeto Vercel com `Root Directory: backend`
2. Adicione as variáveis de ambiente:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
3. Deploy

### 4. Validar
Após o deploy, atualize `VITE_API_URL` no frontend com a URL do backend e faça um novo deploy do frontend.
