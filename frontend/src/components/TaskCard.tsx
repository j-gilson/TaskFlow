import type { TaskListItem } from '../services/taskService'

interface TaskCardProps {
  task: TaskListItem
  isOwner: boolean
  currentUserId: string
  onEdit: () => void
  onDelete: () => void
  onStatusChange: (status: string) => void
}

const STATUS_LABELS: Record<string, string> = {
  todo: 'A fazer',
  in_progress: 'Em andamento',
  done: 'Concluído',
}

const PRIORITY_STYLES: Record<string, string> = {
  low: 'bg-slate-100 text-slate-600',
  medium: 'bg-yellow-100 text-yellow-700',
  high: 'bg-red-100 text-red-700',
}

const PRIORITY_LABELS: Record<string, string> = {
  low: 'Baixa',
  medium: 'Média',
  high: 'Alta',
}

export default function TaskCard({
  task,
  isOwner,
  currentUserId,
  onEdit,
  onDelete,
  onStatusChange,
}: TaskCardProps) {
  const canEdit = isOwner || task.created_by === currentUserId

  const nextStatus =
    task.status === 'todo'
      ? 'in_progress'
      : task.status === 'in_progress'
        ? 'done'
        : null

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-sm font-medium text-slate-900">{task.title}</h4>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${PRIORITY_STYLES[task.priority] ?? PRIORITY_STYLES.medium}`}
        >
          {PRIORITY_LABELS[task.priority] ?? task.priority}
        </span>
      </div>

      {task.assigned_to && (
        <p className="mt-2 text-xs text-slate-500">
          Responsável: {task.assigned_to.name}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {nextStatus && (
          <button
            onClick={() => onStatusChange(nextStatus)}
            className="text-xs font-medium text-blue-600 hover:text-blue-500"
          >
            Mover para {STATUS_LABELS[nextStatus]}
          </button>
        )}
        {canEdit && (
          <button
            onClick={onEdit}
            className="text-xs font-medium text-slate-500 hover:text-slate-700"
          >
            Editar
          </button>
        )}
        {canEdit && (
          <button
            onClick={onDelete}
            className="text-xs font-medium text-red-500 hover:text-red-700"
          >
            Excluir
          </button>
        )}
      </div>
    </div>
  )
}
