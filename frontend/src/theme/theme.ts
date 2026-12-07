import { createTheme, type PaletteOptions } from '@mui/material/styles'
import { fonts, priorityColors, tokens } from './tokens'

declare module '@mui/material/styles' {
  interface Palette {
    nexo: NexoPalette
  }
  interface PaletteOptions {
    nexo?: NexoPalette
  }
}

interface NexoPalette {
  sidebar: string
  sidebarText: string
  boardColumn: string
  primarySoft: string
  accent: string
  priority: typeof priorityColors
}

function palette(mode: 'light' | 'dark'): PaletteOptions {
  const t = tokens[mode]

  return {
    primary: { main: t.primary, contrastText: t.onPrimary },
    error: { main: priorityColors.URGENT },
    warning: { main: priorityColors.HIGH },
    success: { main: mode === 'light' ? '#13804F' : '#3BC48A' },
    background: { default: t.background, paper: t.surface },
    text: { primary: t.text, secondary: t.textSecondary },
    divider: t.border,
    nexo: {
      sidebar: t.sidebar,
      sidebarText: '#E9ECF3',
      boardColumn: t.boardColumn,
      primarySoft: t.primarySoft,
      accent: t.accent,
      priority: priorityColors,
    },
  }
}

const heading = {
  fontFamily: fonts.display,
  fontWeight: 800,
  letterSpacing: '-0.02em',
  lineHeight: 1.1,
}

// Temas claro e escuro com variáveis CSS: o MUI guarda a escolha do usuário
// no localStorage e aplica o atributo data-mui-color-scheme no <html>.
export const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'data' },
  colorSchemes: {
    light: { palette: palette('light') },
    dark: { palette: palette('dark') },
  },
  shape: { borderRadius: 9 },
  typography: {
    fontFamily: fonts.text,
    h1: { ...heading, fontSize: '2.5rem' },
    h2: { ...heading, fontSize: '2rem' },
    h3: { ...heading, fontSize: '1.625rem' },
    h4: { ...heading, fontSize: '1.375rem', fontWeight: 700 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { sizeLarge: { minHeight: 44 } },
    },
    MuiTextField: {
      defaultProps: { fullWidth: true },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: ({ theme }) => ({
          backgroundColor: theme.vars.palette.background.paper,
        }),
      },
    },
    MuiLink: {
      defaultProps: { underline: 'hover' },
      styleOverrides: { root: { fontWeight: 600 } },
    },
  },
})
