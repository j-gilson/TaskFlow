import { AppError } from '../middleware/errorHandler'
import {
  ProjectRepository,
  type ProjectListItem,
} from '../repositories/projectRepository'
import type { Project } from '../types/database'

export interface CreateProjectInput {
  name: string
  description?: string | null
}

export interface UpdateProjectInput {
  name?: string
  description?: string | null
}

export class ProjectService {
  constructor(private readonly projectRepository = new ProjectRepository()) {}

  async listProjects(userId: string): Promise<ProjectListItem[]> {
    return this.projectRepository.listForUser(userId)
  }

  async getProject(projectId: string, userId: string): Promise<Project> {
    const project = await this.projectRepository.findActiveById(projectId)

    if (!project) {
      throw new AppError(404, 'PROJECT_NOT_FOUND', 'Projeto não encontrado')
    }

    await this.ensureMember(projectId, userId)
    return project
  }

  async createProject(
    input: CreateProjectInput,
    userId: string,
  ): Promise<Project> {
    return this.projectRepository.create({
      name: input.name.trim(),
      description: normalizeDescription(input.description),
      owner_id: userId,
    })
  }

  async updateProject(
    projectId: string,
    input: UpdateProjectInput,
    userId: string,
  ): Promise<Project> {
    await this.ensureOwner(projectId, userId)

    return this.projectRepository.update(projectId, {
      name: input.name?.trim(),
      description:
        input.description === undefined
          ? undefined
          : normalizeDescription(input.description),
    })
  }

  async deleteProject(projectId: string, userId: string): Promise<void> {
    await this.ensureOwner(projectId, userId)
    await this.projectRepository.softDelete(projectId)
  }

  private async ensureMember(projectId: string, userId: string): Promise<void> {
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
  }

  private async ensureOwner(projectId: string, userId: string): Promise<void> {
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

    if (membership.role !== 'owner' || project.owner_id !== userId) {
      throw new AppError(
        403,
        'NOT_OWNER',
        'Apenas o criador do projeto pode realizar esta ação',
      )
    }
  }
}

function normalizeDescription(description: string | null | undefined): string | null {
  if (description === undefined || description === null) {
    return null
  }

  const trimmedDescription = description.trim()
  return trimmedDescription.length > 0 ? trimmedDescription : null
}
