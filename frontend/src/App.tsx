import { Navigate, Route, Routes } from 'react-router'
import { AppShell } from './layout/AppShell'
import { CheckEmailPage } from './sections/check-email/CheckEmailPage'
import { ConfirmEmailPage } from './sections/confirm-email/ConfirmEmailPage'
import { LoginPage } from './sections/login/LoginPage'
import { RegisterPage } from './sections/register/RegisterPage'
import { BoardPage } from './sections/board/BoardPage'
import { ForgotPasswordPage } from './sections/forgot-password/ForgotPasswordPage'
import { InvitationPage } from './sections/invitation/InvitationPage'
import { ProfilePage } from './sections/profile/ProfilePage'
import { ProjectsPage } from './sections/projects/ProjectsPage'
import { ResetPasswordPage } from './sections/reset-password/ResetPasswordPage'
import { RequireSession } from './session/SessionContext'

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/cadastro" element={<RegisterPage />} />
      <Route path="/verifique-seu-email" element={<CheckEmailPage />} />
      <Route path="/confirmar-email" element={<ConfirmEmailPage />} />
      <Route path="/convites/:token" element={<InvitationPage />} />
      <Route path="/esqueci-senha" element={<ForgotPasswordPage />} />
      <Route path="/nova-senha" element={<ResetPasswordPage />} />
      {/* Telas internas: exigem sessão e usam a barra lateral. */}
      <Route element={<RequireSession />}>
        <Route element={<AppShell />}>
          <Route path="/projetos" element={<ProjectsPage />} />
          <Route path="/projetos/:projectId" element={<BoardPage />} />
          <Route path="/perfil" element={<ProfilePage />} />
        </Route>
      </Route>
      <Route path="/" element={<Navigate to="/projetos" replace />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}
