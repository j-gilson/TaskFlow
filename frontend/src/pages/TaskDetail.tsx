import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import type { TaskPriority } from '../types/domain'
import type {
  TaskDetail as TaskDetailType,
  TaskHistoryView,
} from '../services/taskService'
import type { ProjectMemberView } from '../services/memberService'
import { useAuth } from '../hooks/useAuth'
import * as taskService from '../services/taskService'
import * as memberService from '../services/memberService'
import * as projectService from '../services/projectService'
import TaskModal from '../components/TaskModal'
import ConfirmDialog from '../components/ConfirmDialog'

const STATUS_LABELS: Record<string, string> = {
  todo: 'A fazer',
  in_progress: 'Em andamento',
  done: 'Concluído',
}

const PRIORITY_LABELS: Record<string, string> = {
  low: 'Baixa',
  medium: 'Média',
  high: 'Alta',
}

const PRIORITY_STYLES: Record<string, string> = {
  low: 'bg-slate-100 text-slate-600',
  medium: 'bg-yellow-100 text-yellow-700',
  high: 'bg-red-100 text-red-700',
}

export default function TaskDetail() {
  const { id: projectId, taskId } = useParams<{
    id: string
    taskId: string
  }>()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [task, setTask] = useState<TaskDetailType | null>(null)
  const [history, setHistory] = useState<TaskHistoryView[]>([])
  const [members, setMembers] = useState<ProjectMemberView[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [projectName, setProjectName] = useState('')
  const [isOwner, setIsOwner] = useState(false)

  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const loadData = useCallback(async () => {
    if (!taskId || !projectId) return
    setLoading(true)
    setError(null)
    try {
      const [taskData, historyData, membersData, projectData] =
        await Promise.all([
          taskService.getTask(taskId),
          taskService.listTaskHistory(taskId),
          memberService.listMembers(projectId),
          projectService.getProject(projectId),
        ])
      setTask(taskData)
      setHistory(historyData)
      setMembers(membersData)

      const membership = membersData.find((m) => m.user_id === user?.id)
      setIsOwner(membership?.role === 'owner')
      setProjectName(projectData.name)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar tarefa')
    } finally {
      setLoading(false)
    }
  }, [taskId, projectId, user?.id])

  useEffect(() => {
    loadData()
  }, [loadData])

  const canEditRestricted =
    isOwner || task?.created_by.id === user?.id

  async function handleSave(data: {
    title: string
    description: string | null
    priority: TaskPriority
    assigned_to: string | null
  }) {
    if (!taskId) return
    setSaving(true)
    try {
      await taskService.updateTask(taskId, data)
      setModalOpen(false)
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar tarefa')
    } finally {
      setSaving(false)
    }
  }

  async function handleStatusChange(status: string) {
    if (!taskId) return
    try {
      await taskService.updateTask(taskId, {
        status: status as 'todo' | 'in_progress' | 'done',
      })
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao alterar status')
    }
  }

  async function handleAssigneeChange(
    e: React.ChangeEvent<HTMLSelectElement>,
  ) {
    if (!taskId) return
    const assignedTo = e.target.value || null
    try {
      await taskService.updateTask(taskId, { assigned_to: assignedTo })
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao alterar responsável')
    }
  }

  async function handleDelete() {
    if (!taskId) return
    setDeleting(true)
    try {
      await taskService.deleteTask(taskId)
      navigate(`/projects/${projectId}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir tarefa')
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-500">Carregando...</p>
      </div>
    )
  }

  if (error && !task) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50">
        <p className="text-red-600">{error}</p>
        <button
          onClick={() => navigate(`/projects/${projectId}`)}
          className="text-sm font-medium text-blue-600 hover:text-blue-500"
        >
          Voltar ao projeto
        </button>
      </div>
    )
  }

  if (!task) return null

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(`/projects/${projectId}`)}
              className="text-sm text-slate-500 hover:text-slate-700"
            >
              &larr; {projectName}
            </button>
            <h1 className="text-xl font-bold text-slate-900">Detalhe da Tarefa</h1>
          </div>
          <span className="text-sm text-slate-500">{user?.email}</span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-8">
        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
            <button
              onClick={() => setError(null)}
              className="ml-2 font-medium underline"
            >
              Fechar
            </button>
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-slate-900">{task.title}</h2>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${PRIORITY_STYLES[task.priority] ?? PRIORITY_STYLES.medium}`}
                >
                  {PRIORITY_LABELS[task.priority] ?? task.priority}
                </span>
                <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700">
                  {STATUS_LABELS[task.status] ?? task.status}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 gap-2">
              <button
                onClick={() => setModalOpen(true)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Editar
              </button>
              {canEditRestricted && (
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50"
                >
                  Excluir
                </button>
              )}
            </div>
          </div>

          {task.description && (
            <div className="mt-6">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                Descrição
              </h3>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">
                {task.description}
              </p>
            </div>
          )}

          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                Criador
              </h3>
              <p className="mt-1 text-sm text-slate-900">
                {task.created_by.name}
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                Responsável
              </h3>
              {task.assigned_to ? (
                <p className="mt-1 text-sm text-slate-900">
                  {task.assigned_to.name}
                </p>
              ) : (
                <p className="mt-1 text-sm text-slate-400">Não atribuído</p>
              )}
            </div>

            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                Criada em
              </h3>
              <p className="mt-1 text-sm text-slate-900">
                {new Date(task.created_at).toLocaleDateString('pt-BR', {
                  day: '2-digit',
                  month: 'long',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                Atualizada em
              </h3>
              <p className="mt-1 text-sm text-slate-900">
                {new Date(task.updated_at).toLocaleDateString('pt-BR', {
                  day: '2-digit',
                  month: 'long',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          </div>

          <div className="mt-6 border-t border-slate-200 pt-6">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Ações
            </h3>
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <label className="text-sm text-slate-600">Status:</label>
                <select
                  value={task.status}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                >
                  <option value="todo">A fazer</option>
                  <option value="in_progress">Em andamento</option>
                  <option value="done">Concluído</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-sm text-slate-600">Responsável:</label>
                <select
                  value={task.assigned_to?.id ?? ''}
                  onChange={handleAssigneeChange}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                >
                  <option value="">Sem responsável</option>
                  {members.map((m) => (
                    <option key={m.user_id} value={m.user_id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        <section className="mt-8">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">
            Histórico de Mudanças
          </h2>

          {history.length === 0 ? (
            <p className="text-sm text-slate-400">
              Nenhuma mudança de status registrada.
            </p>
          ) : (
            <div className="space-y-3">
              {history.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-3"
                >
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-medium text-slate-900">
                      {entry.changed_by.name}
                    </span>
                    <span className="text-slate-400">alterou de</span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                      {STATUS_LABELS[entry.old_status ?? ''] ?? entry.old_status ?? 'N/A'}
                    </span>
                    <span className="text-slate-400">para</span>
                    <span className="rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                      {STATUS_LABELS[entry.new_status] ?? entry.new_status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {new Date(entry.changed_at).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <TaskModal
        open={modalOpen}
        mode="edit"
        members={members}
        initialTitle={task.title}
        initialDescription={task.description}
        initialPriority={task.priority}
        initialAssignedTo={task.assigned_to?.id ?? null}
        canEditRestricted={canEditRestricted}
        onSave={handleSave}
        onClose={() => setModalOpen(false)}
        loading={saving}
      />

      <ConfirmDialog
        open={showDeleteConfirm}
        title="Excluir Tarefa"
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteConfirm(false)}
        confirmLabel="Excluir"
        loading={deleting}
      >
        <p>
          Tem certeza que deseja excluir <strong>{task.title}</strong>?
          Esta ação não pode ser desfeita.
        </p>
      </ConfirmDialog>
    </div>
  )
}
