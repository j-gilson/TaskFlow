import { AppError } from '../middleware/errorHandler'
import { MemberRepository } from '../repositories/memberRepository'
import type { ProjectMemberView } from '../repositories/memberRepository'
import { ProjectRepository } from '../repositories/projectRepository'

export class MemberService {
  constructor(
    private readonly memberRepository = new MemberRepository(),
    private readonly projectRepository = new ProjectRepository(),
  ) {}

  async listMembers(
    projectId: string,
    requesterId: string,
  ): Promise<ProjectMemberView[]> {
    await this.ensureMember(projectId, requesterId)
    return this.memberRepository.listActiveMembers(projectId)
  }

  async addMember(
    projectId: string,
    email: string,
    requesterId: string,
  ): Promise<ProjectMemberView> {
    await this.ensureOwner(projectId, requesterId)

    const user = await this.memberRepository.findUserByEmail(email)

    if (!user?.id) {
      throw new AppError(
        404,
        'USER_NOT_FOUND',
        'Nenhum usuário encontrado com este email',
      )
    }

    const profile = await this.memberRepository.findProfile(user.id)

    if (!profile) {
      throw new AppError(
        404,
        'USER_NOT_FOUND',
        'Nenhum usuário encontrado com este email',
      )
    }

    const existingMembership =
      await this.memberRepository.findMembershipIncludingRemoved(
        projectId,
        user.id,
      )

    if (existingMembership?.deleted_at === null) {
      throw new AppError(
        400,
        'ALREADY_MEMBER',
        'Este usuário já é membro do projeto',
      )
    }

    const membership = existingMembership
      ? await this.memberRepository.restoreMember(existingMembership.id)
      : await this.memberRepository.createMember(projectId, user.id)

    return {
      user_id: membership.user_id,
      name: profile.name,
      role: membership.role,
    }
  }

  async removeMember(
    projectId: string,
    userIdToRemove: string,
    requesterId: string,
  ): Promise<void> {
    const project = await this.ensureOwner(projectId, requesterId)

    if (project.owner_id === userIdToRemove) {
      throw new AppError(
        400,
        'CANNOT_REMOVE_OWNER',
        'O criador do projeto não pode ser removido',
      )
    }

    const membership = await this.projectRepository.findActiveMembership(
      projectId,
      userIdToRemove,
    )

    if (!membership) {
      throw new AppError(404, 'MEMBER_NOT_FOUND', 'Membro não encontrado')
    }

    if (membership.role === 'owner') {
      throw new AppError(
        400,
        'CANNOT_REMOVE_OWNER',
        'O criador do projeto não pode ser removido',
      )
    }

    await this.memberRepository.softDeleteMember(membership.id)
    await this.memberRepository.clearAssignedTasks(projectId, userIdToRemove)
  }

  private async ensureMember(projectId: string, userId: string): Promise<void> {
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
  }

  private async ensureOwner(projectId: string, userId: string) {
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
        'Apenas o criador do projeto pode gerenciar membros',
      )
    }

    return project
  }
}
