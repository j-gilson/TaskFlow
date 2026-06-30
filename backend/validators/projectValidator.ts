interface ProjectPayload {
  name?: unknown
  description?: unknown
}

function getPayload(body: unknown): ProjectPayload | null {
  if (!body || typeof body !== 'object') {
    return null
  }

  return body as ProjectPayload
}

export function validateCreateProject(body: unknown): string | null {
  const payload = getPayload(body)

  if (!payload) {
    return 'Payload inválido'
  }

  if (
    !payload.name ||
    typeof payload.name !== 'string' ||
    payload.name.trim().length === 0
  ) {
    return 'O nome do projeto é obrigatório'
  }

  if (payload.name.trim().length > 150) {
    return 'O nome do projeto deve ter no máximo 150 caracteres'
  }

  if (
    payload.description !== undefined &&
    payload.description !== null &&
    typeof payload.description !== 'string'
  ) {
    return 'A descrição do projeto deve ser um texto'
  }

  return null
}

export function validateUpdateProject(body: unknown): string | null {
  const payload = getPayload(body)

  if (!payload) {
    return 'Payload inválido'
  }

  if (
    payload.name !== undefined &&
    (typeof payload.name !== 'string' || payload.name.trim().length === 0)
  ) {
    return 'O nome do projeto é obrigatório'
  }

  if (typeof payload.name === 'string' && payload.name.trim().length > 150) {
    return 'O nome do projeto deve ter no máximo 150 caracteres'
  }

  if (
    payload.description !== undefined &&
    payload.description !== null &&
    typeof payload.description !== 'string'
  ) {
    return 'A descrição do projeto deve ser um texto'
  }

  if (payload.name === undefined && payload.description === undefined) {
    return 'Informe ao menos um campo para atualizar'
  }

  return null
}
