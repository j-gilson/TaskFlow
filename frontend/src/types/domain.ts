export type MemberRole = 'owner' | 'member'
export type TaskStatus = 'todo' | 'in_progress' | 'done'
export type TaskPriority = 'low' | 'medium' | 'high'

export interface Profile {
  id: string
  name: string
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface Project {
  id: string
  name: string
  description: string | null
  owner_id: string
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface ProjectListItem {
  id: string
  name: string
  description: string | null
  owner_id: string
  role: MemberRole
  created_at: string
}

export interface ProjectMember {
  id: string
  project_id: string
  user_id: string
  role: MemberRole
  created_at: string
  deleted_at: string | null
}

export interface Task {
  id: string
  project_id: string
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  assigned_to: string | null
  created_by: string
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface TaskHistory {
  id: string
  task_id: string
  changed_by: string
  old_status: TaskStatus | null
  new_status: TaskStatus
  changed_at: string
}
