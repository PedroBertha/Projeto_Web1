// Ilustrações dos cartões de confirmação, nas cores do tema.
export function EnvelopeIcon() {
  return (
    <svg width="84" height="64" viewBox="0 0 84 64" aria-hidden>
      <rect
        x="2"
        y="6"
        width="80"
        height="56"
        rx="9"
        fill="var(--mui-palette-nexo-primarySoft)"
        stroke="var(--mui-palette-primary-main)"
        strokeWidth="2.5"
      />
      <path
        d="M4 10l38 28 38-28"
        fill="none"
        stroke="var(--mui-palette-primary-main)"
        strokeWidth="2.5"
      />
      <circle cx="74" cy="10" r="9" fill="var(--mui-palette-nexo-accent)" />
    </svg>
  )
}

export function CheckIcon() {
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden>
      <circle cx="32" cy="32" r="30" fill="var(--mui-palette-primary-main)" />
      <path
        d="M19 33l9 9 17-19"
        fill="none"
        stroke="var(--mui-palette-primary-contrastText)"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function WarningIcon() {
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden>
      <circle
        cx="32"
        cy="32"
        r="30"
        fill="var(--mui-palette-nexo-primarySoft)"
      />
      <path
        d="M32 18v18"
        stroke="var(--mui-palette-warning-main)"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="32" cy="45" r="3.2" fill="var(--mui-palette-warning-main)" />
    </svg>
  )
}
