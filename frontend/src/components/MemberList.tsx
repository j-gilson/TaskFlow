import type { ProjectMemberView } from '../services/memberService'

interface MemberListProps {
  members: ProjectMemberView[]
  isOwner: boolean
  currentUserId: string
  onRemove: (member: ProjectMemberView) => void
  onAdd: () => void
}

export default function MemberList({
  members,
  isOwner,
  currentUserId,
  onRemove,
  onAdd,
}: MemberListProps) {
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Membros ({members.length})
        </h3>
        {isOwner && (
          <button
            onClick={onAdd}
            className="text-sm font-medium text-blue-600 hover:text-blue-500"
          >
            + Adicionar
          </button>
        )}
      </div>

      <div className="space-y-2">
        {members.map((member) => (
          <div
            key={member.user_id}
            className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2"
          >
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-slate-900">
                {member.name}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  member.role === 'owner'
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {member.role === 'owner' ? 'owner' : 'membro'}
              </span>
            </div>
            {isOwner &&
              member.role !== 'owner' &&
              member.user_id !== currentUserId && (
                <button
                  onClick={() => onRemove(member)}
                  className="text-xs font-medium text-red-500 hover:text-red-700"
                >
                  Remover
                </button>
              )}
          </div>
        ))}
      </div>
    </div>
  )
}
