import type { TaskPriority, TaskStatus } from '../types/database'

const VALID_STATUSES: TaskStatus[] = ['todo', 'in_progress', 'done']
const VALID_PRIORITIES: TaskPriority[] = ['low', 'medium', 'high']

interface TaskPayload {
  title?: unknown
  description?: unknown
  status?: unknown
  priority?: unknown
  assigned_to?: unknown
}

function getPayload(body: unknown): TaskPayload | null {
  if (!body || typeof body !== 'object') {
    return null
  }

  return body as TaskPayload
}

export function validateCreateTask(body: unknown): string | null {
  const payload = getPayload(body)

  if (!payload) {
    return 'Payload inválido'
  }

  if (
    !payload.title ||
    typeof payload.title !== 'string' ||
    payload.title.trim().length === 0
  ) {
    return 'O título da tarefa é obrigatório'
  }

  if (payload.title.trim().length > 200) {
    return 'O título da tarefa deve ter no máximo 200 caracteres'
  }

  if (
    payload.description !== undefined &&
    payload.description !== null &&
    typeof payload.description !== 'string'
  ) {
    return 'A descrição da tarefa deve ser um texto'
  }

  if (
    payload.priority !== undefined &&
    !isTaskPriority(payload.priority)
  ) {
    return 'Prioridade inválida'
  }

  if (
    payload.assigned_to !== undefined &&
    payload.assigned_to !== null &&
    typeof payload.assigned_to !== 'string'
  ) {
    return 'Responsável inválido'
  }

  return null
}

export function validateUpdateTask(body: unknown): string | null {
  const payload = getPayload(body)

  if (!payload) {
    return 'Payload inválido'
  }

  const allowedFields = [
    'title',
    'description',
    'status',
    'priority',
    'assigned_to',
  ]

  const requestedFields = Object.keys(payload)

  if (requestedFields.length === 0) {
    return 'Informe ao menos um campo para atualizar'
  }

  if (requestedFields.some((field) => !allowedFields.includes(field))) {
    return 'Campo de atualização inválido'
  }

  if (
    payload.title !== undefined &&
    (typeof payload.title !== 'string' || payload.title.trim().length === 0)
  ) {
    return 'O título da tarefa é obrigatório'
  }

  if (typeof payload.title === 'string' && payload.title.trim().length > 200) {
    return 'O título da tarefa deve ter no máximo 200 caracteres'
  }

  if (
    payload.description !== undefined &&
    payload.description !== null &&
    typeof payload.description !== 'string'
  ) {
    return 'A descrição da tarefa deve ser um texto'
  }

  if (payload.status !== undefined && !isTaskStatus(payload.status)) {
    return 'Status inválido'
  }

  if (payload.priority !== undefined && !isTaskPriority(payload.priority)) {
    return 'Prioridade inválida'
  }

  if (
    payload.assigned_to !== undefined &&
    payload.assigned_to !== null &&
    typeof payload.assigned_to !== 'string'
  ) {
    return 'Responsável inválido'
  }

  return null
}

function isTaskStatus(value: unknown): value is TaskStatus {
  return typeof value === 'string' && VALID_STATUSES.includes(value as TaskStatus)
}

function isTaskPriority(value: unknown): value is TaskPriority {
  return (
    typeof value === 'string' && VALID_PRIORITIES.includes(value as TaskPriority)
  )
}
