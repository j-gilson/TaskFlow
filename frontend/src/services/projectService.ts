import type { ApiSuccessResponse } from '../types/api'
import type { Project, ProjectListItem } from '../types/domain'
import { apiGet, apiPost, apiPut, apiDelete } from './apiClient'

export async function listProjects(): Promise<ProjectListItem[]> {
  const res = await apiGet<ApiSuccessResponse<ProjectListItem[]>>('/api/projects')
  return res.data
}

export async function getProject(id: string): Promise<Project> {
  const res = await apiGet<ApiSuccessResponse<Project>>(`/api/projects/${id}`)
  return res.data
}

export async function createProject(data: {
  name: string
  description?: string | null
}): Promise<Project> {
  const res = await apiPost<ApiSuccessResponse<Project>>('/api/projects', data)
  return res.data
}

export async function updateProject(
  id: string,
  data: { name?: string; description?: string | null },
): Promise<Project> {
  const res = await apiPut<ApiSuccessResponse<Project>>(
    `/api/projects/${id}`,
    data,
  )
  return res.data
}

export async function deleteProject(id: string): Promise<void> {
  await apiDelete<ApiSuccessResponse<null>>(`/api/projects/${id}`)
}
