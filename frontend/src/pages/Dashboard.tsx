import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { ProjectListItem } from '../types/domain'
import * as projectService from '../services/projectService'
import { useAuth } from '../hooks/useAuth'
import ProjectCard from '../components/ProjectCard'
import ProjectModal from '../components/ProjectModal'
import ConfirmDialog from '../components/ConfirmDialog'

export default function Dashboard() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  const [projects, setProjects] = useState<ProjectListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create')
  const [editingProject, setEditingProject] = useState<ProjectListItem | null>(null)
  const [saving, setSaving] = useState(false)

  const [deletingProject, setDeletingProject] = useState<ProjectListItem | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    loadProjects()
  }, [])

  async function loadProjects() {
    setLoading(true)
    setError(null)
    try {
      const data = await projectService.listProjects()
      setProjects(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar projetos')
    } finally {
      setLoading(false)
    }
  }

  function handleOpenCreate() {
    setModalMode('create')
    setEditingProject(null)
    setModalOpen(true)
  }

  function handleOpenEdit(project: ProjectListItem) {
    setModalMode('edit')
    setEditingProject(project)
    setModalOpen(true)
  }

  async function handleSave(data: { name: string; description: string | null }) {
    setSaving(true)
    try {
      if (modalMode === 'create') {
        await projectService.createProject(data)
      } else if (editingProject) {
        await projectService.updateProject(editingProject.id, data)
      }
      setModalOpen(false)
      await loadProjects()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar projeto')
    } finally {
      setSaving(false)
    }
  }

  async function handleConfirmDelete() {
    if (!deletingProject) return
    setDeleting(true)
    try {
      await projectService.deleteProject(deletingProject.id)
      setDeletingProject(null)
      await loadProjects()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir projeto')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <h1 className="text-xl font-bold text-slate-900">TaskFlow</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-500">{user?.email}</span>
            <button
              onClick={() => signOut()}
              className="text-sm font-medium text-slate-500 hover:text-slate-700"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-900">Meus Projetos</h2>
          <button
            onClick={handleOpenCreate}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Novo Projeto
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
            <button onClick={() => setError(null)} className="ml-2 font-medium underline">
              Fechar
            </button>
          </div>
        )}

        {loading ? (
          <p className="text-center text-slate-500">Carregando...</p>
        ) : projects.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-slate-300 p-12 text-center">
            <p className="text-slate-500">Nenhum projeto ainda.</p>
            <button
              onClick={handleOpenCreate}
              className="mt-3 text-sm font-medium text-blue-600 hover:text-blue-500"
            >
              Criar primeiro projeto
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onClick={() => navigate(`/projects/${project.id}`)}
                onEdit={() => handleOpenEdit(project)}
                onDelete={() => setDeletingProject(project)}
              />
            ))}
          </div>
        )}
      </main>

      <ProjectModal
        open={modalOpen}
        mode={modalMode}
        initialName={editingProject?.name}
        initialDescription={editingProject?.description}
        onSave={handleSave}
        onClose={() => setModalOpen(false)}
        loading={saving}
      />

      <ConfirmDialog
        open={!!deletingProject}
        title="Excluir Projeto"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingProject(null)}
        confirmLabel="Excluir"
        loading={deleting}
      >
        <p>
          Tem certeza que deseja excluir <strong>{deletingProject?.name}</strong>?
          Esta ação não pode ser desfeita.
        </p>
      </ConfirmDialog>
    </div>
  )
}
