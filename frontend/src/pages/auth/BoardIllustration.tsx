import { useTheme } from '@mui/material/styles'

// Mini quadro Kanban desenhado no painel da marca.
export function BoardIllustration() {
  const theme = useTheme()
  const { palette } = theme.vars ?? theme
  const colors = [palette.primary.main, palette.nexo.accent]
  const columns = [3, 2, 1]

  return (
    <svg
      viewBox="0 0 420 220"
      width="100%"
      aria-hidden
      style={{ maxWidth: 470 }}
    >
      {columns.map((cards, c) => (
        <g key={c}>
          <rect
            x={c * 140}
            y="0"
            width="128"
            height="220"
            rx="14"
            fill="rgba(255,255,255,.06)"
          />
          {Array.from({ length: cards }, (_, r) => (
            <g key={r}>
              <rect
                x={c * 140 + 10}
                y={14 + r * 62}
                width="108"
                height="52"
                rx="9"
                fill={`rgba(255,255,255,${0.14 - r * 0.03})`}
              />
              <rect
                x={c * 140 + 20}
                y={26 + r * 62}
                width={60 + ((r + c) % 2) * 24}
                height="7"
                rx="3"
                fill="rgba(255,255,255,.5)"
              />
              <rect
                x={c * 140 + 20}
                y={44 + r * 62}
                width="30"
                height="8"
                rx="4"
                fill={colors[(r + c) % 2]}
              />
            </g>
          ))}
        </g>
      ))}
    </svg>
  )
}
