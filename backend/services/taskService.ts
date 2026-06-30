import { AppError } from '../middleware/errorHandler'
import { ProjectRepository } from '../repositories/projectRepository'
import { TaskHistoryRepository } from '../repositories/taskHistoryRepository'
import type { TaskHistoryView } from '../repositories/taskHistoryRepository'
import { TaskRepository } from '../repositories/taskRepository'
import type {
  CreateTaskData,
  TaskDetail,
  TaskListFilters,
  TaskListItem,
  UpdateTaskData,
} from '../repositories/taskRepository'
import type {
  Project,
  ProjectMember,
  Task,
  TaskPriority,
  TaskStatus,
} from '../types/database'

export interface CreateTaskInput {
  title: string
  description?: string | null
  priority?: TaskPriority
  assigned_to?: string | null
}

export interface UpdateTaskInput {
  title?: string
  description?: string | null
  status?: TaskStatus
  priority?: TaskPriority
  assigned_to?: string | null
}

export class TaskService {
  constructor(
    private readonly taskRepository = new TaskRepository(),
    private readonly taskHistoryRepository = new TaskHistoryRepository(),
    private readonly projectRepository = new ProjectRepository(),
  ) {}

  async listTasks(
    projectId: string,
    requesterId: string,
    filters: TaskListFilters,
  ): Promise<TaskListItem[]> {
    await this.ensureMember(projectId, requesterId)
    return this.taskRepository.listByProject(projectId, filters)
  }

  async getTask(taskId: string, requesterId: string): Promise<TaskDetail> {
    const task = await this.getActiveTask(taskId)
    await this.ensureMember(task.project_id, requesterId)

    const detail = await this.taskRepository.findDetailById(taskId)

    if (!detail) {
      throw new AppError(404, 'TASK_NOT_FOUND', 'Tarefa não encontrada')
    }

    return detail
  }

  async createTask(
    projectId: string,
    input: CreateTaskInput,
    requesterId: string,
  ): Promise<Task> {
    await this.ensureMember(projectId, requesterId)

    const assignedTo = normalizeNullableString(input.assigned_to)

    if (assignedTo) {
      await this.ensureAssignee(projectId, assignedTo)
    }

    const data: CreateTaskData = {
      project_id: projectId,
      title: input.title.trim(),
      description: normalizeNullableString(input.description),
      priority: input.priority ?? 'medium',
      assigned_to: assignedTo,
      created_by: requesterId,
    }

    return this.taskRepository.create(data)
  }

  async updateTask(
    taskId: string,
    input: UpdateTaskInput,
    requesterId: string,
  ): Promise<Task> {
    const task = await this.getActiveTask(taskId)
    const { project, membership } = await this.ensureMember(
      task.project_id,
      requesterId,
    )

    const isOwnerOrCreator =
      membership.role === 'owner' ||
      project.owner_id === requesterId ||
      task.created_by === requesterId

    const hasRestrictedChange =
      input.title !== undefined ||
      input.description !== undefined ||
      input.priority !== undefined

    if (hasRestrictedChange && !isOwnerOrCreator) {
      throw new AppError(
        403,
        'FIELD_NOT_ALLOWED',
        'Apenas o criador ou owner podem editar título, descrição ou prioridade',
      )
    }

    const assignedTo =
      input.assigned_to === undefined
        ? undefined
        : normalizeNullableString(input.assigned_to)

    if (assignedTo) {
      await this.ensureAssignee(task.project_id, assignedTo)
    }

    const updateData = removeUndefinedFields({
      title: input.title?.trim(),
      description:
        input.description === undefined
          ? undefined
          : normalizeNullableString(input.description),
      status: input.status,
      priority: input.priority,
      assigned_to: assignedTo,
    })

    if (input.status && input.status !== task.status) {
      await this.taskHistoryRepository.insert({
        task_id: task.id,
        changed_by: requesterId,
        old_status: task.status,
        new_status: input.status,
      })
    }

    return this.taskRepository.update(taskId, updateData)
  }

  async deleteTask(taskId: string, requesterId: string): Promise<void> {
    const task = await this.getActiveTask(taskId)
    const { project, membership } = await this.ensureMember(
      task.project_id,
      requesterId,
    )

    const canDelete =
      task.created_by === requesterId ||
      membership.role === 'owner' ||
      project.owner_id === requesterId

    if (!canDelete) {
      throw new AppError(
        403,
        'FORBIDDEN',
        'Apenas o criador da tarefa ou o owner do projeto podem excluí-la',
      )
    }

    await this.taskRepository.softDelete(taskId)
  }

  async listHistory(
    taskId: string,
    requesterId: string,
  ): Promise<TaskHistoryView[]> {
    const task = await this.getActiveTask(taskId)
    await this.ensureMember(task.project_id, requesterId)
    return this.taskHistoryRepository.listByTask(taskId)
  }

  private async getActiveTask(taskId: string): Promise<Task> {
    const task = await this.taskRepository.findActiveById(taskId)

    if (!task) {
      throw new AppError(404, 'TASK_NOT_FOUND', 'Tarefa não encontrada')
    }

    return task
  }

  private async ensureMember(
    projectId: string,
    userId: string,
  ): Promise<{ project: Project; membership: ProjectMember }> {
    const project = await this.projectRepository.findActiveById(projectId)

    if (!project) {
      throw new AppError(404, 'PROJECT_NOT_FOUND', 'Projeto não encontrado')
    }

    const membership = await this.projectRepository.findActiveMembership(
      projectId,
      userId,
    )

    if (!membership) {
      throw new AppError(
        403,
        'NOT_A_MEMBER',
        'Você não tem acesso a este projeto',
      )
    }

    return { project, membership }
  }

  private async ensureAssignee(
    projectId: string,
    userId: string,
  ): Promise<void> {
    const membership = await this.projectRepository.findActiveMembership(
      projectId,
      userId,
    )

    if (!membership) {
      throw new AppError(
        400,
        'INVALID_ASSIGNEE',
        'O usuário atribuído não é membro deste projeto',
      )
    }
  }
}

function normalizeNullableString(value: string | null | undefined): string | null {
  if (value === undefined || value === null) {
    return null
  }

  const trimmedValue = value.trim()
  return trimmedValue.length > 0 ? trimmedValue : null
}

function removeUndefinedFields(data: UpdateTaskData): UpdateTaskData {
  return Object.fromEntries(
    Object.entries(data).filter(([, value]) => value !== undefined),
  ) as UpdateTaskData
}
