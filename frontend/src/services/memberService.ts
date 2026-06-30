import type { ApiSuccessResponse } from '../types/api'
import { apiGet, apiPost, apiDelete } from './apiClient'

export interface ProjectMemberView {
  user_id: string
  name: string
  role: 'owner' | 'member'
}

export async function listMembers(
  projectId: string,
): Promise<ProjectMemberView[]> {
  const res = await apiGet<
    ApiSuccessResponse<ProjectMemberView[]>
  >(`/api/projects/${projectId}/members`)
  return res.data
}

export async function addMember(
  projectId: string,
  email: string,
): Promise<ProjectMemberView> {
  const res = await apiPost<ApiSuccessResponse<ProjectMemberView>>(
    `/api/projects/${projectId}/members`,
    { email },
  )
  return res.data
}

export async function removeMember(
  projectId: string,
  userId: string,
): Promise<void> {
  await apiDelete<ApiSuccessResponse<null>>(
    `/api/projects/${projectId}/members/${userId}`,
  )
}
