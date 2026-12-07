import AddRounded from '@mui/icons-material/AddRounded'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router'
import type { ProjectSummary } from '../../api/projects'
import { AvatarStack } from '../../components/UserAvatar'
import { useProjects } from '../../layout/ProjectsContext'
import { formatDay, timeAgo } from '../../lib/format'
import { CreateProjectDialog } from './CreateProjectDialog'
import { MyInvitations } from './MyInvitations'

const GRID = {
  xs: '1fr',
  md: 'minmax(0, 1fr) 168px 104px',
  lg: 'minmax(0, 1fr) 176px 104px 112px 112px',
}

function Progress({ project }: { project: ProjectSummary }) {
  const ratio = project.taskCount ? project.doneCount / project.taskCount : 0

  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography
        sx={{
          fontSize: 13,
          color: 'text.secondary',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {project.taskCount === 0
          ? 'Sem tarefas'
          : `${project.doneCount} de ${project.taskCount} concluídas`}
      </Typography>
      <Box
        role="progressbar"
        aria-label="Tarefas concluídas"
        aria-valuemin={0}
        aria-valuemax={project.taskCount}
        aria-valuenow={project.doneCount}
        sx={{
          mt: 0.75,
          height: 4,
          borderRadius: 2,
          bgcolor: 'nexo.boardColumn',
          overflow: 'hidden',
        }}
      >
        <Box
          sx={{
            height: '100%',
            width: `${ratio * 100}%`,
            bgcolor: 'primary.main',
            borderRadius: 2,
          }}
        />
      </Box>
    </Box>
  )
}

function ProjectRow({ project }: { project: ProjectSummary }) {
  return (
    <Box
      component={RouterLink}
      to={`/projetos/${project.id}`}
      sx={{
        display: 'grid',
        gridTemplateColumns: GRID,
        alignItems: 'center',
        columnGap: 3,
        rowGap: 1.5,
        px: { xs: 2, sm: 2.5 },
        py: 2,
        color: 'inherit',
        textDecoration: 'none',
        borderTop: 1,
        borderColor: 'divider',
        transition: 'background-color 150ms',
        '&:hover': { bgcolor: 'action.hover' },
        '&:focus-visible': {
          outline: '2px solid',
          outlineColor: 'primary.main',
          outlineOffset: -2,
        },
      }}
    >
      <Box
        sx={{ display: 'flex', gap: 1.5, alignItems: 'center', minWidth: 0 }}
      >
        <Box
          aria-hidden
          sx={{
            width: 36,
            height: 36,
            flex: 'none',
            borderRadius: 2,
            display: 'grid',
            placeItems: 'center',
            fontFamily: 'h1.fontFamily',
            fontWeight: 800,
            fontSize: 16,
            bgcolor: 'nexo.primarySoft',
            color: 'primary.main',
          }}
        >
          {project.name.trim()[0]?.toUpperCase()}
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography noWrap sx={{ fontWeight: 600 }}>
            {project.name}
          </Typography>
          <Typography noWrap sx={{ fontSize: 13, color: 'text.secondary' }}>
            {project.description ||
              (project.dueDate
                ? `Prazo ${formatDay(project.dueDate)}`
                : 'Sem descrição')}
          </Typography>
        </Box>
      </Box>

      <Progress project={project} />

      <Typography
        sx={{
          fontSize: 13,
          color: 'text.secondary',
          display: { xs: 'none', lg: 'block' },
        }}
      >
        {project.myRole === 'ADMIN' ? 'Administrador' : 'Membro'}
      </Typography>

      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          justifyContent: 'flex-start',
        }}
      >
        <AvatarStack people={project.members} total={project.memberCount} />
      </Box>

      <Typography
        sx={{
          fontSize: 13,
          color: 'text.secondary',
          display: { xs: 'none', lg: 'block' },
        }}
      >
        {timeAgo(project.updatedAt)}
      </Typography>
    </Box>
  )
}

function SkeletonRows() {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <Box
          key={i}
          sx={{
            display: 'flex',
            gap: 1.5,
            alignItems: 'center',
            px: 2.5,
            py: 2,
            borderTop: 1,
            borderColor: 'divider',
          }}
        >
          <Skeleton variant="rounded" width={36} height={36} />
          <Box sx={{ flex: 1 }}>
            <Skeleton width="40%" />
            <Skeleton width="60%" height={16} />
          </Box>
        </Box>
      ))}
    </>
  )
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <Box
      sx={{
        px: 3,
        py: { xs: 6, sm: 8 },
        textAlign: 'center',
        borderTop: 1,
        borderColor: 'divider',
      }}
    >
      <Typography variant="h4" component="h2">
        Seu primeiro quadro começa aqui
      </Typography>
      <Typography
        sx={{
          color: 'text.secondary',
          mt: 1,
          mb: 3,
          maxWidth: 440,
          mx: 'auto',
        }}
      >
        Crie um projeto para organizar tarefas em colunas. Quando alguém te
        convidar para um projeto, ele também aparece nesta lista.
      </Typography>
      <Button variant="contained" startIcon={<AddRounded />} onClick={onCreate}>
        Criar projeto
      </Button>
    </Box>
  )
}

export function ProjectsPage() {
  const { projects, error, reload } = useProjects()
  const [creating, setCreating] = useState(false)
  const navigate = useNavigate()

  return (
    <Box
      component="main"
      sx={{
        px: { xs: 2, sm: 4 },
        py: { xs: 3, sm: 5 },
        maxWidth: 1120,
        width: '100%',
        mx: 'auto',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-end',
          gap: 2,
          mb: 3,
          flexWrap: 'wrap',
        }}
      >
        <Box sx={{ mr: 'auto' }}>
          <Typography variant="h2" component="h1">
            Projetos
          </Typography>
          <Typography sx={{ color: 'text.secondary', mt: 0.75 }}>
            {projects === null
              ? 'Carregando seus projetos…'
              : projects.length === 1
                ? '1 projeto em que você participa'
                : `${projects.length} projetos em que você participa`}
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddRounded />}
          onClick={() => setCreating(true)}
        >
          Novo projeto
        </Button>
      </Box>

      <MyInvitations onJoined={() => void reload()} />

      {error && projects === null ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => void reload()}>
              Tentar de novo
            </Button>
          }
        >
          {error}
        </Alert>
      ) : (
        <Box
          sx={{
            bgcolor: 'background.paper',
            border: 1,
            borderColor: 'divider',
            borderRadius: 3,
            overflow: 'hidden',
          }}
        >
          <Box
            aria-hidden
            sx={{
              display: { xs: 'none', md: 'grid' },
              gridTemplateColumns: GRID,
              columnGap: 3,
              px: 2.5,
              py: 1.25,
              fontSize: 12,
              fontWeight: 600,
              color: 'text.secondary',
            }}
          >
            <span>Projeto</span>
            <span>Progresso</span>
            <Box component="span" sx={{ display: { md: 'none', lg: 'block' } }}>
              Seu papel
            </Box>
            <span>Equipe</span>
            <Box component="span" sx={{ display: { md: 'none', lg: 'block' } }}>
              Atividade
            </Box>
          </Box>
          {projects === null ? (
            <SkeletonRows />
          ) : projects.length === 0 ? (
            <EmptyState onCreate={() => setCreating(true)} />
          ) : (
            projects.map((project) => (
              <ProjectRow key={project.id} project={project} />
            ))
          )}
        </Box>
      )}

      <CreateProjectDialog
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(project, invites) => {
          setCreating(false)
          void reload()
          navigate(`/projetos/${project.id}`, { state: { invites } })
        }}
      />
    </Box>
  )
}
