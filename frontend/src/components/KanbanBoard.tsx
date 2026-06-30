import type { TaskListItem } from '../services/taskService'
import TaskCard from './TaskCard'

interface KanbanBoardProps {
  tasks: TaskListItem[]
  isOwner: boolean
  currentUserId: string
  onEditTask: (task: TaskListItem) => void
  onDeleteTask: (task: TaskListItem) => void
  onStatusChange: (taskId: string, status: string) => void
}

const COLUMNS = [
  { key: 'todo', label: 'A fazer' },
  { key: 'in_progress', label: 'Em andamento' },
  { key: 'done', label: 'Concluído' },
] as const

export default function KanbanBoard({
  tasks,
  isOwner,
  currentUserId,
  onEditTask,
  onDeleteTask,
  onStatusChange,
}: KanbanBoardProps) {
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {COLUMNS.map((col) => {
        const columnTasks = tasks.filter((t) => t.status === col.key)
        return (
          <div key={col.key} className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              {col.label}
              <span className="ml-2 font-normal text-slate-400">
                ({columnTasks.length})
              </span>
            </h3>
            <div className="flex min-h-[200px] flex-col gap-3 rounded-xl bg-slate-100 p-3">
              {columnTasks.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">
                  Nenhuma tarefa
                </p>
              ) : (
                columnTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    isOwner={isOwner}
                    currentUserId={currentUserId}
                    onEdit={() => onEditTask(task)}
                    onDelete={() => onDeleteTask(task)}
                    onStatusChange={(status) => onStatusChange(task.id, status)}
                  />
                ))
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
