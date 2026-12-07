import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import { createContext, useContext, useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { getCurrentUser, type User } from '../api/auth'
import { ApiError } from '../api/client'

interface Session {
  user: User
  // Atualiza o usuário guardado depois de editar o perfil.
  setUser: (user: User) => void
}

const SessionContext = createContext<Session | null>(null)

export function useSession(): Session {
  const session = useContext(SessionContext)

  if (!session) throw new Error('useSession fora de RequireSession.')

  return session
}

type State =
  | { kind: 'loading' }
  | { kind: 'anonymous' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; user: User }

// Protege as telas internas: pergunta à API quem está logado e manda para o
// login quando não há sessão.
export function RequireSession() {
  const [state, setState] = useState<State>({ kind: 'loading' })
  const location = useLocation()

  useEffect(() => {
    let active = true

    getCurrentUser()
      .then(({ user }) => active && setState({ kind: 'ready', user }))
      .catch((error: unknown) => {
        if (!active) return

        if (error instanceof ApiError && error.status === 401) {
          setState({ kind: 'anonymous' })
        } else {
          setState({
            kind: 'error',
            message:
              error instanceof ApiError
                ? error.message
                : 'Ocorreu um erro inesperado.',
          })
        }
      })

    return () => {
      active = false
    }
  }, [])

  if (state.kind === 'anonymous') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (state.kind !== 'ready') {
    return (
      <Box
        sx={{
          minHeight: '100dvh',
          display: 'grid',
          placeItems: 'center',
          bgcolor: 'background.default',
          color: 'text.secondary',
          p: 2,
          textAlign: 'center',
        }}
      >
        {state.kind === 'loading' ? (
          <CircularProgress size={28} aria-label="Carregando" />
        ) : (
          state.message
        )}
      </Box>
    )
  }

  return (
    <SessionContext.Provider
      value={{
        user: state.user,
        setUser: (user) => setState({ kind: 'ready', user }),
      }}
    >
      <Outlet />
    </SessionContext.Provider>
  )
}
