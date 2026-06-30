import { getSupabaseAdminClient } from '../lib/supabaseAdmin'
import type {
  Profile,
  Task,
  TaskPriority,
  TaskStatus,
} from '../types/database'

export interface TaskListFilters {
  status?: TaskStatus
  assigned_to?: string
}

export interface CreateTaskData {
  project_id: string
  title: string
  description: string | null
  priority: TaskPriority
  assigned_to: string | null
  created_by: string
}

export interface UpdateTaskData {
  title?: string
  description?: string | null
  status?: TaskStatus
  priority?: TaskPriority
  assigned_to?: string | null
}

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

export interface TaskDetail extends Omit<Task, 'assigned_to' | 'created_by'> {
  assigned_to: ProfileSummary | null
  created_by: ProfileSummary
}

const TASK_COLUMNS =
  'id, project_id, title, description, status, priority, assigned_to, created_by, created_at, updated_at, deleted_at'

export class TaskRepository {
  async listByProject(
    projectId: string,
    filters: TaskListFilters,
  ): Promise<TaskListItem[]> {
    const supabaseAdmin = getSupabaseAdminClient()

    let query = supabaseAdmin
      .from('tasks')
      .select(TASK_COLUMNS)
      .eq('project_id', projectId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (filters.status) {
      query = query.eq('status', filters.status)
    }

    if (filters.assigned_to) {
      query = query.eq('assigned_to', filters.assigned_to)
    }

    const { data, error } = await query

    if (error) {
      throw error
    }

    const tasks = (data ?? []) as Task[]
    const profiles = await this.getProfilesForTasks(tasks)

    return tasks.map((task) => ({
      id: task.id,
      title: task.title,
      status: task.status,
      priority: task.priority,
      assigned_to: task.assigned_to
        ? profiles.get(task.assigned_to) ?? null
        : null,
      created_by: task.created_by,
      created_at: task.created_at,
    }))
  }

  async findActiveById(taskId: string): Promise<Task | null> {
    const supabaseAdmin = getSupabaseAdminClient()

    const { data, error } = await supabaseAdmin
      .from('tasks')
      .select(TASK_COLUMNS)
      .eq('id', taskId)
      .is('deleted_at', null)
      .maybeSingle()

    if (error) {
      throw error
    }

    return data as Task | null
  }

  async findDetailById(taskId: string): Promise<TaskDetail | null> {
    const task = await this.findActiveById(taskId)

    if (!task) {
      return null
    }

    const profiles = await this.getProfilesForTasks([task])
    const creator = profiles.get(task.created_by)

    return {
      ...task,
      assigned_to: task.assigned_to
        ? profiles.get(task.assigned_to) ?? null
        : null,
      created_by: creator ?? { id: task.created_by, name: '' },
    }
  }

  async create(data: CreateTaskData): Promise<Task> {
    const supabaseAdmin = getSupabaseAdminClient()

    const { data: task, error } = await supabaseAdmin
      .from('tasks')
      .insert(data)
      .select(TASK_COLUMNS)
      .single()

    if (error) {
      throw error
    }

    return task as Task
  }

  async update(taskId: string, data: UpdateTaskData): Promise<Task> {
    const supabaseAdmin = getSupabaseAdminClient()

    const { data: task, error } = await supabaseAdmin
      .from('tasks')
      .update({
        ...data,
        updated_at: new Date().toISOString(),
      })
      .eq('id', taskId)
      .is('deleted_at', null)
      .select(TASK_COLUMNS)
      .single()

    if (error) {
      throw error
    }

    return task as Task
  }

  async softDelete(taskId: string): Promise<void> {
    const supabaseAdmin = getSupabaseAdminClient()

    const { error } = await supabaseAdmin
      .from('tasks')
      .update({
        deleted_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', taskId)
      .is('deleted_at', null)

    if (error) {
      throw error
    }
  }

  private async getProfilesForTasks(
    tasks: Task[],
  ): Promise<Map<string, ProfileSummary>> {
    const profileIds = Array.from(
      new Set(
        tasks.flatMap((task) =>
          [task.assigned_to, task.created_by].filter(
            (id): id is string => typeof id === 'string',
          ),
        ),
      ),
    )

    if (profileIds.length === 0) {
      return new Map()
    }

    const supabaseAdmin = getSupabaseAdminClient()

    const { data, error } = await supabaseAdmin
      .from('profiles')
      .select('id, name, created_at, updated_at, deleted_at')
      .in('id', profileIds)
      .is('deleted_at', null)

    if (error) {
      throw error
    }

    return new Map(
      ((data ?? []) as Profile[]).map((profile) => [
        profile.id,
        {
          id: profile.id,
          name: profile.name,
        },
      ]),
    )
  }
}
