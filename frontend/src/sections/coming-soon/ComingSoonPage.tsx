import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { Link as RouterLink } from 'react-router'
import { Logo } from '../../components/Logo'

interface ComingSoonPageProps {
  title: string
}

// Ocupa as rotas das telas que ainda serão feitas, para os links da tela de
// login não caírem numa página em branco.
export function ComingSoonPage({ title }: ComingSoonPageProps) {
  return (
    <Box
      sx={{
        minHeight: '100dvh',
        display: 'grid',
        placeItems: 'center',
        p: 2,
        bgcolor: 'background.default',
      }}
    >
      <Box sx={{ textAlign: 'center', maxWidth: 420 }}>
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3 }}>
          <Logo />
        </Box>
        <Typography variant="h3" component="h1">
          {title}
        </Typography>
        <Typography sx={{ color: 'text.secondary', mt: 1, mb: 3 }}>
          Esta tela ainda está em construção.
        </Typography>
        <Button component={RouterLink} to="/login" variant="outlined">
          Voltar para o login
        </Button>
      </Box>
    </Box>
  )
}
