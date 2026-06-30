# Tasks — Task Manager Colaborativo

> Documento gerado na etapa **Tasks** do fluxo Spec Kit. Define a sequência
> de implementação da aplicação com base em `constitution.md`, `schema.md`
> e `plan.md`.
>
> Este documento não altera arquitetura, stack, schema ou regras de negócio.
> Ele apenas organiza a execução em fases práticas.

---

## Visão Geral das Fases

```
FASE 0: Setup do Projeto
   ↓
FASE 1: Banco de Dados (Supabase)
   ↓
FASE 2: Backend Base e Autenticação
   ↓
FASE 3: Backend de Projetos
   ↓
FASE 4: Backend de Membros
   ↓
FASE 5: Backend de Tarefas e Histórico
   ↓
FASE 6: Frontend de Autenticação
   ↓
FASE 7: Frontend de Projetos
   ↓
FASE 8: Frontend de Membros e Kanban
   ↓
FASE 9: Frontend de Detalhe da Tarefa
   ↓
FASE 10: Deploy e Validação Final
```

---

## FASE 0 — Setup do Projeto

**Dependência:** nenhuma.

**Objetivo:** criar a estrutura inicial conforme `constitution.md`.

**Tasks:**

- Criar estrutura de pastas `frontend/`, `backend/`, `supabase/migrations/` e `docs/`.
- Manter em `docs/` os arquivos `constitution.md`, `schema.md`, `plan.md` e `tasks.md`.
- Inicializar frontend com React, Vite e TypeScript.
- Configurar Tailwind CSS no frontend.
- Inicializar backend com Node.js, Express e TypeScript.
- Criar estrutura em camadas no backend: `api/`, `controllers/`, `services/`, `repositories/`, `validators/`, `middleware/`, `types/` e `lib/`.
- Configurar TypeScript com `strict: true`.
- Configurar ESLint e Prettier.
- Criar `.gitignore` cobrindo `node_modules`, `.env`, `dist`, `build` e `.vercel`.
- Criar `frontend/.env.example`.
- Criar `backend/.env.example`.
- Atualizar `README.md` com instruções básicas de execução local.

**Critérios de aceitação:**

- Estrutura de pastas segue a Constitution.
- Frontend inicia com Vite.
- Backend compila com TypeScript.
- `.env.example` não contém valores reais.
- Nenhum código de regra de negócio é implementado nesta fase.

---

## FASE 1 — Banco de Dados (Supabase)

**Dependência:** Fase 0.

**Objetivo:** criar o schema físico e as políticas RLS.

**Tasks:**

- Criar projeto no Supabase.
- Executar o DDL completo descrito em `schema.md`.
- Criar tabelas `profiles`, `projects`, `project_members`, `tasks` e `task_history`.
- Criar enums `member_role`, `task_status` e `task_priority`.
- Criar trigger `handle_new_user` para gerar perfil automaticamente.
- Habilitar RLS em todas as tabelas públicas.
- Criar políticas RLS descritas no schema.
- Salvar migration em `supabase/migrations/0001_initial_schema.sql`.
- Validar manualmente criação de usuário e geração automática de `profiles`.

**Critérios de aceitação:**

- Todas as tabelas existem no Supabase.
- Todas as políticas RLS estão aplicadas.
- Novo usuário gera registro em `profiles`.
- Migration inicial está versionada.

---

## FASE 2 — Backend Base e Autenticação

**Dependência:** Fase 1.

**Objetivo:** preparar a base da API Express com autenticação Supabase.

**Tasks:**

- Criar `backend/lib/supabaseClient.ts` com chave anon.
- Criar `backend/lib/supabaseAdmin.ts` com service role, somente no backend.
- Criar middleware de autenticação Bearer.
- Validar token usando `supabase.auth.getUser(token)`.
- Injetar usuário autenticado no request.
- Criar middleware de erro com padrão:
  `{ success: false, message, data: null, code }`.
- Criar helpers de resposta de sucesso com padrão:
  `{ success: true, message, data, meta: null }`.
- Criar rota `/health`.
- Configurar CORS, dotenv e bootstrap do servidor.

**Critérios de aceitação:**

- `/health` responde sem autenticação.
- Rotas protegidas rejeitam token ausente ou inválido.
- Nenhuma service role key aparece no frontend.
- Respostas seguem o padrão da Constitution.

---

## FASE 3 — Backend de Projetos

**Dependência:** Fase 2.

**Objetivo:** implementar CRUD de projetos.

**Endpoints:**

- `GET /api/projects`
- `GET /api/projects/:id`
- `POST /api/projects`
- `PUT /api/projects/:id`
- `DELETE /api/projects/:id`

**Tasks:**

- Criar rotas de projetos.
- Criar controller de projetos.
- Criar service de projetos.
- Criar repository de projetos.
- Criar validators de criação e atualização.
- Listar apenas projetos em que o usuário é membro.
- Filtrar `deleted_at IS NULL` nas consultas.
- Criar projeto com `owner_id` igual ao usuário autenticado.
- Criar automaticamente registro em `project_members` com role `owner`.
- Permitir atualização apenas pelo owner.
- Implementar soft delete de projeto via `deleted_at`.

**Critérios de aceitação:**

- Usuário autenticado cria projeto e vira owner.
- Usuário lista somente seus projetos ativos.
- Membro não owner não edita nem exclui projeto.
- Exclusão não remove fisicamente o registro.

---

## FASE 4 — Backend de Membros

**Dependência:** Fase 3.

**Objetivo:** implementar gerenciamento de membros do projeto.

**Endpoints:**

- `GET /api/projects/:id/members`
- `POST /api/projects/:id/members`
- `DELETE /api/projects/:id/members/:userId`

**Tasks:**

- Criar rotas de membros.
- Criar controller de membros.
- Criar service de membros.
- Criar repository de membros.
- Criar validator para adição por email.
- Listar membros ativos do projeto.
- Permitir adicionar membro apenas se o usuário autenticado for owner.
- Localizar usuário por email usando Service Role/Admin API do Supabase.
- Se vínculo removido existir, restaurar `deleted_at = null`.
- Nunca criar segundo vínculo para o mesmo `project_id` e `user_id`.
- Impedir remoção do owner.
- Remover membro via soft delete.
- Ao remover membro, limpar `assigned_to` das tarefas atribuídas a ele.

**Critérios de aceitação:**

- Apenas owner adiciona membros.
- Email inexistente retorna erro claro.
- Readição de membro removido reutiliza o vínculo existente.
- Owner não pode ser removido.
- Tarefas do membro removido ficam sem responsável.

---

## FASE 5 — Backend de Tarefas e Histórico

**Dependência:** Fase 4.

**Objetivo:** implementar tarefas, regras de permissão e histórico de status.

**Endpoints:**

- `GET /api/projects/:id/tasks`
- `GET /api/tasks/:id`
- `POST /api/projects/:id/tasks`
- `PUT /api/tasks/:id`
- `DELETE /api/tasks/:id`
- `GET /api/tasks/:id/history`

**Tasks:**

- Criar rotas de tarefas.
- Criar controller de tarefas.
- Criar service de tarefas.
- Criar repository de tarefas.
- Criar repository de histórico.
- Criar validators de criação e atualização.
- Listar tarefas ativas por projeto.
- Aplicar filtros opcionais `status` e `assigned_to`.
- Criar tarefa apenas para membros do projeto.
- Validar que `assigned_to`, quando informado, pertence ao projeto.
- Permitir alteração de `status` e `assigned_to` por qualquer membro.
- Permitir alteração de `title`, `description` e `priority` apenas por criador ou owner.
- Registrar `task_history` apenas quando `status` mudar de fato.
- Não gerar histórico na criação inicial da tarefa.
- Inserir histórico usando service role no backend.
- Implementar soft delete de tarefa por criador ou owner.

**Critérios de aceitação:**

- Membros visualizam tarefas do projeto.
- Não membros não acessam tarefas.
- Campos restritos respeitam regra criador/owner.
- Mudança real de status gera histórico.
- Criação de tarefa não gera histórico.
- Exclusão é soft delete.

---

## FASE 6 — Frontend de Autenticação

**Dependência:** Fase 5.

**Objetivo:** implementar autenticação no frontend via Supabase Auth.

**Tasks:**

- Criar `frontend/src/services/supabaseClient.ts`.
- Criar `frontend/src/services/authService.ts`.
- Criar `frontend/src/contexts/AuthContext.tsx`.
- Criar página `/login`.
- Criar página `/register`.
- Criar fluxo de logout.
- Criar componente/controle de rota protegida.
- Redirecionar usuário não autenticado para `/login`.
- Redirecionar usuário autenticado para `/dashboard`.

**Critérios de aceitação:**

- Cadastro envia nome no metadata para criação de profile.
- Login cria sessão Supabase.
- Logout encerra sessão.
- Rotas privadas exigem autenticação.

---

## FASE 7 — Frontend de Projetos

**Dependência:** Fase 6.

**Objetivo:** implementar dashboard e operações de projeto.

**Tasks:**

- Criar `frontend/src/services/apiClient.ts`.
- Criar `frontend/src/services/projectService.ts`.
- Criar página `/dashboard`.
- Listar projetos do usuário.
- Criar card de projeto com nome, descrição, role e data.
- Criar modal/formulário de novo projeto.
- Implementar edição de projeto para owner.
- Implementar exclusão de projeto com confirmação.
- Criar navegação para `/projects/:id`.
- Tratar loading, erro e estado vazio.

**Critérios de aceitação:**

- Dashboard lista projetos ativos.
- Criação de projeto atualiza a lista.
- Ações de edição/exclusão respeitam owner.
- Ação destrutiva exige confirmação.

---

## FASE 8 — Frontend de Membros e Kanban

**Dependência:** Fase 7.

**Objetivo:** implementar detalhe do projeto, membros e quadro Kanban.

**Tasks:**

- Criar página `/projects/:id`.
- Criar `frontend/src/services/memberService.ts`.
- Criar `frontend/src/services/taskService.ts`.
- Exibir dados do projeto.
- Exibir lista de membros.
- Criar modal para adicionar membro por email.
- Permitir adicionar/remover membros apenas para owner.
- Exibir Kanban com colunas `todo`, `in_progress` e `done`.
- Criar cards de tarefa.
- Criar modal/formulário de nova tarefa.
- Permitir alterar status da tarefa.
- Permitir alterar responsável da tarefa.
- Tratar loading, erro e estado vazio.

**Critérios de aceitação:**

- Projeto mostra membros e tarefas.
- Kanban agrupa tarefas por status.
- Nova tarefa aparece na coluna correta.
- Mudança de status atualiza o quadro.
- Remoção de membro exige confirmação.

---

## FASE 9 — Frontend de Detalhe da Tarefa

**Dependência:** Fase 8.

**Objetivo:** implementar visualização completa da tarefa e histórico.

**Tasks:**

- Criar página `/projects/:id/tasks/:taskId`.
- Exibir título, descrição, status, prioridade, responsável e criador.
- Exibir histórico de mudanças de status.
- Criar formulário/modal de edição de tarefa.
- Mostrar edição de campos restritos apenas para criador ou owner.
- Permitir qualquer membro alterar status e responsável.
- Implementar exclusão de tarefa com confirmação.
- Voltar para a página do projeto.
- Tratar loading, erro e estado vazio.

**Critérios de aceitação:**

- Detalhe carrega dados completos da tarefa.
- Histórico mostra apenas mudanças reais de status.
- Permissões de edição são refletidas na UI.
- Exclusão exige confirmação.

---

## FASE 10 — Deploy e Validação Final

**Dependência:** Fase 9.

**Objetivo:** publicar o sistema e validar o fluxo completo.

**Tasks:**

- Configurar projeto frontend na Vercel.
- Configurar projeto backend na Vercel.
- Configurar variáveis de ambiente de produção.
- Conectar deploy ao repositório GitHub.
- Executar build do frontend.
- Executar checagem TypeScript do backend.
- Validar fluxo em produção:
  cadastro → login → criar projeto → adicionar membro → criar tarefa →
  alterar status → visualizar histórico → excluir tarefa/projeto.
- Atualizar README com links finais.

**Critérios de aceitação:**

- Frontend publicado e acessível.
- Backend publicado e respondendo.
- Fluxo principal funciona em produção.
- Repositório contém `constitution.md`, `schema.md`, `plan.md` e `tasks.md`.

---

## Regras Permanentes Durante a Implementação

- Usar apenas a stack definida na Constitution.
- Não adicionar ORM.
- Não implementar autenticação customizada.
- Não expor `SUPABASE_SERVICE_ROLE_KEY` no frontend.
- Não acessar Supabase diretamente em componentes React para dados de negócio.
- Usar API backend para `projects`, `members`, `tasks` e `task_history`.
- Aplicar `deleted_at IS NULL` em repositories quando aplicável.
- Usar soft delete, nunca delete físico para entidades do domínio.
- Manter resposta padrão da API.
- Validar formulários no frontend e no backend.
- Confirmar ações destrutivas no frontend.
- Manter TypeScript strict.
- Não implementar funcionalidades fora do MVP.

---

**Versão:** 1.0
**Status:** ✅ Pronto para orientar a etapa Implement
