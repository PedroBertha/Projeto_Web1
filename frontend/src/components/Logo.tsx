import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'

interface LogoProps {
  // "inherit" usa a cor do texto em volta (ex.: branco no painel escuro).
  color?: 'inherit' | 'text.primary'
}

export function Logo({ color = 'text.primary' }: LogoProps) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, color }}>
      <Box
        aria-hidden
        sx={{
          width: 32,
          height: 32,
          borderRadius: 2,
          bgcolor: 'primary.main',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <svg width="18" height="18" viewBox="0 0 16 16">
          <rect x="1" y="2" width="4" height="12" rx="1.2" fill="#fff" />
          <rect
            x="6"
            y="2"
            width="4"
            height="8"
            rx="1.2"
            fill="#fff"
            opacity=".75"
          />
          <rect
            x="11"
            y="2"
            width="4"
            height="5"
            rx="1.2"
            fill="#fff"
            opacity=".5"
          />
        </svg>
      </Box>
      <Typography
        component="span"
        sx={{
          font: 'inherit',
          fontFamily: 'h1.fontFamily',
          fontWeight: 800,
          fontSize: 22,
        }}
      >
        Nexo
      </Typography>
    </Box>
  )
}
