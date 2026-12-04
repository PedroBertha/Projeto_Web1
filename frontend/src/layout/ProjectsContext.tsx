import { createContext, useContext } from 'react'
import type { ProjectSummary } from '../api/projects'

export interface ProjectsState {
  projects: ProjectSummary[] | null
  error: string | null
  reload: () => Promise<void>
}

export const ProjectsContext = createContext<ProjectsState | null>(null)

// Lista "meus projetos", carregada uma vez pelo AppShell e usada pela barra
// lateral e pela tela de projetos.
export function useProjects(): ProjectsState {
  const state = useContext(ProjectsContext)

  if (!state) throw new Error('useProjects fora do AppShell.')

  return state
}
