# Schema — Task Manager Colaborativo

> Documento gerado na etapa **Specify** do fluxo Spec Kit, com base nos
> Requisitos Funcionais (Fase 2) e na Modelagem de Entidades (Fase 3).
> Define a estrutura física do banco de dados (Supabase/PostgreSQL),
> as políticas de Row Level Security (RLS) e os tipos TypeScript
> correspondentes, conforme exigido pela `constitution.md`.

---

## 1. Visão Geral

Este schema implementa as 5 entidades definidas na Fase 3:

- `users` (gerenciada parcialmente pelo Supabase Auth + tabela de perfil)
- `projects`
- `project_members`
- `tasks`
- `task_history`

Todas as tabelas possuem **RLS habilitado**, conforme exigido na
Constitution (Seção 5, item 1).

> **Nota importante sobre autenticação:** o Supabase Auth já gerencia a
> tabela `auth.users` (email, senha hasheada, tokens). Criamos uma tabela
> `public.profiles` para armazenar dados adicionais do usuário (nome),
> vinculada 1:1 a `auth.users` via `id`. Isso evita duplicar lógica de
> autenticação, conforme decidido na Constitution.

---

## 2. DDL — SQL (Supabase/PostgreSQL)

### 2.1. Extensões necessárias

```sql
-- Habilita geração de UUID
create extension if not exists "uuid-ossp";
```

---

### 2.2. Tabela: `profiles`

Extensão de `auth.users` para armazenar dados adicionais do usuário.

```sql
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name varchar(100) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

comment on table public.profiles is 'Dados de perfil complementares ao auth.users do Supabase';
```

**Trigger: criar profile automaticamente ao registrar usuário**

```sql
create function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', ''));
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
```

---

### 2.3. Tabela: `projects`

```sql
create table public.projects (
  id uuid primary key default uuid_generate_v4(),
  name varchar(150) not null,
  description text null,
  owner_id uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create index idx_projects_owner_id on public.projects(owner_id);
create index idx_projects_deleted_at on public.projects(deleted_at);
```

---

### 2.4. Tabela: `project_members`

```sql
create type member_role as enum ('owner', 'member');

create table public.project_members (
  id uuid primary key default uuid_generate_v4(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role member_role not null default 'member',
  created_at timestamptz not null default now(),
  deleted_at timestamptz null,
  unique (project_id, user_id)
);

create index idx_project_members_project_id on public.project_members(project_id);
create index idx_project_members_user_id on public.project_members(user_id);
```

> **Regra de restauração de membro removido:** a constraint
> `unique (project_id, user_id)` é mantida para impedir vínculos duplicados.
> Quando um usuário removido (`deleted_at` preenchido) for adicionado
> novamente ao mesmo projeto, o backend deve localizar o registro existente,
> restaurar `deleted_at = null` e reutilizar o mesmo vínculo. Nunca deve
> criar um segundo registro para o mesmo par `project_id`/`user_id`.

---

### 2.5. Tabela: `tasks`

```sql
create type task_status as enum ('todo', 'in_progress', 'done');
create type task_priority as enum ('low', 'medium', 'high');

create table public.tasks (
  id uuid primary key default uuid_generate_v4(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title varchar(200) not null,
  description text null,
  status task_status not null default 'todo',
  priority task_priority not null default 'medium',
  assigned_to uuid null references public.profiles(id) on delete set null,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create index idx_tasks_project_id on public.tasks(project_id);
create index idx_tasks_assigned_to on public.tasks(assigned_to);
create index idx_tasks_status on public.tasks(status);
create index idx_tasks_deleted_at on public.tasks(deleted_at);
```

---

### 2.6. Tabela: `task_history` (Simplificada — apenas mudanças de status)

> **Decisão (Auditoria Técnica):** o histórico genérico de campos foi
> simplificado para registrar **exclusivamente transições de status**.
> Isso reduz significativamente a complexidade do backend, mantendo
> rastreabilidade do que importa para o fluxo Kanban (RF-010), sem o
> overhead de diffing genérico de campos.
>
> A criação inicial da tarefa **não** gera registro em `task_history`.
> Apenas mudanças reais de status após a criação devem ser registradas.

```sql
create table public.task_history (
  id uuid primary key default uuid_generate_v4(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  changed_by uuid not null references public.profiles(id) on delete restrict,
  old_status task_status null,
  new_status task_status not null,
  changed_at timestamptz not null default now()
);

create index idx_task_history_task_id on public.task_history(task_id);
```

---

## 3. Row Level Security (RLS)

Conforme exigido na Constitution (Seção 5), **todas as tabelas** possuem RLS
habilitado, garantindo que a autorização seja reforçada no nível do banco
de dados — não apenas no frontend ou backend.

### 3.1. Habilitação geral

```sql
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.tasks enable row level security;
alter table public.task_history enable row level security;
```

---

### 3.2. Políticas: `profiles`

```sql
-- Usuário pode ver seu próprio perfil
create policy "Usuários veem seu próprio perfil"
  on public.profiles for select
  using (auth.uid() = id);

-- Usuário pode atualizar seu próprio perfil
create policy "Usuários atualizam seu próprio perfil"
  on public.profiles for update
  using (auth.uid() = id);
```

> **Observação:** usuários também precisam ver perfis de outros membros dos
> mesmos projetos (para exibir nomes de responsáveis). Política adicional:

```sql
create policy "Usuários veem perfis de membros do mesmo projeto"
  on public.profiles for select
  using (
    id in (
      select pm.user_id from public.project_members pm
      where pm.project_id in (
        select project_id from public.project_members
        where user_id = auth.uid() and deleted_at is null
      )
      and pm.deleted_at is null
    )
  );
```

---

### 3.3. Políticas: `projects`

```sql
-- Usuário vê projetos dos quais é membro
create policy "Membros veem seus projetos"
  on public.projects for select
  using (
    id in (
      select project_id from public.project_members
      where user_id = auth.uid() and deleted_at is null
    )
  );

-- Usuário autenticado pode criar projeto (tornando-se owner)
create policy "Usuários autenticados criam projetos"
  on public.projects for insert
  with check (auth.uid() = owner_id);

-- Apenas owner pode atualizar
create policy "Owner atualiza projeto"
  on public.projects for update
  using (auth.uid() = owner_id);

-- Apenas owner pode deletar (soft delete via update, mas mantemos política de delete por padrão)
create policy "Owner deleta projeto"
  on public.projects for delete
  using (auth.uid() = owner_id);
```

---

### 3.4. Políticas: `project_members`

```sql
-- Membros veem outros membros do mesmo projeto
create policy "Membros veem membros do projeto"
  on public.project_members for select
  using (
    project_id in (
      select project_id from public.project_members
      where user_id = auth.uid() and deleted_at is null
    )
  );

-- Apenas owner do projeto pode adicionar membros
create policy "Owner adiciona membros"
  on public.project_members for insert
  with check (
    project_id in (
      select id from public.projects where owner_id = auth.uid()
    )
  );

-- Apenas owner do projeto pode remover membros
create policy "Owner remove membros"
  on public.project_members for update
  using (
    project_id in (
      select id from public.projects where owner_id = auth.uid()
    )
  );
```

---

### 3.5. Políticas: `tasks`

```sql
-- Membros veem tarefas do projeto
create policy "Membros veem tarefas do projeto"
  on public.tasks for select
  using (
    project_id in (
      select project_id from public.project_members
      where user_id = auth.uid() and deleted_at is null
    )
  );

-- Membros podem criar tarefas no projeto
create policy "Membros criam tarefas"
  on public.tasks for insert
  with check (
    project_id in (
      select project_id from public.project_members
      where user_id = auth.uid() and deleted_at is null
    )
    and created_by = auth.uid()
  );

-- Membros podem atualizar tarefas (status/assigned_to);
-- title/description/priority restritos a criador/owner via validação na API
create policy "Membros atualizam tarefas do projeto"
  on public.tasks for update
  using (
    project_id in (
      select project_id from public.project_members
      where user_id = auth.uid() and deleted_at is null
    )
  );
```

> **Nota de Auditoria Técnica:** A regra de negócio RN-007 ("apenas criador
> ou owner podem editar title/description/priority") é **mais granular** do
> que o RLS consegue expressar de forma simples sem complexidade adicional.
> Por isso, a política RLS garante o **isolamento por projeto** (camada 1
> de segurança), e a validação de **quem pode editar quais campos** é
> reforçada na camada de API/backend (camada 2 de segurança), conforme
> detalhado no `plan.md`. Essa é uma decisão consciente de trade-off entre
> simplicidade do RLS e granularidade de regras de negócio.

---

### 3.6. Políticas: `task_history`

```sql
-- Membros veem histórico de tarefas do projeto
create policy "Membros veem histórico de tarefas"
  on public.task_history for select
  using (
    task_id in (
      select t.id from public.tasks t
      join public.project_members pm on pm.project_id = t.project_id
      where pm.user_id = auth.uid() and pm.deleted_at is null
    )
  );

-- Inserção feita apenas via backend (service role), nunca diretamente pelo cliente
create policy "Apenas backend insere histórico"
  on public.task_history for insert
  with check (false);
```

> **Observação:** A política de `insert` em `task_history` é restritiva
> (`false`) porque essa tabela deve ser populada **exclusivamente** pelo
> backend usando a **service role key** do Supabase (que bypassa RLS), e
> nunca diretamente pelo cliente. Isso garante que o histórico de auditoria
> não possa ser forjado pelo frontend.

---

## 3.7. Regra Geral de Consultas com Soft Delete

Todas as consultas feitas pelos repositories devem aplicar
`deleted_at IS NULL` nas tabelas que possuem soft delete (`profiles`,
`projects`, `project_members` e `tasks`), sempre que a operação buscar
registros ativos.

A única exceção documentada é a adição de membros: antes de inserir um
novo vínculo, o backend deve procurar também registros de
`project_members` removidos para restaurar o vínculo existente quando
`project_id` e `user_id` já existirem.

---

## 4. Tipos TypeScript Correspondentes

Conforme exigido na Constitution (Seção 4.1), os tipos abaixo devem ser
mantidos em `types/` (frontend e backend) e espelhar exatamente este schema.

```typescript
// types/database.ts

export type MemberRole = 'owner' | 'member';
export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface Profile {
  id: string; // UUID
  name: string;
  created_at: string; // ISO timestamp
  updated_at: string;
  deleted_at: string | null;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface ProjectMember {
  id: string;
  project_id: string;
  user_id: string;
  role: MemberRole;
  created_at: string;
  deleted_at: string | null;
}

export interface Task {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assigned_to: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface TaskHistory {
  id: string;
  task_id: string;
  changed_by: string;
  old_status: TaskStatus | null;
  new_status: TaskStatus;
  changed_at: string;
}
```

---

## 5. Resumo de Mapeamento (Requisitos → Schema)

| RF | Tabela(s) Envolvida(s) | Mecanismo de Garantia |
|---|---|---|
| RF-001/RF-002 | `auth.users`, `profiles` | Supabase Auth + trigger de criação de perfil |
| RF-003/RF-004 | `projects`, `project_members` | RLS: select por membership |
| RF-006/RF-007 | `projects` | RLS: update/delete restrito a `owner_id` |
| RF-008 | `tasks` | RLS: insert restrito a membros |
| RF-009 | `tasks`, `project_members` | `assigned_to` validado contra membros (camada API) |
| RF-010 | `tasks`, `task_history` | RLS: update por membros + insert de histórico via backend apenas em mudanças reais de status |
| RF-011/RF-012 | `tasks` | RLS: select por membership do projeto |
| RF-013 | `tasks` | RLS (isolamento) + validação de campo na API |
| RF-014 | `tasks` | Soft delete (`deleted_at`) |
| RF-015/RF-016 | `project_members` | RLS: insert/update restrito a owner |

---

## 6. Decisões Consolidadas no Plan

As seguintes decisões arquiteturais estão consolidadas no `plan.md`:

1. Como a API valida que apenas criador/owner editam `title`/`description`/`priority` (RN-007).
2. Como o backend usa a **service role key** para inserir em `task_history`.
3. Como o backend usa a Service Role/Admin API para localizar usuários por email ao adicionar membros.
4. Como restaurar vínculos removidos em `project_members` sem violar `unique(project_id, user_id)`.
5. Estrutura exata das rotas REST (`/api/projects`, `/api/tasks`, etc).
6. Estratégia de validação de payloads na API.

---

**Versão:** 1.0
**Status:** ✅ Pronto para revisão e aprovação antes da etapa Plan
