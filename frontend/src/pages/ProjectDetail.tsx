import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import type { Project } from '../types/domain'
import type { TaskPriority } from '../types/domain'
import type {
  TaskListItem,
  TaskDetail,
} from '../services/taskService'
import type { ProjectMemberView } from '../services/memberService'
import { useAuth } from '../hooks/useAuth'
import * as projectService from '../services/projectService'
import * as taskService from '../services/taskService'
import * as memberService from '../services/memberService'
import KanbanBoard from '../components/KanbanBoard'
import MemberList from '../components/MemberList'
import TaskModal from '../components/TaskModal'
import AddMemberModal from '../components/AddMemberModal'
import ConfirmDialog from '../components/ConfirmDialog'

export default function ProjectDetail() {
  const { id: projectId } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [project, setProject] = useState<Project | null>(null)
  const [tasks, setTasks] = useState<TaskListItem[]>([])
  const [members, setMembers] = useState<ProjectMemberView[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [memberModalOpen, setMemberModalOpen] = useState(false)
  const [addingMember, setAddingMember] = useState(false)

  const [taskModalOpen, setTaskModalOpen] = useState(false)
  const [taskModalMode, setTaskModalMode] = useState<'create' | 'edit'>('create')
  const [editingTask, setEditingTask] = useState<TaskListItem | TaskDetail | null>(null)
  const [savingTask, setSavingTask] = useState(false)

  const [deletingTask, setDeletingTask] = useState<TaskListItem | null>(null)
  const [deletingTaskLoading, setDeletingTaskLoading] = useState(false)

  const [removingMember, setRemovingMember] = useState<ProjectMemberView | null>(null)
  const [removingMemberLoading, setRemovingMemberLoading] = useState(false)

  const loadData = useCallback(async () => {
    if (!projectId) return
    setLoading(true)
    setError(null)
    try {
      const [projectData, tasksData, membersData] = await Promise.all([
        projectService.getProject(projectId),
        taskService.listTasks(projectId),
        memberService.listMembers(projectId),
      ])
      setProject(projectData)
      setTasks(tasksData)
      setMembers(membersData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar projeto')
    } finally {
      setLoading(false)
    }
  }, [projectId])

  useEffect(() => {
    loadData()
  }, [loadData])

  const membership = members.find((m) => m.user_id === user?.id)
  const isOwner = membership?.role === 'owner'

  async function handleAddMember(email: string) {
    if (!projectId) return
    setAddingMember(true)
    try {
      await memberService.addMember(projectId, email)
      setMemberModalOpen(false)
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao adicionar membro')
    } finally {
      setAddingMember(false)
    }
  }

  async function handleRemoveMember(member: ProjectMemberView) {
    if (!projectId) return
    setRemovingMemberLoading(true)
    try {
      await memberService.removeMember(projectId, member.user_id)
      setRemovingMember(null)
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao remover membro')
    } finally {
      setRemovingMemberLoading(false)
    }
  }

  function handleOpenCreateTask() {
    setTaskModalMode('create')
    setEditingTask(null)
    setTaskModalOpen(true)
  }

  function handleOpenEditTask(task: TaskListItem | TaskDetail) {
    setTaskModalMode('edit')
    setEditingTask(task)
    setTaskModalOpen(true)
  }

  async function handleSaveTask(data: {
    title: string
    description: string | null
    priority: TaskPriority
    assigned_to: string | null
  }) {
    if (!projectId) return
    setSavingTask(true)
    try {
      if (taskModalMode === 'create') {
        await taskService.createTask(projectId, data)
      } else if (editingTask) {
        await taskService.updateTask(editingTask.id, data)
      }
      setTaskModalOpen(false)
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar tarefa')
    } finally {
      setSavingTask(false)
    }
  }

  async function handleDeleteTask() {
    if (!deletingTask) return
    setDeletingTaskLoading(true)
    try {
      await taskService.deleteTask(deletingTask.id)
      setDeletingTask(null)
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir tarefa')
    } finally {
      setDeletingTaskLoading(false)
    }
  }

  async function handleStatusChange(taskId: string, status: string) {
    try {
      await taskService.updateTask(taskId, {
        status: status as 'todo' | 'in_progress' | 'done',
      })
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao alterar status')
    }
  }

  const canEditRestricted =
    taskModalMode === 'create' ||
    isOwner ||
    (editingTask && (editingTask as TaskDetail).created_by
      ? (editingTask as TaskDetail).created_by.id === user?.id
      : (editingTask as TaskListItem).created_by === user?.id)

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-500">Carregando...</p>
      </div>
    )
  }

  if (error && !project) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 gap-4">
        <p className="text-red-600">{error}</p>
        <button
          onClick={() => navigate('/dashboard')}
          className="text-sm font-medium text-blue-600 hover:text-blue-500"
        >
          Voltar ao Dashboard
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/dashboard')}
              className="text-sm text-slate-500 hover:text-slate-700"
            >
              &larr; Voltar
            </button>
            <h1 className="text-xl font-bold text-slate-900">
              {project?.name ?? 'Projeto'}
            </h1>
          </div>
          <span className="text-sm text-slate-500">{user?.email}</span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
            <button onClick={() => setError(null)} className="ml-2 font-medium underline">
              Fechar
            </button>
          </div>
        )}

        {project?.description && (
          <p className="mb-6 text-sm text-slate-500">{project.description}</p>
        )}

        <div className="mb-8">
          <MemberList
            members={members}
            isOwner={isOwner}
            currentUserId={user?.id ?? ''}
            onRemove={(m) => setRemovingMember(m)}
            onAdd={() => setMemberModalOpen(true)}
          />
        </div>

        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Tarefas</h2>
            <button
              onClick={handleOpenCreateTask}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Nova Tarefa
            </button>
          </div>

          <KanbanBoard
            tasks={tasks}
            isOwner={isOwner}
            currentUserId={user?.id ?? ''}
            onEditTask={handleOpenEditTask}
            onDeleteTask={(t) => setDeletingTask(t)}
            onStatusChange={handleStatusChange}
          />
        </section>
      </main>

      <AddMemberModal
        open={memberModalOpen}
        onSave={handleAddMember}
        onClose={() => setMemberModalOpen(false)}
        loading={addingMember}
      />

      <TaskModal
        open={taskModalOpen}
        mode={taskModalMode}
        members={members}
        initialTitle={
          editingTask ? (editingTask as TaskDetail).title ?? (editingTask as TaskListItem).title : ''
        }
        initialDescription={
          editingTask ? (editingTask as TaskDetail).description ?? null : null
        }
        initialPriority={
          editingTask ? (editingTask as TaskDetail).priority ?? 'medium' : 'medium'
        }
        initialAssignedTo={
          editingTask
            ? (editingTask as TaskDetail).assigned_to?.id ??
              (editingTask as TaskListItem).assigned_to?.id ??
              null
            : null
        }
        canEditRestricted={canEditRestricted}
        onSave={handleSaveTask}
        onClose={() => setTaskModalOpen(false)}
        loading={savingTask}
      />

      <ConfirmDialog
        open={!!deletingTask}
        title="Excluir Tarefa"
        onConfirm={handleDeleteTask}
        onCancel={() => setDeletingTask(null)}
        confirmLabel="Excluir"
        loading={deletingTaskLoading}
      >
        <p>
          Tem certeza que deseja excluir <strong>{deletingTask?.title}</strong>?
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={!!removingMember}
        title="Remover Membro"
        onConfirm={() => removingMember && handleRemoveMember(removingMember)}
        onCancel={() => setRemovingMember(null)}
        confirmLabel="Remover"
        loading={removingMemberLoading}
      >
        <p>
          Tem certeza que deseja remover <strong>{removingMember?.name}</strong> do projeto?
        </p>
      </ConfirmDialog>
    </div>
  )
}
