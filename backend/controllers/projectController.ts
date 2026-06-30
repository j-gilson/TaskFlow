import type { Request, Response } from 'express'

import { sendSuccess } from '../lib/responses'
import { AppError } from '../middleware/errorHandler'
import { ProjectService } from '../services/projectService'

const projectService = new ProjectService()

function getAuthenticatedUserId(req: Request): string {
  if (!req.user?.id) {
    throw new AppError(401, 'UNAUTHORIZED', 'Token inválido ou ausente')
  }

  return req.user.id
}

function getProjectId(req: Request): string {
  const projectId = req.params.id

  if (!projectId || Array.isArray(projectId)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Projeto inválido')
  }

  return projectId
}

export async function listProjects(req: Request, res: Response): Promise<void> {
  const projects = await projectService.listProjects(getAuthenticatedUserId(req))
  sendSuccess(res, 200, 'Projetos listados com sucesso', projects)
}

export async function getProject(req: Request, res: Response): Promise<void> {
  const project = await projectService.getProject(
    getProjectId(req),
    getAuthenticatedUserId(req),
  )
  sendSuccess(res, 200, 'Projeto encontrado', project)
}

export async function createProject(req: Request, res: Response): Promise<void> {
  const project = await projectService.createProject(
    req.body as { name: string; description?: string | null },
    getAuthenticatedUserId(req),
  )
  sendSuccess(res, 201, 'Projeto criado com sucesso', project)
}

export async function updateProject(req: Request, res: Response): Promise<void> {
  const project = await projectService.updateProject(
    getProjectId(req),
    req.body as { name?: string; description?: string | null },
    getAuthenticatedUserId(req),
  )
  sendSuccess(res, 200, 'Projeto atualizado com sucesso', project)
}

export async function deleteProject(req: Request, res: Response): Promise<void> {
  await projectService.deleteProject(getProjectId(req), getAuthenticatedUserId(req))
  sendSuccess(res, 200, 'Projeto excluído com sucesso', null)
}
