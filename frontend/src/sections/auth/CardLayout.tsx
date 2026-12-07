import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import type { ReactNode } from 'react'
import { ColorModeToggle } from '../../components/ColorModeToggle'
import { Logo } from '../../components/Logo'

// Molde das telas curtas (confirmação de e-mail, esqueci a senha): logo no
// topo e um cartão no centro, sem o painel da marca.
export function CardLayout({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.default',
        px: { xs: 2, sm: 4 },
        py: { xs: 2, sm: 3 },
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', minHeight: 48 }}>
        <Logo />
        <Box sx={{ ml: 'auto' }}>
          <ColorModeToggle />
        </Box>
      </Box>
      <Box sx={{ flex: 1, display: 'grid', placeItems: 'center', py: 4 }}>
        <Paper
          variant="outlined"
          sx={{
            width: '100%',
            maxWidth: 420,
            p: { xs: 3, sm: 4 },
            textAlign: 'center',
            borderRadius: 3,
          }}
        >
          {children}
        </Paper>
      </Box>
    </Box>
  )
}
