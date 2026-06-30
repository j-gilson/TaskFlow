# Constitution — Task Manager Colaborativo

> Documento fundacional do projeto. Define as regras técnicas inegociáveis
> que governam toda decisão de arquitetura, código e processo neste sistema.
> Qualquer decisão de implementação que contradiga este documento deve ser
> rejeitada ou justificada formalmente antes de prosseguir.

---

## 1. Princípios Fundamentais

1. **Simplicidade sobre sofisticação.** Este é um MVP acadêmico desenvolvido
   por um único desenvolvedor. Toda decisão técnica deve priorizar a solução
   mais simples que atenda ao requisito, não a mais "elegante" ou "escalável".
2. **Sem dependências desnecessárias.** Nenhuma biblioteca, framework ou
   serviço deve ser adicionado sem justificativa clara de necessidade.
3. **Consistência sobre preferência pessoal.** Padrões definidos aqui devem
   ser seguidos uniformemente em todo o código, mesmo que existam alternativas
   "melhores" pontualmente.
4. **Segurança não é opcional.** Mesmo em um MVP, dados de usuários (senhas,
   tokens, informações pessoais) devem ser protegidos seguindo boas práticas
   mínimas (RNF-002).
5. **Documentação como contrato.** Os artefatos SDD (`constitution.md`,
   `schema.md`, `plan.md`, `tasks.md`) são a fonte de verdade. Código que
   diverge deles sem atualização documentada é considerado não conforme.

---

## 2. Stack Tecnológica (Definitiva)

| Camada | Tecnologia | Justificativa |
|---|---|---|
| **Frontend** | React (Vite) + TypeScript | Leve, rápido para SPA, tipagem reduz bugs em tempo de desenvolvimento |
| **Backend** | Node.js + Express + TypeScript (Serverless Functions na Vercel) | Simplicidade de rotas REST, fácil deploy serverless, tipagem reforça contratos de API |
| **Banco de Dados** | Supabase (PostgreSQL) | Banco gerenciado, RLS nativo, reduz infraestrutura |
| **Autenticação** | Supabase Auth | Elimina necessidade de JWT manual; integra com RLS |
| **Acesso a Dados** | Supabase Client SDK (TypeScript) | Evita camada de ORM adicional; reduz complexidade |
| **Hospedagem Frontend** | Vercel | Deploy automático via Git, gratuito para MVP |
| **Hospedagem Backend** | Vercel (Serverless Functions) | Mesma plataforma do frontend, simplifica deploy |
| **Controle de Versão** | Git + GitHub | Exigência da atividade acadêmica |
| **CI/CD** | GitHub Actions (opcional) + Deploy automático Vercel | Vercel já oferece deploy contínuo via integração Git |

> ⚠️ **Restrição:** Nenhuma tecnologia fora desta tabela deve ser introduzida
> sem nova aprovação explícita do Arquiteto (Claude) e atualização deste
> documento.

---

## 3. Estrutura de Pastas (Padrão Obrigatório)

```
task-manager/
├── frontend/
│   ├── src/
│   │   ├── components/      # Componentes React reutilizáveis (.tsx)
│   │   ├── pages/           # Páginas/Views (Login, Dashboard, Project, etc) (.tsx)
│   │   ├── services/        # Chamadas à API e Supabase Client (.ts)
│   │   ├── hooks/           # Custom hooks React (.ts)
│   │   ├── contexts/        # Context API (ex: AuthContext) (.tsx)
│   │   ├── types/           # Tipos e interfaces TypeScript compartilhados
│   │   ├── utils/           # Funções utilitárias (.ts)
│   │   └── App.tsx
│   ├── public/
│   ├── tsconfig.json
│   └── package.json
├── backend/
│   ├── api/                 # Serverless functions (rotas) (.ts)
│   │   ├── projects/
│   │   ├── tasks/
│   │   └── members/
│   ├── lib/                 # Supabase client, helpers (.ts)
│   ├── middleware/          # Validação, autenticação (.ts)
│   ├── types/                # Tipos compartilhados do backend
│   ├── tsconfig.json
│   └── package.json
├── supabase/
│   ├── migrations/          # Migrations SQL versionadas
│   └── seed.sql             # Dados de teste (opcional)
├── docs/
│   ├── constitution.md
│   ├── schema.md
│   ├── plan.md
│   └── tasks.md
├── .github/
│   └── workflows/           # GitHub Actions (se aplicável)
├── .env.example
├── .gitignore
└── README.md
```

---

## 4. Padrões de Código

### 4.1. Geral
- **Linguagem:** TypeScript (modo `strict` habilitado) em todo o projeto —
  frontend e backend. Tipagem explícita é obrigatória em assinaturas de
  função, props de componentes e contratos de API (request/response).
- **Linting:** ESLint com `eslint:recommended` + `@typescript-eslint/recommended`.
- **Formatação:** Prettier (regras padrão: 2 espaços, aspas simples, sem
  ponto-e-vírgula opcional conforme preferência do time, mas **consistente**).
- **Tipos compartilhados:** entidades do domínio (`User`, `Project`, `Task`,
  `ProjectMember`, `TaskHistory`) devem ter interfaces TypeScript definidas
  em `types/`, espelhando exatamente o `schema.md`.
- **Nomenclatura:**
  - Variáveis e funções: `camelCase`
  - Componentes React: `PascalCase`
  - Arquivos de componente: `PascalCase.tsx`
  - Arquivos utilitários: `camelCase.ts`
  - Interfaces/Types: `PascalCase` (ex: `interface Task { ... }`)
  - Constantes globais: `UPPER_SNAKE_CASE`

### 4.2. Backend (API)
- Toda rota deve seguir o padrão REST:
  - `GET /api/projects` — listar
  - `GET /api/projects/:id` — detalhe
  - `POST /api/projects` — criar
  - `PUT /api/projects/:id` — atualizar
  - `DELETE /api/projects/:id` — soft delete
- Toda rota deve validar autenticação via token Supabase antes de processar.
- Toda consulta feita por repositories deve filtrar `deleted_at IS NULL`
  quando a tabela possuir soft delete, exceto quando a própria regra de
  negócio exigir localizar registros removidos para restauração.
- **Padrão único de resposta** (obrigatório em TODAS as rotas, sem exceção):
  ```json
  {
    "success": true,
    "message": "Descrição clara do resultado, sempre em PT-BR",
    "data": {},
    "meta": null
  }
  ```
  ```json
  {
    "success": false,
    "message": "Descrição clara do erro, sempre em PT-BR",
    "data": null,
    "code": "ERROR_CODE"
  }
  ```
  - `success`: `true` ou `false`
  - `message`: sempre presente, mesmo em sucesso (ex: "Projeto criado com sucesso")
  - `data`: objeto/array do recurso, ou `null` em caso de erro
  - `meta`: reservado para metadados futuros (ex: paginação); `null` quando não aplicável em respostas de sucesso
  - Em erro, substituir `meta` por `code`: `{ "success": false, "message": "...", "data": null, "code": "PROJECT_NOT_FOUND" }`
  - A lista de endpoints e o fluxo de API estão consolidados no `plan.md`

### 4.2.1. Estrutura de Pastas do Backend (Fechada — Camadas)

```
backend/
├── api/             # Definição de rotas (Express Router), uma por recurso
├── controllers/      # Recebe request, chama service, formata resposta padrão
├── services/         # Regras de negócio (ex: validação RN-007, orquestração)
├── repositories/      # Única camada que fala com Supabase (queries)
├── validators/        # Validação de payload de cada rota
├── middleware/         # auth.ts, errorHandler.ts
├── types/             # Tipos compartilhados (espelham schema.md)
└── lib/               # supabaseClient.ts, supabaseAdmin.ts
```

**Fluxo de uma requisição:** `api/` (rota) → `validators/` (valida payload) →
`controllers/` (orquestra) → `services/` (regra de negócio) →
`repositories/` (consulta Supabase) → resposta padronizada via `controllers/`.

> Nenhuma camada pode pular outra (ex: controller não acessa Supabase
> diretamente — sempre via repository).

### 4.3. Frontend
- Componentes funcionais com Hooks (sem class components).
- Estado global mínimo: usar Context API apenas para autenticação
  (`AuthContext`). Demais estados ficam locais ou via props.
- Chamadas a API centralizadas em `services/` (nunca fetch direto em
  componentes).
- **Estilização: Tailwind CSS.** Escolhido por não exigir biblioteca de
  componentes adicional (alinhado ao princípio de "sem dependências
  desnecessárias"), acelerar a estilização de um MVP solo, e ter
  configuração mínima com Vite.
- Telas, navegação, componentes e tokens visuais devem seguir as decisões
  consolidadas no `plan.md`, evitando decisões de layout não documentadas.

---

## 5. Regras de Segurança (Obrigatórias)

1. **Row Level Security (RLS)** deve estar habilitado em **todas** as
   tabelas do Supabase. Nenhuma tabela pode ser acessível sem política RLS
   definida.
2. Usuário só pode ler/escrever dados de projetos dos quais é membro
   (validado via RLS, não apenas no frontend).
3. Senhas nunca são manipuladas diretamente pelo código da aplicação —
   delegado inteiramente ao Supabase Auth.
4. Variáveis sensíveis (chaves de API, URLs do Supabase) devem estar em
   variáveis de ambiente (`.env`), nunca commitadas no repositório.
5. `.env` deve estar no `.gitignore`; `.env.example` deve documentar as
   variáveis necessárias sem expor valores reais.

---

## 6. Regras de Versionamento e Deploy

1. **Branch principal:** `main` — sempre estável e deployável.
2. **Branches de feature:** `feature/nome-da-funcionalidade` (opcional para
   projeto solo, mas recomendado para organização).
3. **Commits:** seguir padrão semântico simplificado:
   - `feat: ...` — nova funcionalidade
   - `fix: ...` — correção de bug
   - `docs: ...` — documentação
   - `refactor: ...` — refatoração sem mudança de comportamento
   - `chore: ...` — tarefas de manutenção
4. **Deploy:** automático via integração Vercel + GitHub a cada push em
   `main`.
5. **Migrations Supabase:** versionadas em `supabase/migrations/`, nunca
   alteradas retroativamente — apenas novas migrations para mudanças.

---

## 7. Restrições Explícitas (O que NÃO fazer)

- ❌ Não implementar autenticação customizada (usar exclusivamente Supabase Auth).
- ❌ Não usar ORM adicional (Prisma, TypeORM, Sequelize) — usar Supabase Client SDK.
- ❌ Não escrever arquivos `.js`/`.jsx` no código de aplicação — todo o código (frontend e backend) deve ser `.ts`/`.tsx`.
- ❌ Não implementar notificações em tempo real (fora do escopo do MVP).
- ❌ Não implementar upload de arquivos ou anexos.
- ❌ Não implementar comentários em tarefas.
- ❌ Não implementar permissões granulares além de `owner`/`member`.
- ❌ Não deletar fisicamente nenhum registro (sempre soft delete).
- ❌ Não fazer chamadas diretas ao Supabase a partir de componentes React —
  sempre via camada `services/`.

---

## 8. Critérios de Qualidade Mínimos

- Todo código deve passar no linter sem erros antes de commit.
- Toda rota de API deve ter tratamento de erro (try/catch).
- Toda ação destrutiva no frontend deve ter confirmação do usuário.
- Todo formulário deve ter validação client-side e server-side.

---

## 9. Governança do Projeto

- Este documento é a **fonte de verdade técnica**. Qualquer divergência
  identificada durante a implementação deve ser reportada ao Arquiteto
  (Claude) antes de prosseguir.
- Alterações neste documento exigem justificativa técnica explícita e
  aprovação registrada na conversa de condução do projeto.

---

**Versão:** 1.0
**Data:** Definida na Fase 4 — Etapa Constitution
**Status:** ✅ Aprovado para uso nas etapas seguintes (Specify, Plan, Tasks, Implement)
