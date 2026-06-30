interface AddMemberPayload {
  email?: unknown
}

export function validateAddMember(body: unknown): string | null {
  if (!body || typeof body !== 'object') {
    return 'Payload inválido'
  }

  const payload = body as AddMemberPayload

  if (
    !payload.email ||
    typeof payload.email !== 'string' ||
    payload.email.trim().length === 0
  ) {
    return 'O email do membro é obrigatório'
  }

  if (!payload.email.includes('@')) {
    return 'Email inválido'
  }

  return null
}
