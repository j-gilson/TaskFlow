import type { Request, Response } from 'express'

import { sendSuccess } from '../lib/responses'
import { AppError } from '../middleware/errorHandler'
import { MemberService } from '../services/memberService'

const memberService = new MemberService()

function getAuthenticatedUserId(req: Request): string {
  if (!req.user?.id) {
    throw new AppError(401, 'UNAUTHORIZED', 'Token inválido ou ausente')
  }

  return req.user.id
}

function getProjectId(req: Request): string {
  const projectId = req.params.projectId

  if (!projectId || Array.isArray(projectId)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Projeto inválido')
  }

  return projectId
}

function getUserId(req: Request): string {
  const userId = req.params.userId

  if (!userId || Array.isArray(userId)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Usuário inválido')
  }

  return userId
}

export async function listMembers(req: Request, res: Response): Promise<void> {
  const members = await memberService.listMembers(
    getProjectId(req),
    getAuthenticatedUserId(req),
  )

  sendSuccess(res, 200, 'Membros listados com sucesso', members)
}

export async function addMember(req: Request, res: Response): Promise<void> {
  const member = await memberService.addMember(
    getProjectId(req),
    (req.body as { email: string }).email,
    getAuthenticatedUserId(req),
  )

  sendSuccess(res, 201, 'Membro adicionado com sucesso', member)
}

export async function removeMember(req: Request, res: Response): Promise<void> {
  await memberService.removeMember(
    getProjectId(req),
    getUserId(req),
    getAuthenticatedUserId(req),
  )

  sendSuccess(res, 200, 'Membro removido com sucesso', null)
}
