import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { ColorModeToggle } from '../../components/ColorModeToggle'
import { Logo } from '../../components/Logo'
import { BoardIllustration } from './BoardIllustration'

interface AuthLayoutProps {
  headline: string
  description: string
  children: ReactNode
}

// Molde das telas de login e cadastro: marca à esquerda, formulário à
// direita. Em telas estreitas, só o formulário, com o logo em cima.
export function AuthLayout({
  headline,
  description,
  children,
}: AuthLayoutProps) {
  return (
    <Box
      sx={{ minHeight: '100dvh', display: 'flex', bgcolor: 'background.paper' }}
    >
      <Box
        component="aside"
        sx={{
          flex: '1 1 52%',
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          gap: 4,
          p: { md: 5, lg: 6 },
          bgcolor: 'nexo.sidebar',
          color: 'nexo.sidebarText',
          overflow: 'hidden',
        }}
      >
        <Logo color="inherit" />
        <Box
          sx={{ alignSelf: 'flex-end', mr: -8, width: '100%', maxWidth: 470 }}
        >
          <BoardIllustration />
        </Box>
        <Box sx={{ maxWidth: 440 }}>
          <Typography
            variant="h1"
            component="p"
            sx={{ fontSize: { md: 34, lg: 40 } }}
          >
            {headline}
          </Typography>
          <Typography sx={{ mt: 1.5, color: 'rgba(233,236,243,.72)' }}>
            {description}
          </Typography>
        </Box>
        <Typography
          variant="body2"
          sx={{ mt: 'auto', color: 'rgba(233,236,243,.55)' }}
        >
          Projetos, tarefas e equipe no mesmo quadro.
        </Typography>
      </Box>

      <Box
        component="main"
        sx={{
          flex: '1 1 48%',
          display: 'flex',
          flexDirection: 'column',
          px: { xs: 2, sm: 4 },
          py: { xs: 2, sm: 3 },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', minHeight: 48 }}>
          <Box sx={{ display: { md: 'none' } }}>
            <Logo />
          </Box>
          <Box sx={{ ml: 'auto' }}>
            <ColorModeToggle />
          </Box>
        </Box>
        <Box sx={{ flex: 1, display: 'grid', placeItems: 'center', py: 3 }}>
          <Box sx={{ width: '100%', maxWidth: 380 }}>{children}</Box>
        </Box>
      </Box>
    </Box>
  )
}
