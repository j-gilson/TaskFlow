import type { ApiSuccessResponse } from '../types/api'
import type { Task, TaskStatus, TaskPriority } from '../types/domain'
import { apiGet, apiPost, apiPut, apiDelete } from './apiClient'

export interface ProfileSummary {
  id: string
  name: string
}

export interface TaskListItem {
  id: string
  title: string
  status: TaskStatus
  priority: TaskPriority
  assigned_to: ProfileSummary | null
  created_by: string
  created_at: string
}

export interface TaskHistoryView {
  id: string
  old_status: TaskStatus | null
  new_status: TaskStatus
  changed_by: ProfileSummary
  changed_at: string
}

export interface TaskDetail extends Omit<Task, 'assigned_to' | 'created_by'> {
  assigned_to: ProfileSummary | null
  created_by: ProfileSummary
}

export async function listTasks(
  projectId: string,
  filters?: { status?: TaskStatus; assigned_to?: string },
): Promise<TaskListItem[]> {
  const params = new URLSearchParams()
  if (filters?.status) params.set('status', filters.status)
  if (filters?.assigned_to) params.set('assigned_to', filters.assigned_to)
  const qs = params.toString()
  const path = `/api/projects/${projectId}/tasks${qs ? `?${qs}` : ''}`
  const res = await apiGet<ApiSuccessResponse<TaskListItem[]>>(path)
  return res.data
}

export async function getTask(taskId: string): Promise<TaskDetail> {
  const res = await apiGet<ApiSuccessResponse<TaskDetail>>(
    `/api/tasks/${taskId}`,
  )
  return res.data
}

export async function createTask(
  projectId: string,
  data: {
    title: string
    description?: string | null
    priority?: TaskPriority
    assigned_to?: string | null
  },
): Promise<Task> {
  const res = await apiPost<ApiSuccessResponse<Task>>(
    `/api/projects/${projectId}/tasks`,
    data,
  )
  return res.data
}

export async function updateTask(
  taskId: string,
  data: {
    title?: string
    description?: string | null
    status?: TaskStatus
    priority?: TaskPriority
    assigned_to?: string | null
  },
): Promise<Task> {
  const res = await apiPut<ApiSuccessResponse<Task>>(
    `/api/tasks/${taskId}`,
    data,
  )
  return res.data
}

export async function deleteTask(taskId: string): Promise<void> {
  await apiDelete<ApiSuccessResponse<null>>(`/api/tasks/${taskId}`)
}

export async function listTaskHistory(
  taskId: string,
): Promise<TaskHistoryView[]> {
  const res = await apiGet<ApiSuccessResponse<TaskHistoryView[]>>(
    `/api/tasks/${taskId}/history`,
  )
  return res.data
}
