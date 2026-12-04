import { Navigate, Route, Routes } from 'react-router'
import { AppShell } from './layout/AppShell'
import { CheckEmailPage } from './pages/auth/CheckEmailPage'
import { ConfirmEmailPage } from './pages/auth/ConfirmEmailPage'
import { LoginPage } from './pages/auth/LoginPage'
import { RegisterPage } from './pages/auth/RegisterPage'
import { BoardPage } from './pages/board/BoardPage'
import { ComingSoonPage } from './pages/ComingSoonPage'
import { InvitationPage } from './pages/invitations/InvitationPage'
import { ProjectsPage } from './pages/projects/ProjectsPage'
import { RequireSession } from './session/SessionContext'

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/cadastro" element={<RegisterPage />} />
      <Route path="/verifique-seu-email" element={<CheckEmailPage />} />
      <Route path="/confirmar-email" element={<ConfirmEmailPage />} />
      <Route path="/convites/:token" element={<InvitationPage />} />
      <Route
        path="/esqueci-senha"
        element={<ComingSoonPage title="Esqueci a senha" />}
      />
      {/* Telas internas: exigem sessão e usam a barra lateral. */}
      <Route element={<RequireSession />}>
        <Route element={<AppShell />}>
          <Route path="/projetos" element={<ProjectsPage />} />
          <Route path="/projetos/:projectId" element={<BoardPage />} />
        </Route>
      </Route>
      <Route path="/" element={<Navigate to="/projetos" replace />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}
