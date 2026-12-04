import MailOutlineRounded from '@mui/icons-material/MailOutlineRounded'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import TextField from '@mui/material/TextField'
import { type ClipboardEvent, type KeyboardEvent, useState } from 'react'

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface EmailChipsFieldProps {
  emails: string[]
  onChange: (emails: string[]) => void
  // E-mail de quem está criando: já entra no projeto como administrador.
  ownEmail: string
  draft: string
  onDraftChange: (draft: string) => void
  disabled?: boolean
}

// Separa um texto colado ou digitado ("a@x.com, b@y.com") em e-mails.
export function splitEmails(text: string): string[] {
  return text
    .split(/[\s,;]+/)
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean)
}

export function EmailChipsField({
  emails,
  onChange,
  ownEmail,
  draft,
  onDraftChange,
  disabled,
}: EmailChipsFieldProps) {
  const [error, setError] = useState<string | null>(null)

  // Transforma o texto em chips; o que for inválido fica no campo com o erro.
  function commit(text: string) {
    const parts = splitEmails(text)

    if (parts.length === 0) return true

    const next = [...emails]
    const invalid: string[] = []
    let message: string | null = null

    for (const email of parts) {
      if (!EMAIL_PATTERN.test(email) || email.length > 254) {
        invalid.push(email)
        message = `“${email}” não parece um e-mail válido.`
      } else if (email === ownEmail.toLowerCase()) {
        message = 'Você já entra no projeto como administrador.'
      } else if (!next.includes(email)) {
        next.push(email)
      }
    }

    onChange(next)
    onDraftChange(invalid.join(', '))
    setError(message)

    return invalid.length === 0
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (['Enter', ',', ';', ' ', 'Tab'].includes(event.key) && draft.trim()) {
      if (event.key !== 'Tab') event.preventDefault()

      commit(draft)
    }

    if (event.key === 'Backspace' && !draft && emails.length > 0) {
      onChange(emails.slice(0, -1))
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    const text = event.clipboardData.getData('text')

    if (/[\s,;]/.test(text.trim())) {
      event.preventDefault()
      commit(`${draft} ${text}`)
    }
  }

  return (
    <Box>
      <TextField
        label="Convidar pessoas (opcional)"
        placeholder="nome@exemplo.com"
        value={draft}
        disabled={disabled}
        onChange={(event) => {
          onDraftChange(event.target.value)
          setError(null)
        }}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        onBlur={() => draft.trim() && commit(draft)}
        error={error !== null}
        helperText={
          error ??
          'Digite um e-mail e aperte Enter. Cada pessoa recebe um convite por e-mail.'
        }
        slotProps={{ htmlInput: { autoComplete: 'off', inputMode: 'email' } }}
      />
      {emails.length > 0 && (
        <Box
          component="ul"
          aria-label="Pessoas que serão convidadas"
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 0.75,
            listStyle: 'none',
            m: 0,
            mt: 1.25,
            p: 0,
          }}
        >
          {emails.map((email) => (
            <li key={email}>
              <Chip
                icon={<MailOutlineRounded />}
                label={email}
                size="small"
                disabled={disabled}
                onDelete={() => onChange(emails.filter((e) => e !== email))}
                sx={{
                  maxWidth: '100%',
                  bgcolor: 'nexo.primarySoft',
                  color: 'text.primary',
                  '& .MuiChip-icon': { color: 'primary.main' },
                }}
              />
            </li>
          ))}
        </Box>
      )}
    </Box>
  )
}
