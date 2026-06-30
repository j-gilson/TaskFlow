# Plan — Task Manager Colaborativo

> Documento gerado na etapa **Plan** do fluxo Spec Kit, traduzindo os
> Requisitos Não-Funcionais (Fase 2) e o `schema.md` em decisões
> arquiteturais concretas e instruções práticas para iniciar o
> desenvolvimento. Este documento é **acionável**: segue-se passo a passo.

---

## 1. Visão Geral da Arquitetura

```
┌─────────────────┐         ┌──────────────────────┐         ┌─────────────────┐
│                  │  HTTPS  │                       │  HTTPS  │                  │
│  Frontend (React)│ ──────► │ Backend (Express/TS)  │ ──────► │ Supabase         │
│  Vercel           │         │ Vercel Serverless     │         │ (PostgreSQL+Auth)│
│                  │ ◄────── │ Functions             │ ◄────── │                  │
└─────────────────┘         └──────────────────────┘         └─────────────────┘
       │                                                              ▲
       │                  Supabase Client SDK (auth direto)           │
       └──────────────────────────────────────────────────────────────┘
```

**Decisão chave:** o frontend se comunica com **dois caminhos**:
1. **Diretamente com Supabase** para autenticação (login, registro, logout) —
   usando o Supabase Client SDK, que já gerencia tokens/sessão.
2. **Com o Backend (Express)** para operações de negócio (projects, tasks,
   members) — o backend usa o token do usuário para validar a sessão e
   aplica regras de negócio que o RLS sozinho não cobre (RN-007).

> **Justificativa:** evita duplicar lógica de autenticação no backend
> (alinhado à Constitution) e mantém as regras de negócio mais granulares
> centralizadas na API, não espalhadas entre frontend e banco.

---

## 2. Fluxo de Autenticação (Detalhado)

```
1. Usuário preenche formulário de registro (email, senha, nome)
2. Frontend chama supabase.auth.signUp({ email, password, options: { data: { name } } })
3. Supabase Auth cria o usuário em auth.users
4. Trigger SQL (definido no schema.md) cria automaticamente o profile
5. Usuário faz login: supabase.auth.signInWithPassword({ email, password })
6. Supabase retorna { session, user } com access_token (JWT)
7. Frontend armazena sessão (gerenciada automaticamente pelo supabase-js)
8. Toda chamada ao Backend inclui o header:
     Authorization: Bearer <access_token>
9. Backend valida o token usando supabase.auth.getUser(token)
10. Se válido, processa a requisição; se inválido, retorna 401
```

**Logout:**
```
supabase.auth.signOut() → limpa sessão local → redireciona para /login
```

---

## 3. Estrutura de Rotas da API (Backend)

Todas as rotas exigem header `Authorization: Bearer <token>`, exceto onde indicado.

### 3.1. Projects

| Método | Rota | Descrição | RF |
|---|---|---|---|
| `GET` | `/api/projects` | Lista projetos do usuário autenticado | RF-004 |
| `GET` | `/api/projects/:id` | Detalhe de um projeto | RF-005 |
| `POST` | `/api/projects` | Cria projeto (cria também `project_members` com role owner) | RF-003 |
| `PUT` | `/api/projects/:id` | Atualiza nome/descrição (apenas owner) | RF-006 |
| `DELETE` | `/api/projects/:id` | Soft delete do projeto (apenas owner) | RF-007 |

### 3.2. Project Members

| Método | Rota | Descrição | RF |
|---|---|---|---|
| `GET` | `/api/projects/:id/members` | Lista membros do projeto | RF-005 |
| `POST` | `/api/projects/:id/members` | Adiciona membro por email (apenas owner) | RF-015 |
| `DELETE` | `/api/projects/:id/members/:userId` | Remove membro (apenas owner); limpa `assigned_to` das tasks | RF-016 |

Ao adicionar membro por email, o backend deve usar a Service Role/Admin API
do Supabase para localizar o usuário em `auth.users`. Se já existir um
registro removido em `project_members` para o mesmo `project_id` e
`user_id`, o backend deve restaurar `deleted_at = null` e reutilizar o
vínculo existente, preservando a constraint `unique(project_id, user_id)`.
Nunca deve criar um segundo vínculo para o mesmo usuário no mesmo projeto.

### 3.3. Tasks

| Método | Rota | Descrição | RF |
|---|---|---|---|
| `GET` | `/api/projects/:id/tasks` | Lista tarefas do projeto (filtros: `?status=&assigned_to=`) | RF-011 |
| `GET` | `/api/tasks/:id` | Detalhe de uma tarefa (inclui histórico resumido) | RF-012 |
| `POST` | `/api/projects/:id/tasks` | Cria tarefa no projeto | RF-008 |
| `PUT` | `/api/tasks/:id` | Atualiza tarefa (valida campo por campo conforme RN-007) | RF-009/RF-010/RF-013 |
| `DELETE` | `/api/tasks/:id` | Soft delete da tarefa (criador ou owner) | RF-014 |

### 3.4. Task History

| Método | Rota | Descrição | RF |
|---|---|---|---|
| `GET` | `/api/tasks/:id/history` | Lista histórico completo de mudanças da tarefa | RF-012 |

---

## 4. Lógica de Validação por Campo (RN-007) — Decisão Arquitetural

Conforme identificado no `schema.md` (Seção 3.5), o RLS garante apenas
isolamento por projeto. A granularidade "quem edita o quê" é resolvida
**no backend**, na rota `PUT /api/tasks/:id`, seguindo este algoritmo:

```typescript
// Pseudocódigo da validação em PUT /api/tasks/:id

async function updateTask(userId: string, taskId: string, payload: Partial<Task>) {
  const task = await taskRepository.findById(taskId);
  const member = await memberRepository.findByProjectAndUser(task.project_id, userId);

  if (!member) throw new AppError(403, 'NOT_A_MEMBER', 'Usuário não é membro do projeto');

  const isOwnerOrCreator = member.role === 'owner' || task.created_by === userId;

  const restrictedFields = ['title', 'description', 'priority'];
  const requestedFields = Object.keys(payload);
  const hasRestrictedChange = requestedFields.some(f => restrictedFields.includes(f));

  if (hasRestrictedChange && !isOwnerOrCreator) {
    throw new AppError(
      403,
      'FIELD_NOT_ALLOWED',
      'Apenas o criador ou owner podem editar título, descrição ou prioridade'
    );
  }

  // assigned_to: qualquer membro pode alterar, sem histórico
  // status: qualquer membro pode alterar; gera UM registro em task_history
  if (payload.status && payload.status !== task.status) {
    await taskHistoryRepository.insert({
      task_id: taskId,
      changed_by: userId,
      old_status: task.status,
      new_status: payload.status,
    });
  }

  return await taskRepository.update(taskId, payload);
}
```

> **Nota:** apenas a transição de `status` é registrada em `task_history`.
> A criação inicial da tarefa não gera histórico.
> Mudanças em `title`, `description`, `priority` ou `assigned_to` apenas
> atualizam `updated_at`, sem gerar histórico — conforme decisão de
> simplificação (ver `schema.md`, Seção 2.6).

**Trade-off documentado:** essa validação fica no backend (não no banco),
o que significa que ela só é garantida se o cliente **sempre** passar pela
API — nunca diretamente pelo Supabase Client para tabela `tasks` em
operações de update. Esta é uma restrição que deve ser respeitada pelo
frontend (ver Seção 6).

---

## 5. Inserção de Task History (Service Role)

Conforme `schema.md` (Seção 3.6), a tabela `task_history` bloqueia inserts
diretos do cliente. O backend deve usar a **service role key** do Supabase
(que ignora RLS) exclusivamente para esta operação:

```typescript
// backend/lib/supabaseAdmin.ts
import { createClient } from '@supabase/supabase-js';

// Client com privilégios elevados — usado APENAS no backend, NUNCA exposto ao frontend
export const supabaseAdmin = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!, // chave secreta, nunca no frontend
);
```

> ⚠️ **Risco de Segurança Identificado:** a `SUPABASE_SERVICE_ROLE_KEY` tem
> acesso total ao banco, ignorando RLS. Ela **NUNCA** deve ser exposta no
> frontend ou commitada no repositório. Deve existir apenas como variável
> de ambiente no backend (Vercel Environment Variables).

Além da inserção em `task_history`, a Service Role/Admin API também é usada
no backend para localizar usuários por email ao adicionar membros a um
projeto. Esse uso permanece restrito ao backend e não altera o fluxo de
autenticação, que continua sendo feito pelo Supabase Auth.

---

## 5.1. Regra Geral de Repositories e Soft Delete

Todas as consultas feitas em repositories devem filtrar `deleted_at IS NULL`
quando a tabela possuir soft delete e a operação estiver buscando registros
ativos. A exceção é a adição de membros, que deve procurar registros
removidos em `project_members` para restaurar um vínculo existente antes de
tentar inserir um novo.

---

## 6. Organização do Frontend

### 6.1. Camada de Serviços (`services/`)

```typescript
// frontend/src/services/supabaseClient.ts
import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY // chave pública, segura para frontend
);
```

```typescript
// frontend/src/services/authService.ts
import { supabase } from './supabaseClient';

export async function signUp(email: string, password: string, name: string) {
  return supabase.auth.signUp({ email, password, options: { data: { name } } });
}

export async function signIn(email: string, password: string) {
  return supabase.auth.signInWithPassword({ email, password });
}

export async function signOut() {
  return supabase.auth.signOut();
}
```

```typescript
// frontend/src/services/apiClient.ts
import { supabase } from './supabaseClient';

const API_BASE = import.meta.env.VITE_API_URL;

async function getAuthHeaders() {
  const { data } = await supabase.auth.getSession();
  return { Authorization: `Bearer ${data.session?.access_token}` };
}

export async function apiGet<T>(path: string): Promise<T> {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_BASE}${path}`, { headers });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

// apiPost, apiPut, apiDelete seguem o mesmo padrão
```

> **Regra reforçada:** todas as operações de `projects`, `tasks` e
> `members` passam por `apiClient.ts` → Backend. **Apenas** autenticação
> (`authService.ts`) fala diretamente com o Supabase, conforme decidido na
> Seção 1.

### 6.2. Páginas Principais

| Rota Frontend | Página | Componentes Principais |
|---|---|---|
| `/login` | Login | `LoginForm` |
| `/register` | Registro | `RegisterForm` |
| `/dashboard` | Lista de Projetos | `ProjectList`, `ProjectCard` |
| `/projects/:id` | Detalhe do Projeto (Kanban) | `KanbanBoard`, `TaskCard`, `MemberList` |
| `/projects/:id/tasks/:taskId` | Detalhe da Tarefa | `TaskDetail`, `TaskHistoryList` |

---

## 7. Variáveis de Ambiente

### 7.1. Frontend (`.env` na pasta `frontend/`)

```bash
VITE_SUPABASE_URL=https://<seu-projeto>.supabase.co
VITE_SUPABASE_ANON_KEY=<chave-publica-anon>
VITE_API_URL=https://<seu-backend>.vercel.app
```

### 7.2. Backend (`.env` na pasta `backend/`)

```bash
SUPABASE_URL=https://<seu-projeto>.supabase.co
SUPABASE_ANON_KEY=<chave-publica-anon>
SUPABASE_SERVICE_ROLE_KEY=<chave-secreta-service-role>
PORT=3001
```

> ⚠️ Ambos `.env` devem estar listados em `.gitignore`. Criar
> `.env.example` em cada pasta documentando as chaves **sem valores reais**.

---

## 8. Passo a Passo de Configuração Inicial (Setup)

Esta seção é o **guia prático** para você começar a desenvolver.

### Passo 1 — Criar o projeto no Supabase
1. Acesse [supabase.com](https://supabase.com) e crie um novo projeto
2. Anote a `URL`, a `anon key` e a `service_role key` (em Project Settings → API)
3. No SQL Editor do Supabase, execute o conteúdo completo de `schema.md`
   (Seções 2 e 3) na ordem apresentada

### Passo 2 — Criar a estrutura documental inicial
```bash
mkdir task-manager && cd task-manager
mkdir -p frontend backend supabase/migrations docs
# copiar constitution.md, schema.md e plan.md para docs/
# criar README.md na raiz
```

### Passo 3 — Inicializar o Frontend
```bash
cd frontend
npm create vite@latest . -- --template react-ts
npm install @supabase/supabase-js
npm install -D eslint prettier
```

### Passo 4 — Inicializar o Backend
```bash
cd backend
npm init -y
npm install express @supabase/supabase-js cors dotenv
npm install -D typescript @types/express @types/node @types/cors ts-node-dev
npx tsc --init
```

### Passo 5 — Configurar variáveis de ambiente
- Criar `frontend/.env` e `backend/.env` conforme Seção 7
- Criar `.env.example` correspondentes em cada pasta

### Passo 6 — Salvar migrations versionadas
- Copiar o SQL do `schema.md` para `supabase/migrations/0001_initial_schema.sql`
- Isso documenta a evolução do banco mesmo já tendo sido executado manualmente

### Passo 6.1 — Inicializar Git após revisão da Fase 0
```bash
git init
git add .
git commit -m "chore: setup inicial do projeto"
git remote add origin <url-do-seu-repo>
git push -u origin main
```

### Passo 7 — Deploy
1. Criar conta na [Vercel](https://vercel.com) e conectar ao repositório GitHub
2. Configurar dois projetos Vercel (ou monorepo com builds separados):
   - `frontend/` → projeto Vercel apontando para essa pasta
   - `backend/` → projeto Vercel apontando para essa pasta (serverless functions)
3. Adicionar as variáveis de ambiente de produção em cada projeto Vercel
   (Settings → Environment Variables)
4. Push em `main` → deploy automático

---

## 9. Estratégia de Validação de Payloads

Para reforçar RNF-002 (Segurança) e RF-017 (mensagens de erro claras),
toda rota da API deve validar o corpo da requisição antes de processar.

**Decisão:** usar validação manual simples (sem biblioteca adicional como
Zod/Joi) para manter a Constitution (sem dependências desnecessárias),
através de funções utilitárias em `backend/validators/` (uma por recurso,
ex: `validators/taskValidator.ts`), chamadas pela camada `controllers/`
antes de delegar para `services/`.

```typescript
// Exemplo de validação simples
export function validateCreateTask(body: unknown): string | null {
  if (!body || typeof body !== 'object') {
    return 'Payload inválido';
  }
  const payload = body as { title?: unknown; priority?: unknown };
  if (!payload.title || typeof payload.title !== 'string' || payload.title.trim().length === 0) {
    return 'O título da tarefa é obrigatório';
  }
  if (payload.priority && !['low', 'medium', 'high'].includes(String(payload.priority))) {
    return 'Prioridade inválida';
  }
  return null; // sem erros
}
```

> **Trade-off:** validação manual é mais verbosa que usar Zod, mas evita
> uma dependência extra para um projeto pequeno. Se o tempo permitir,
> Zod pode ser avaliado como melhoria futura (fora do escopo do MVP).

---

## 10. Tratamento de Erros (Padrão Backend)

```typescript
// backend/middleware/errorHandler.ts
import { Request, Response, NextFunction } from 'express';

export class AppError extends Error {
  constructor(public statusCode: number, public code: string, message: string) {
    super(message);
  }
}

export function errorHandler(err: Error, req: Request, res: Response, next: NextFunction) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      data: null,
      code: err.code,
    });
  }
  console.error(err);
  return res.status(500).json({
    success: false,
    message: 'Erro interno do servidor',
    data: null,
    code: 'INTERNAL_ERROR',
  });
}
```

---

## 11. Checklist de Conformidade com RNF

| RNF | Como é atendido no Plan |
|---|---|
| RNF-001 (Desempenho) | Índices criados no schema; queries filtradas por `project_id` |
| RNF-002 (Segurança) | RLS + validação backend + HTTPS (Vercel nativo) + service role isolada |
| RNF-003 (Usabilidade) | Mensagens de erro padronizadas em PT-BR (Seção 10) |
| RNF-004 (Arquitetura) | 3 camadas: Frontend → Backend → Supabase, documentado na Seção 1 |
| RNF-005 (Escalabilidade) | Índices + paginação simples (a definir em Tasks se necessário) |
| RNF-006 (Compatibilidade) | Vite + TS garantem build compatível com navegadores modernos |
| RNF-007 (Manutenção) | ESLint + Prettier + estrutura de pastas da Constitution |
| RNF-008 (Deployment) | Passo a passo completo na Seção 8 |

---

## 12. Roadmap de Implementação

1. Setup do projeto: criar estrutura de pastas, frontend Vite/React,
   backend Express/TypeScript, `.env.example`, ESLint e Prettier.
2. Banco de dados: criar projeto Supabase, executar o DDL do `schema.md` e
   salvar a migration inicial.
3. Backend base: configurar clientes Supabase, autenticação Bearer,
   tratamento de erros e rota `/health`.
4. Backend de projetos: implementar CRUD de projetos e criação automática
   do membro `owner`.
5. Backend de membros: implementar listagem, adição por email via Service
   Role/Admin API, remoção e restauração de vínculos removidos.
6. Backend de tarefas: implementar CRUD de tarefas, regras de permissão por
   campo e histórico apenas para mudanças reais de status.
7. Frontend de autenticação: implementar login, registro, logout e rotas
   protegidas.
8. Frontend de projetos: implementar dashboard, criação, edição e exclusão
   de projetos.
9. Frontend de membros e tarefas: implementar lista de membros, Kanban,
   criação/edição de tarefas e mudança de status.
10. Frontend de detalhe da tarefa: implementar detalhe, edição permitida e
    histórico de status.
11. Deploy: publicar frontend e backend na Vercel, configurar variáveis de
    ambiente e validar fluxo completo em produção.

Paginação de listagens e testes automatizados permanecem fora do escopo do
MVP; repositories devem retornar listas completas filtradas por
usuário/projeto.

---

**Versão:** 1.0
**Status:** ✅ Pronto para revisão e aprovação antes da etapa Tasks
