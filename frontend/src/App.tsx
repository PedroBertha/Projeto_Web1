import { Navigate, Route, Routes } from 'react-router'
import { LoginPage } from './pages/auth/LoginPage'
import { ComingSoonPage } from './pages/ComingSoonPage'

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/cadastro"
        element={<ComingSoonPage title="Criar conta" />}
      />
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
