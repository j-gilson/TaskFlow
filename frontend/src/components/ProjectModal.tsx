import { useState, useEffect, type FormEvent } from 'react'

interface ProjectModalProps {
  open: boolean
  mode: 'create' | 'edit'
  initialName?: string
  initialDescription?: string | null
  onSave: (data: { name: string; description: string | null }) => void
  onClose: () => void
  loading?: boolean
}

export default function ProjectModal({
  open,
  mode,
  initialName = '',
  initialDescription = '',
  onSave,
  onClose,
  loading = false,
}: ProjectModalProps) {
  const [name, setName] = useState(initialName)
  const [description, setDescription] = useState(initialDescription ?? '')

  useEffect(() => {
    setName(initialName)
    setDescription(initialDescription ?? '')
  }, [initialName, initialDescription, open])

  if (!open) return null

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    onSave({ name: name.trim(), description: description.trim() || null })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-slate-900">
          {mode === 'create' ? 'Novo Projeto' : 'Editar Projeto'}
        </h2>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="project-name" className="block text-sm font-medium text-slate-700">
              Nome
            </label>
            <input
              id="project-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="Nome do projeto"
            />
          </div>

          <div>
            <label htmlFor="project-desc" className="block text-sm font-medium text-slate-700">
              Descrição
            </label>
            <textarea
              id="project-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 block w-full resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="Descrição opcional"
            />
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
              disabled={loading || !name.trim()}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Salvando...' : mode === 'create' ? 'Criar' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
