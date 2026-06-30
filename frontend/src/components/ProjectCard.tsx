import type { ProjectListItem } from '../types/domain'

interface ProjectCardProps {
  project: ProjectListItem
  onEdit: () => void
  onDelete: () => void
  onClick: () => void
}

export default function ProjectCard({
  project,
  onEdit,
  onDelete,
  onClick,
}: ProjectCardProps) {
  const isOwner = project.role === 'owner'

  return (
    <div
      onClick={onClick}
      className="cursor-pointer rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-slate-900">{project.name}</h3>
          {project.description && (
            <p className="mt-1 text-sm text-slate-500 line-clamp-2">
              {project.description}
            </p>
          )}
        </div>
        <span
          className={`ml-3 shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
            isOwner
              ? 'bg-blue-100 text-blue-700'
              : 'bg-slate-100 text-slate-600'
          }`}
        >
          {isOwner ? 'owner' : 'membro'}
        </span>
      </div>
      <p className="mt-3 text-xs text-slate-400">
        Criado em {new Date(project.created_at).toLocaleDateString('pt-BR')}
      </p>
      {isOwner && (
        <div className="mt-3 flex gap-2 border-t border-slate-100 pt-3" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={onEdit}
            className="text-sm font-medium text-blue-600 hover:text-blue-500"
          >
            Editar
          </button>
          <button
            onClick={onDelete}
            className="text-sm font-medium text-red-600 hover:text-red-500"
          >
            Excluir
          </button>
        </div>
      )}
    </div>
  )
}
