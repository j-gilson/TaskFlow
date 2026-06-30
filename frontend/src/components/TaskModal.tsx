import { useState, useEffect, type FormEvent } from 'react'
import type { TaskPriority } from '../types/domain'
import type { ProjectMemberView } from '../services/memberService'

interface TaskModalProps {
  open: boolean
  mode: 'create' | 'edit'
  members: ProjectMemberView[]
  initialTitle?: string
  initialDescription?: string | null
  initialPriority?: TaskPriority
  initialAssignedTo?: string | null
  canEditRestricted?: boolean
  onSave: (data: {
    title: string
    description: string | null
    priority: TaskPriority
    assigned_to: string | null
  }) => void
  onClose: () => void
  loading?: boolean
}

export default function TaskModal({
  open,
  mode,
  members,
  initialTitle = '',
  initialDescription = '',
  initialPriority = 'medium',
  initialAssignedTo = null,
  canEditRestricted = true,
  onSave,
  onClose,
  loading = false,
}: TaskModalProps) {
  const [title, setTitle] = useState(initialTitle)
  const [description, setDescription] = useState(initialDescription ?? '')
  const [priority, setPriority] = useState<TaskPriority>(initialPriority)
  const [assignedTo, setAssignedTo] = useState(initialAssignedTo ?? '')

  useEffect(() => {
    setTitle(initialTitle)
    setDescription(initialDescription ?? '')
    setPriority(initialPriority)
    setAssignedTo(initialAssignedTo ?? '')
  }, [initialTitle, initialDescription, initialPriority, initialAssignedTo, open])

  if (!open) return null

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    onSave({
      title: title.trim(),
      description: description.trim() || null,
      priority,
      assigned_to: assignedTo || null,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-slate-900">
          {mode === 'create' ? 'Nova Tarefa' : 'Editar Tarefa'}
        </h2>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="task-title" className="block text-sm font-medium text-slate-700">
              Título
            </label>
            <input
              id="task-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={!canEditRestricted}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
              placeholder="Título da tarefa"
            />
          </div>

          <div>
            <label htmlFor="task-desc" className="block text-sm font-medium text-slate-700">
              Descrição
            </label>
            <textarea
              id="task-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={!canEditRestricted}
              className="mt-1 block w-full resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
              placeholder="Descrição opcional"
            />
          </div>

          <div>
            <label htmlFor="task-priority" className="block text-sm font-medium text-slate-700">
              Prioridade
            </label>
            <select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              disabled={!canEditRestricted}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
            >
              <option value="low">Baixa</option>
              <option value="medium">Média</option>
              <option value="high">Alta</option>
            </select>
          </div>

          <div>
            <label htmlFor="task-assignee" className="block text-sm font-medium text-slate-700">
              Responsável
            </label>
            <select
              id="task-assignee"
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="">Sem responsável</option>
              {members.map((m) => (
                <option key={m.user_id} value={m.user_id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || !title.trim()}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? 'Salvando...'
                : mode === 'create'
                  ? 'Criar'
                  : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
