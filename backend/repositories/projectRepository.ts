import { getSupabaseAdminClient } from '../lib/supabaseAdmin'
import type { MemberRole, Project, ProjectMember } from '../types/database'

export interface ProjectListItem {
  id: string
  name: string
  description: string | null
  owner_id: string
  role: MemberRole
  created_at: string
}

export interface CreateProjectData {
  name: string
  description: string | null
  owner_id: string
}

export interface UpdateProjectData {
  name?: string
  description?: string | null
}

type MembershipSummary = Pick<ProjectMember, 'project_id' | 'role'>

const PROJECT_COLUMNS =
  'id, name, description, owner_id, created_at, updated_at, deleted_at'

export class ProjectRepository {
  async listForUser(userId: string): Promise<ProjectListItem[]> {
    const supabaseAdmin = getSupabaseAdminClient()

    const { data: memberships, error: membershipError } = await supabaseAdmin
      .from('project_members')
      .select('project_id, role')
      .eq('user_id', userId)
      .is('deleted_at', null)

    if (membershipError) {
      throw membershipError
    }

    const activeMemberships = (memberships ?? []) as MembershipSummary[]
    const projectIds = activeMemberships.map((membership) => membership.project_id)

    if (projectIds.length === 0) {
      return []
    }

    const { data: projects, error: projectError } = await supabaseAdmin
      .from('projects')
      .select('id, name, description, owner_id, created_at')
      .in('id', projectIds)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (projectError) {
      throw projectError
    }

    const roleByProjectId = new Map(
      activeMemberships.map((membership) => [
        membership.project_id,
        membership.role,
      ]),
    )

    return ((projects ?? []) as Omit<ProjectListItem, 'role'>[]).map(
      (project) => ({
        ...project,
        role: roleByProjectId.get(project.id) ?? 'member',
      }),
    )
  }

  async findActiveById(projectId: string): Promise<Project | null> {
    const supabaseAdmin = getSupabaseAdminClient()

    const { data, error } = await supabaseAdmin
      .from('projects')
      .select(PROJECT_COLUMNS)
      .eq('id', projectId)
      .is('deleted_at', null)
      .maybeSingle()

    if (error) {
      throw error
    }

    return data as Project | null
  }

  async findActiveMembership(
    projectId: string,
    userId: string,
  ): Promise<ProjectMember | null> {
    const supabaseAdmin = getSupabaseAdminClient()

    const { data, error } = await supabaseAdmin
      .from('project_members')
      .select('id, project_id, user_id, role, created_at, deleted_at')
      .eq('project_id', projectId)
      .eq('user_id', userId)
      .is('deleted_at', null)
      .maybeSingle()

    if (error) {
      throw error
    }

    return data as ProjectMember | null
  }

  async create(data: CreateProjectData): Promise<Project> {
    const supabaseAdmin = getSupabaseAdminClient()

    const { data: project, error: projectError } = await supabaseAdmin
      .from('projects')
      .insert(data)
      .select(PROJECT_COLUMNS)
      .single()

    if (projectError) {
      throw projectError
    }

    const createdProject = project as Project

    const { error: memberError } = await supabaseAdmin
      .from('project_members')
      .insert({
        project_id: createdProject.id,
        user_id: data.owner_id,
        role: 'owner',
      })

    if (memberError) {
      throw memberError
    }

    return createdProject
  }

  async update(projectId: string, data: UpdateProjectData): Promise<Project> {
    const supabaseAdmin = getSupabaseAdminClient()

    const { data: project, error } = await supabaseAdmin
      .from('projects')
      .update({
        ...data,
        updated_at: new Date().toISOString(),
      })
      .eq('id', projectId)
      .is('deleted_at', null)
      .select(PROJECT_COLUMNS)
      .single()

    if (error) {
      throw error
    }

    return project as Project
  }

  async softDelete(projectId: string): Promise<void> {
    const supabaseAdmin = getSupabaseAdminClient()

    const { error } = await supabaseAdmin
      .from('projects')
      .update({
        deleted_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', projectId)
      .is('deleted_at', null)

    if (error) {
      throw error
    }
  }
}
