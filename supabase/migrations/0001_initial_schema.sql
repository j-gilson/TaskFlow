-- Task Manager Colaborativo
-- Migration inicial baseada em docs/schema.md

create extension if not exists "uuid-ossp";

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name varchar(100) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

comment on table public.profiles is 'Dados de perfil complementares ao auth.users do Supabase';

create function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', ''));
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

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

create table public.task_history (
  id uuid primary key default uuid_generate_v4(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  changed_by uuid not null references public.profiles(id) on delete restrict,
  old_status task_status null,
  new_status task_status not null,
  changed_at timestamptz not null default now()
);

create index idx_task_history_task_id on public.task_history(task_id);

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.tasks enable row level security;
alter table public.task_history enable row level security;

create policy "Usuários veem seu próprio perfil"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Usuários atualizam seu próprio perfil"
  on public.profiles for update
  using (auth.uid() = id);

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

create policy "Membros veem seus projetos"
  on public.projects for select
  using (
    id in (
      select project_id from public.project_members
      where user_id = auth.uid() and deleted_at is null
    )
  );

create policy "Usuários autenticados criam projetos"
  on public.projects for insert
  with check (auth.uid() = owner_id);

create policy "Owner atualiza projeto"
  on public.projects for update
  using (auth.uid() = owner_id);

create policy "Owner deleta projeto"
  on public.projects for delete
  using (auth.uid() = owner_id);

create policy "Membros veem membros do projeto"
  on public.project_members for select
  using (
    project_id in (
      select project_id from public.project_members
      where user_id = auth.uid() and deleted_at is null
    )
  );

create policy "Owner adiciona membros"
  on public.project_members for insert
  with check (
    project_id in (
      select id from public.projects where owner_id = auth.uid()
    )
  );

create policy "Owner remove membros"
  on public.project_members for update
  using (
    project_id in (
      select id from public.projects where owner_id = auth.uid()
    )
  );

create policy "Membros veem tarefas do projeto"
  on public.tasks for select
  using (
    project_id in (
      select project_id from public.project_members
      where user_id = auth.uid() and deleted_at is null
    )
  );

create policy "Membros criam tarefas"
  on public.tasks for insert
  with check (
    project_id in (
      select project_id from public.project_members
      where user_id = auth.uid() and deleted_at is null
    )
    and created_by = auth.uid()
  );

create policy "Membros atualizam tarefas do projeto"
  on public.tasks for update
  using (
    project_id in (
      select project_id from public.project_members
      where user_id = auth.uid() and deleted_at is null
    )
  );

create policy "Membros veem histórico de tarefas"
  on public.task_history for select
  using (
    task_id in (
      select t.id from public.tasks t
      join public.project_members pm on pm.project_id = t.project_id
      where pm.user_id = auth.uid() and pm.deleted_at is null
    )
  );

create policy "Apenas backend insere histórico"
  on public.task_history for insert
  with check (false);
