import CloseRounded from '@mui/icons-material/CloseRounded'
import ExpandMoreRounded from '@mui/icons-material/ExpandMoreRounded'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'
import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '../../api/client'
import {
  createInvitation,
  listInvitations,
  removeMember,
  type ProjectDetail,
  type ProjectInvitation,
  revokeInvitation,
} from '../../api/projects'
import { UserAvatar } from '../../components/UserAvatar'
import { formatDay } from '../../lib/format'
import { useSession } from '../../session/SessionContext'
import { MemberEditor } from './MemberEditor'
import {
  EMAIL_PATTERN,
  EmailChipsField,
  splitEmails,
} from '../../components/EmailChipsField'

interface MembersDrawerProps {
  open: boolean
  project: ProjectDetail
  onClose: () => void
  // Chamado depois de mudar papel ou remover alguém, para recarregar o projeto.
  onChanged: () => void
  // Chamado depois que o próprio usuário sai do projeto.
  onLeft: () => void
}

const errorMessage = (caught: unknown) =>
  caught instanceof ApiError ? caught.message : 'Ocorreu um erro inesperado.'

type Feedback = { severity: 'success' | 'warning' | 'error'; lines: string[] }

function SectionTitle({ children }: { children: string }) {
  return (
    <Typography
      component="h3"
      sx={{ fontSize: 13, fontWeight: 600, color: 'text.secondary', mb: 1 }}
    >
      {children}
    </Typography>
  )
}

function InviteForm({
  projectId,
  onSent,
}: {
  projectId: string
  onSent: () => void
}) {
  const { user } = useSession()
  const [emails, setEmails] = useState<string[]>([])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  const typed = splitEmails(draft).filter(
    (email) => email !== user.email.toLowerCase(),
  )
  const total = new Set([
    ...emails,
    ...typed.filter((email) => EMAIL_PATTERN.test(email)),
  ]).size

  async function send() {
    const invalid = typed.find((email) => !EMAIL_PATTERN.test(email))

    if (invalid) {
      setFeedback({
        severity: 'error',
        lines: [`Corrija o e-mail “${invalid}” ou apague-o antes de enviar.`],
      })
      return
    }

    const invitees = [...new Set([...emails, ...typed])]
    setSending(true)
    setFeedback(null)
    const results = await Promise.allSettled(
      invitees.map((email) => createInvitation(projectId, email)),
    )
    const sent: string[] = []
    const failed: string[] = []

    results.forEach((result, index) => {
      const email = invitees[index]!

      if (result.status === 'fulfilled') sent.push(email)
      else failed.push(errorMessage(result.reason))
    })

    // Os que falharam ficam nos chips para tentar de novo.
    setEmails(invitees.filter((email) => !sent.includes(email)))
    setDraft('')
    setSending(false)
    setFeedback({
      severity: failed.length ? (sent.length ? 'warning' : 'error') : 'success',
      lines: [
        ...(sent.length === 1
          ? [`Convite enviado para ${sent[0]}.`]
          : sent.length > 1
            ? [`Convites enviados para ${sent.length} pessoas.`]
            : []),
        ...failed,
      ],
    })

    if (sent.length) onSent()
  }

  return (
    <Box component="section" aria-labelledby="convidar-titulo">
      <Typography
        id="convidar-titulo"
        component="h3"
        sx={{ fontSize: 15, fontWeight: 600, mb: 0.5 }}
      >
        Convidar pessoas
      </Typography>
      <Typography sx={{ fontSize: 14, color: 'text.secondary', mb: 2 }}>
        Cada pessoa recebe um e-mail e entra como membro quando aceitar.
      </Typography>
      <EmailChipsField
        label="E-mails"
        emails={emails}
        onChange={setEmails}
        ownEmail={user.email}
        draft={draft}
        onDraftChange={setDraft}
        disabled={sending}
      />
      {feedback && (
        <Alert severity={feedback.severity} sx={{ mt: 1.5 }}>
          {feedback.lines.map((line) => (
            <Box key={line}>{line}</Box>
          ))}
        </Alert>
      )}
      <Button
        variant="contained"
        sx={{ mt: 1.5 }}
        disabled={total === 0 || sending}
        onClick={() => void send()}
      >
        {sending
          ? 'Enviando…'
          : total > 1
            ? `Enviar ${total} convites`
            : 'Enviar convite'}
      </Button>
    </Box>
  )
}

function PendingInvitations({
  projectId,
  invitations,
  onChange,
}: {
  projectId: string
  invitations: ProjectInvitation[] | null
  onChange: () => void
}) {
  const [busy, setBusy] = useState<string | null>(null)
  const [message, setMessage] = useState<Feedback | null>(null)

  async function run(
    invitation: ProjectInvitation,
    action: 'resend' | 'revoke',
  ) {
    setBusy(invitation.id)
    setMessage(null)

    try {
      if (action === 'resend') {
        await createInvitation(projectId, invitation.email)
        setMessage({
          severity: 'success',
          lines: [`Enviamos de novo para ${invitation.email}.`],
        })
      } else {
        await revokeInvitation(projectId, invitation.id)
      }

      onChange()
    } catch (caught) {
      setMessage({ severity: 'error', lines: [errorMessage(caught)] })
    } finally {
      setBusy(null)
    }
  }

  if (invitations === null) {
    return <Skeleton variant="rounded" height={56} />
  }

  if (invitations.length === 0) {
    return (
      <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
        Nenhum convite esperando resposta.
      </Typography>
    )
  }

  return (
    <>
      {message && (
        <Alert severity={message.severity} sx={{ mb: 1.5 }}>
          {message.lines[0]}
        </Alert>
      )}
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {invitations.map((invitation) => (
          <Box
            component="li"
            key={invitation.id}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              py: 1,
              borderTop: 1,
              borderColor: 'divider',
              '&:first-of-type': { borderTop: 0 },
            }}
          >
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography noWrap sx={{ fontSize: 14, fontWeight: 500 }}>
                {invitation.email}
              </Typography>
              <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                Vale até {formatDay(invitation.expiresAt.slice(0, 10))}
              </Typography>
            </Box>
            <Button
              size="small"
              color="inherit"
              disabled={busy !== null}
              onClick={() => void run(invitation, 'resend')}
            >
              Reenviar
            </Button>
            <Button
              size="small"
              color="error"
              disabled={busy !== null}
              onClick={() => void run(invitation, 'revoke')}
            >
              Cancelar
            </Button>
          </Box>
        ))}
      </Box>
    </>
  )
}

// Painel com a equipe do projeto. Administradores convidam pessoas e
// acompanham os convites; os demais só veem quem participa.
export function MembersDrawer({
  open,
  project,
  onClose,
  onChanged,
  onLeft,
}: MembersDrawerProps) {
  const [editing, setEditing] = useState<number | null>(null)
  const [leaving, setLeaving] = useState(false)
  const [leaveError, setLeaveError] = useState<string | null>(null)
  const { user } = useSession()
  const isAdmin = project.myRole === 'ADMIN'
  const [invitations, setInvitations] = useState<ProjectInvitation[] | null>(
    null,
  )

  const loadInvitations = useCallback(async () => {
    try {
      const data = await listInvitations(project.id)
      setInvitations(data.invitations)
    } catch {
      setInvitations([])
    }
  }, [project.id])

  useEffect(() => {
    if (open && isAdmin) void loadInvitations()
  }, [open, isAdmin, loadInvitations])

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: { sx: { width: { xs: '100%', sm: 440 }, border: 0 } },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          px: 3,
          pt: 2.5,
          pb: 1.5,
        }}
      >
        <Typography variant="h4" component="h2" sx={{ mr: 'auto' }}>
          Membros
        </Typography>
        <IconButton aria-label="Fechar" onClick={onClose} edge="end">
          <CloseRounded />
        </IconButton>
      </Box>

      <Box
        sx={{
          flex: 1,
          overflowY: 'auto',
          px: 3,
          pt: 1,
          pb: 4,
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
        }}
      >
        {isAdmin && (
          <InviteForm
            projectId={project.id}
            onSent={() => void loadInvitations()}
          />
        )}

        <Box component="section">
          <SectionTitle>{`Na equipe (${project.members.length})`}</SectionTitle>
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {project.members.map((member) => {
              const isCreator = member.id === project.createdById
              const editable = isAdmin && !isCreator && member.id !== user.id
              const roleLabel = isCreator
                ? 'Criador'
                : member.role === 'ADMIN'
                  ? 'Administrador'
                  : 'Membro'

              return (
                <Box component="li" key={member.id}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1.5,
                      py: 1,
                    }}
                  >
                    <UserAvatar person={member} size={34} tooltip={false} />
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Typography noWrap sx={{ fontSize: 14, fontWeight: 500 }}>
                        {member.name}
                        {member.id === user.id && (
                          <Box
                            component="span"
                            sx={{ color: 'text.secondary', fontWeight: 400 }}
                          >
                            {' '}
                            (você)
                          </Box>
                        )}
                      </Typography>
                      <Typography
                        noWrap
                        sx={{ fontSize: 12, color: 'text.secondary' }}
                      >
                        @{member.username}
                      </Typography>
                    </Box>
                    {editable ? (
                      <Button
                        size="small"
                        color="inherit"
                        endIcon={
                          <ExpandMoreRounded
                            sx={{
                              transform:
                                editing === member.id
                                  ? 'rotate(180deg)'
                                  : 'none',
                              transition: 'transform 180ms',
                            }}
                          />
                        }
                        aria-expanded={editing === member.id}
                        aria-label={`Editar ${member.name}: ${roleLabel}`}
                        onClick={() =>
                          setEditing(editing === member.id ? null : member.id)
                        }
                        sx={{ color: 'text.secondary', fontWeight: 500 }}
                      >
                        {roleLabel}
                      </Button>
                    ) : (
                      <Typography
                        sx={{ fontSize: 13, color: 'text.secondary', pr: 1 }}
                      >
                        {roleLabel}
                      </Typography>
                    )}
                  </Box>
                  {editing === member.id && (
                    <MemberEditor
                      projectId={project.id}
                      member={member}
                      onDone={() => {
                        setEditing(null)
                        onChanged()
                      }}
                    />
                  )}
                </Box>
              )
            })}
          </Box>
        </Box>

        {isAdmin && (
          <Box component="section">
            <SectionTitle>
              {invitations?.length
                ? `Convites pendentes (${invitations.length})`
                : 'Convites pendentes'}
            </SectionTitle>
            <PendingInvitations
              projectId={project.id}
              invitations={invitations}
              onChange={() => void loadInvitations()}
            />
          </Box>
        )}

        {project.createdById !== user.id && (
          <Box
            component="section"
            sx={{ pt: 2, borderTop: 1, borderColor: 'divider' }}
          >
            {leaveError && (
              <Alert severity="error" sx={{ mb: 1.5 }}>
                {leaveError}
              </Alert>
            )}
            {leaving ? (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography sx={{ fontSize: 14, mr: 'auto' }}>
                  Sair de {project.name}?
                </Typography>
                <Button color="inherit" onClick={() => setLeaving(false)}>
                  Ficar
                </Button>
                <Button
                  color="error"
                  variant="contained"
                  onClick={async () => {
                    setLeaveError(null)

                    try {
                      await removeMember(project.id, user.id)
                      onLeft()
                    } catch (caught) {
                      setLeaveError(errorMessage(caught))
                      setLeaving(false)
                    }
                  }}
                >
                  Sair
                </Button>
              </Box>
            ) : (
              <Button color="error" onClick={() => setLeaving(true)}>
                Sair do projeto
              </Button>
            )}
          </Box>
        )}
      </Box>
    </Drawer>
  )
}
