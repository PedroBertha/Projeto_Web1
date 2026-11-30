import { Navigate, Route, Routes } from 'react-router'
import { CheckEmailPage } from './pages/auth/CheckEmailPage'
import { ConfirmEmailPage } from './pages/auth/ConfirmEmailPage'
import { LoginPage } from './pages/auth/LoginPage'
import { RegisterPage } from './pages/auth/RegisterPage'
import { ComingSoonPage } from './pages/ComingSoonPage'

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/cadastro" element={<RegisterPage />} />
      <Route path="/verifique-seu-email" element={<CheckEmailPage />} />
      <Route path="/confirmar-email" element={<ConfirmEmailPage />} />
      <Route
        path="/esqueci-senha"
        element={<ComingSoonPage title="Esqueci a senha" />}
      />
      <Route path="/projetos" element={<ComingSoonPage title="Projetos" />} />
      {/* Sem GET /api/auth/me ainda não dá para saber se há sessão: por ora
          "/" (destino depois do login e do Google) leva aos projetos. */}
      <Route path="/" element={<Navigate to="/projetos" replace />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}
