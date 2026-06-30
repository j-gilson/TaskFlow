import type { User } from '@supabase/supabase-js'

import { getSupabaseAdminClient } from '../lib/supabaseAdmin'
import type { MemberRole, Profile, ProjectMember } from '../types/database'

export interface ProjectMemberView {
  user_id: string
  name: string
  role: MemberRole
}

const MEMBER_COLUMNS = 'id, project_id, user_id, role, created_at, deleted_at'
const PROFILE_COLUMNS = 'id, name, created_at, updated_at, deleted_at'

export class MemberRepository {
  async listActiveMembers(projectId: string): Promise<ProjectMemberView[]> {
    const supabaseAdmin = getSupabaseAdminClient()

    const { data: members, error: membersError } = await supabaseAdmin
      .from('project_members')
      .select(MEMBER_COLUMNS)
      .eq('project_id', projectId)
      .is('deleted_at', null)
      .order('created_at', { ascending: true })

    if (membersError) {
      throw membersError
    }

    const activeMembers = (members ?? []) as ProjectMember[]
    const userIds = activeMembers.map((member) => member.user_id)

    if (userIds.length === 0) {
      return []
    }

    const { data: profiles, error: profilesError } = await supabaseAdmin
      .from('profiles')
      .select(PROFILE_COLUMNS)
      .in('id', userIds)
      .is('deleted_at', null)

    if (profilesError) {
      throw profilesError
    }

    const profileById = new Map(
      ((profiles ?? []) as Profile[]).map((profile) => [profile.id, profile]),
    )

    return activeMembers.map((member) => ({
      user_id: member.user_id,
      name: profileById.get(member.user_id)?.name ?? '',
      role: member.role,
    }))
  }

  async findUserByEmail(email: string): Promise<User | null> {
    const supabaseAdmin = getSupabaseAdminClient()
    const normalizedEmail = email.trim().toLowerCase()
    let page = 1

    while (page <= 20) {
      const { data, error } = await supabaseAdmin.auth.admin.listUsers({
        page,
        perPage: 100,
      })

      if (error) {
        throw error
      }

      const users = data.users
      const user = users.find(
        (candidate) => candidate.email?.toLowerCase() === normalizedEmail,
      )

      if (user) {
        return user
      }

      if (users.length < 100) {
        return null
      }

      page += 1
    }

    return null
  }

  async findProfile(userId: string): Promise<Profile | null> {
    const supabaseAdmin = getSupabaseAdminClient()

    const { data, error } = await supabaseAdmin
      .from('profiles')
      .select(PROFILE_COLUMNS)
      .eq('id', userId)
      .is('deleted_at', null)
      .maybeSingle()

    if (error) {
      throw error
    }

    return data as Profile | null
  }

  async findMembershipIncludingRemoved(
    projectId: string,
    userId: string,
  ): Promise<ProjectMember | null> {
    const supabaseAdmin = getSupabaseAdminClient()

    const { data, error } = await supabaseAdmin
      .from('project_members')
      .select(MEMBER_COLUMNS)
      .eq('project_id', projectId)
      .eq('user_id', userId)
      .maybeSingle()

    if (error) {
      throw error
    }

    return data as ProjectMember | null
  }

  async createMember(projectId: string, userId: string): Promise<ProjectMember> {
    const supabaseAdmin = getSupabaseAdminClient()

    const { data, error } = await supabaseAdmin
      .from('project_members')
      .insert({
        project_id: projectId,
        user_id: userId,
        role: 'member',
      })
      .select(MEMBER_COLUMNS)
      .single()

    if (error) {
      throw error
    }

    return data as ProjectMember
  }

  async restoreMember(membershipId: string): Promise<ProjectMember> {
    const supabaseAdmin = getSupabaseAdminClient()

    const { data, error } = await supabaseAdmin
      .from('project_members')
      .update({ deleted_at: null })
      .eq('id', membershipId)
      .select(MEMBER_COLUMNS)
      .single()

    if (error) {
      throw error
    }

    return data as ProjectMember
  }

  async softDeleteMember(membershipId: string): Promise<void> {
    const supabaseAdmin = getSupabaseAdminClient()

    const { error } = await supabaseAdmin
      .from('project_members')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', membershipId)

    if (error) {
      throw error
    }
  }

  async clearAssignedTasks(projectId: string, userId: string): Promise<void> {
    const supabaseAdmin = getSupabaseAdminClient()

    const { error } = await supabaseAdmin
      .from('tasks')
      .update({
        assigned_to: null,
        updated_at: new Date().toISOString(),
      })
      .eq('project_id', projectId)
      .eq('assigned_to', userId)
      .is('deleted_at', null)

    if (error) {
      throw error
    }
  }
}
