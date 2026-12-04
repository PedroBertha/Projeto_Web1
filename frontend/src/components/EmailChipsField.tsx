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
  label?: string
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
  label = 'Convidar pessoas (opcional)',
}: EmailChipsFieldProps) {
  const [error, setError] = useState<string | null>(null)

  // Transforma o texto em chips; o que for inválido fica no campo com o erro.
  function commit(text: string, rest = '') {
    const parts = splitEmails(text)

    if (parts.length === 0) {
      onDraftChange(rest)
      return true
    }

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
    onDraftChange([...invalid, rest].filter(Boolean).join(', '))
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
        label={label}
        placeholder="nome@exemplo.com"
        value={draft}
        disabled={disabled}
        onChange={(event) => {
          const value = event.target.value
          setError(null)
          // Teclados de celular nem sempre avisam a tecla: a vírgula, o
          // ponto e vírgula ou o espaço digitados também viram chip aqui.
          const cut = Math.max(
            value.lastIndexOf(','),
            value.lastIndexOf(';'),
            value.lastIndexOf(' '),
          )

          if (cut >= 0 && value.slice(0, cut).trim()) {
            commit(value.slice(0, cut), value.slice(cut + 1).trimStart())
          } else {
            onDraftChange(value)
          }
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
