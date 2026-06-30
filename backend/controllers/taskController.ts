import type { Request, Response } from 'express'

import { sendSuccess } from '../lib/responses'
import { AppError } from '../middleware/errorHandler'
import { TaskService } from '../services/taskService'
import type { TaskPriority, TaskStatus } from '../types/database'

const taskService = new TaskService()
const VALID_STATUSES: TaskStatus[] = ['todo', 'in_progress', 'done']

function getAuthenticatedUserId(req: Request): string {
  if (!req.user?.id) {
    throw new AppError(401, 'UNAUTHORIZED', 'Token inválido ou ausente')
  }

  return req.user.id
}

function getParam(req: Request, name: string, message: string): string {
  const value = req.params[name]

  if (!value || Array.isArray(value)) {
    throw new AppError(400, 'VALIDATION_ERROR', message)
  }

  return value
}

export async function listTasks(req: Request, res: Response): Promise<void> {
  const status =
    typeof req.query.status === 'string' ? req.query.status : undefined

  if (status && !VALID_STATUSES.includes(status as TaskStatus)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Status inválido')
  }

  const tasks = await taskService.listTasks(
    getParam(req, 'projectId', 'Projeto inválido'),
    getAuthenticatedUserId(req),
    {
      status: status as TaskStatus | undefined,
      assigned_to:
        typeof req.query.assigned_to === 'string'
          ? req.query.assigned_to
          : undefined,
    },
  )

  sendSuccess(res, 200, 'Tarefas listadas com sucesso', tasks)
}

export async function getTask(req: Request, res: Response): Promise<void> {
  const task = await taskService.getTask(
    getParam(req, 'taskId', 'Tarefa inválida'),
    getAuthenticatedUserId(req),
  )

  sendSuccess(res, 200, 'Tarefa encontrada', task)
}

export async function createTask(req: Request, res: Response): Promise<void> {
  const task = await taskService.createTask(
    getParam(req, 'projectId', 'Projeto inválido'),
    req.body as {
      title: string
      description?: string | null
      priority?: TaskPriority
      assigned_to?: string | null
    },
    getAuthenticatedUserId(req),
  )

  sendSuccess(res, 201, 'Tarefa criada com sucesso', task)
}

export async function updateTask(req: Request, res: Response): Promise<void> {
  const task = await taskService.updateTask(
    getParam(req, 'taskId', 'Tarefa inválida'),
    req.body as {
      title?: string
      description?: string | null
      status?: TaskStatus
      priority?: TaskPriority
      assigned_to?: string | null
    },
    getAuthenticatedUserId(req),
  )

  sendSuccess(res, 200, 'Tarefa atualizada com sucesso', task)
}

export async function deleteTask(req: Request, res: Response): Promise<void> {
  await taskService.deleteTask(
    getParam(req, 'taskId', 'Tarefa inválida'),
    getAuthenticatedUserId(req),
  )

  sendSuccess(res, 200, 'Tarefa excluída com sucesso', null)
}

export async function listTaskHistory(
  req: Request,
  res: Response,
): Promise<void> {
  const history = await taskService.listHistory(
    getParam(req, 'taskId', 'Tarefa inválida'),
    getAuthenticatedUserId(req),
  )

  sendSuccess(res, 200, 'Histórico listado com sucesso', history)
}
