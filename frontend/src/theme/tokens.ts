// Paleta Cobalto, escolhida para o Nexo. Os mesmos valores estão na proposta
// visual das telas; mude aqui para mudar o app inteiro.
export const tokens = {
  light: {
    primary: '#2D5BE3',
    onPrimary: '#FFFFFF',
    primarySoft: '#E4EBFD',
    accent: '#F5A524',
    background: '#F3F5F9',
    surface: '#FFFFFF',
    boardColumn: '#EBEEF4',
    border: '#DCE1EA',
    text: '#141A26',
    textSecondary: '#5B6577',
    sidebar: '#0F1B3D',
  },
  dark: {
    primary: '#7091FF',
    onPrimary: '#0B1020',
    primarySoft: '#1C2750',
    accent: '#F5B53F',
    background: '#0D1117',
    surface: '#161B24',
    boardColumn: '#1D2330',
    border: '#2A3140',
    text: '#E7EAF0',
    textSecondary: '#9AA3B2',
    sidebar: '#0A0F1C',
  },
} as const

// Iguais nos dois temas, para a prioridade ser reconhecida sempre pela cor.
export const priorityColors = {
  LOW: '#8A94A6',
  MEDIUM: '#C99A06',
  HIGH: '#EA7317',
  URGENT: '#E03A3A',
} as const

export const fonts = {
  display: '"Manrope", "Inter", system-ui, sans-serif',
  text: '"Inter", system-ui, sans-serif',
}
