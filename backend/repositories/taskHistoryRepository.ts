import { getSupabaseAdminClient } from '../lib/supabaseAdmin'
import type { Profile, TaskHistory, TaskStatus } from '../types/database'
import type { ProfileSummary } from './taskRepository'

export interface CreateTaskHistoryData {
  task_id: string
  changed_by: string
  old_status: TaskStatus | null
  new_status: TaskStatus
}

export interface TaskHistoryView {
  id: string
  old_status: TaskStatus | null
  new_status: TaskStatus
  changed_by: ProfileSummary
  changed_at: string
}

const HISTORY_COLUMNS =
  'id, task_id, changed_by, old_status, new_status, changed_at'

export class TaskHistoryRepository {
  async insert(data: CreateTaskHistoryData): Promise<TaskHistory> {
    const supabaseAdmin = getSupabaseAdminClient()

    const { data: history, error } = await supabaseAdmin
      .from('task_history')
      .insert(data)
      .select(HISTORY_COLUMNS)
      .single()

    if (error) {
      throw error
    }

    return history as TaskHistory
  }

  async listByTask(taskId: string): Promise<TaskHistoryView[]> {
    const supabaseAdmin = getSupabaseAdminClient()

    const { data, error } = await supabaseAdmin
      .from('task_history')
      .select(HISTORY_COLUMNS)
      .eq('task_id', taskId)
      .order('changed_at', { ascending: false })

    if (error) {
      throw error
    }

    const historyItems = (data ?? []) as TaskHistory[]
    const changerIds = Array.from(
      new Set(historyItems.map((history) => history.changed_by)),
    )

    if (changerIds.length === 0) {
      return []
    }

    const { data: profiles, error: profilesError } = await supabaseAdmin
      .from('profiles')
      .select('id, name, created_at, updated_at, deleted_at')
      .in('id', changerIds)
      .is('deleted_at', null)

    if (profilesError) {
      throw profilesError
    }

    const profileById = new Map(
      ((profiles ?? []) as Profile[]).map((profile) => [
        profile.id,
        {
          id: profile.id,
          name: profile.name,
        },
      ]),
    )

    return historyItems.map((history) => ({
      id: history.id,
      old_status: history.old_status,
      new_status: history.new_status,
      changed_by: profileById.get(history.changed_by) ?? {
        id: history.changed_by,
        name: '',
      },
      changed_at: history.changed_at,
    }))
  }
}
