import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined'
import LightModeOutlined from '@mui/icons-material/LightModeOutlined'
import IconButton from '@mui/material/IconButton'
import { useColorScheme } from '@mui/material/styles'
import Tooltip from '@mui/material/Tooltip'

// Alterna entre claro e escuro. O MUI guarda a escolha no navegador; sem
// escolha, segue o tema do sistema.
export function ColorModeToggle() {
  const { mode, systemMode, setMode } = useColorScheme()
  const current = mode === 'system' ? systemMode : mode

  if (!current) return null

  const next = current === 'dark' ? 'light' : 'dark'
  const label = next === 'dark' ? 'Usar tema escuro' : 'Usar tema claro'

  return (
    <Tooltip title={label}>
      <IconButton aria-label={label} onClick={() => setMode(next)}>
        {next === 'dark' ? <DarkModeOutlined /> : <LightModeOutlined />}
      </IconButton>
    </Tooltip>
  )
}
