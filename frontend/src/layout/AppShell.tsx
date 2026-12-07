import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined'
import LightModeOutlined from '@mui/icons-material/LightModeOutlined'
import LogoutOutlined from '@mui/icons-material/LogoutOutlined'
import MenuRounded from '@mui/icons-material/MenuRounded'
import MoreHorizRounded from '@mui/icons-material/MoreHorizRounded'
import PersonOutlineRounded from '@mui/icons-material/PersonOutlineRounded'
import SpaceDashboardOutlined from '@mui/icons-material/SpaceDashboardOutlined'
import Box from '@mui/material/Box'
import ButtonBase from '@mui/material/ButtonBase'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import ListItemIcon from '@mui/material/ListItemIcon'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import { useColorScheme } from '@mui/material/styles'
import Typography from '@mui/material/Typography'
import { useCallback, useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router'
import { logout } from '../api/auth'
import { ApiError } from '../api/client'
import { listProjects, type ProjectSummary } from '../api/projects'
import { Logo } from '../components/Logo'
import { UserAvatar } from '../components/UserAvatar'
import { useSession } from '../session/SessionContext'
import { ProjectsContext } from './ProjectsContext'

export const SIDEBAR_WIDTH = 248

const navItemSx = {
  display: 'flex',
  alignItems: 'center',
  gap: 1.25,
  width: '100%',
  minHeight: 36,
  px: 1.25,
  borderRadius: 1.5,
  color: 'rgba(233,236,243,.78)',
  fontSize: 14,
  fontWeight: 500,
  textDecoration: 'none',
  justifyContent: 'flex-start',
  transition: 'background-color 150ms, color 150ms',
  '&:hover': { bgcolor: 'rgba(255,255,255,.06)', color: '#fff' },
  '&.active': { bgcolor: 'rgba(255,255,255,.1)', color: '#fff' },
  '&:focus-visible': { outline: '2px solid #7091FF', outlineOffset: 1 },
} as const

function ProjectMark({ name }: { name: string }) {
  return (
    <Box
      aria-hidden
      sx={{
        width: 20,
        height: 20,
        flex: 'none',
        borderRadius: 1,
        display: 'grid',
        placeItems: 'center',
        fontSize: 11,
        fontWeight: 700,
        bgcolor: 'rgba(112,145,255,.22)',
        color: '#C9D5FF',
      }}
    >
      {name.trim()[0]?.toUpperCase()}
    </Box>
  )
}

function UserMenu() {
  const { user } = useSession()
  const navigate = useNavigate()
  const { mode, systemMode, setMode } = useColorScheme()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const current = mode === 'system' ? systemMode : mode

  async function handleLogout() {
    setAnchor(null)

    try {
      await logout()
    } finally {
      navigate('/login', { replace: true })
    }
  }

  return (
    <>
      <ButtonBase
        onClick={(event) => setAnchor(event.currentTarget)}
        aria-label="Abrir menu da conta"
        sx={{ ...navItemSx, minHeight: 48, gap: 1.25 }}
      >
        <UserAvatar person={user} size={30} tooltip={false} />
        <Box sx={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
          <Typography
            noWrap
            sx={{ fontSize: 14, fontWeight: 600, color: '#fff' }}
          >
            {user.name}
          </Typography>
          <Typography
            noWrap
            sx={{ fontSize: 12, color: 'rgba(233,236,243,.6)' }}
          >
            @{user.username}
          </Typography>
        </Box>
        <MoreHorizRounded fontSize="small" />
      </ButtonBase>
      <Menu
        anchorEl={anchor}
        open={anchor !== null}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <MenuItem
          onClick={() => {
            setAnchor(null)
            navigate('/perfil')
          }}
        >
          <ListItemIcon>
            <PersonOutlineRounded fontSize="small" />
          </ListItemIcon>
          Perfil
        </MenuItem>
        <MenuItem
          onClick={() => {
            setMode(current === 'dark' ? 'light' : 'dark')
            setAnchor(null)
          }}
        >
          <ListItemIcon>
            {current === 'dark' ? (
              <LightModeOutlined fontSize="small" />
            ) : (
              <DarkModeOutlined fontSize="small" />
            )}
          </ListItemIcon>
          {current === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'}
        </MenuItem>
        <MenuItem onClick={handleLogout}>
          <ListItemIcon>
            <LogoutOutlined fontSize="small" />
          </ListItemIcon>
          Sair
        </MenuItem>
      </Menu>
    </>
  )
}

function Sidebar({
  projects,
  onNavigate,
}: {
  projects: ProjectSummary[] | null
  onNavigate?: () => void
}) {
  return (
    <Box
      component="nav"
      aria-label="Navegação principal"
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'nexo.sidebar',
        color: 'nexo.sidebarText',
        px: 1.5,
        py: 2,
      }}
    >
      <Box sx={{ px: 1, pb: 2.5 }}>
        <Logo color="inherit" />
      </Box>

      <Box
        component={NavLink}
        to="/projetos"
        end
        onClick={onNavigate}
        sx={navItemSx}
      >
        <SpaceDashboardOutlined sx={{ fontSize: 19 }} />
        Projetos
      </Box>
      <Box component={NavLink} to="/perfil" onClick={onNavigate} sx={navItemSx}>
        <PersonOutlineRounded sx={{ fontSize: 19 }} />
        Perfil
      </Box>

      <Typography
        component="h2"
        sx={{
          mt: 3,
          mb: 0.75,
          px: 1.25,
          fontSize: 12,
          fontWeight: 600,
          color: 'rgba(233,236,243,.5)',
        }}
      >
        Seus projetos
      </Typography>
      <Box
        component="ul"
        sx={{
          listStyle: 'none',
          m: 0,
          p: 0,
          overflowY: 'auto',
          flex: 1,
          minHeight: 0,
        }}
      >
        {projects?.map((project) => (
          <li key={project.id}>
            <Box
              component={NavLink}
              to={`/projetos/${project.id}`}
              onClick={onNavigate}
              sx={navItemSx}
            >
              <ProjectMark name={project.name} />
              <Box
                component="span"
                sx={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {project.name}
              </Box>
            </Box>
          </li>
        ))}
        {projects?.length === 0 && (
          <Typography
            sx={{ px: 1.25, fontSize: 13, color: 'rgba(233,236,243,.5)' }}
          >
            Nenhum projeto ainda.
          </Typography>
        )}
      </Box>

      <Box sx={{ pt: 1.5, borderTop: '1px solid rgba(255,255,255,.08)' }}>
        <UserMenu />
      </Box>
    </Box>
  )
}

// Moldura das telas internas: barra lateral escura fixa no desktop e gaveta
// no celular.
export function AppShell() {
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const reload = useCallback(async () => {
    try {
      const data = await listProjects()
      setProjects(data.projects)
      setError(null)
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'Ocorreu um erro inesperado.',
      )
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  return (
    <ProjectsContext.Provider value={{ projects, error, reload }}>
      <Box
        sx={{
          display: 'flex',
          minHeight: '100dvh',
          bgcolor: 'background.default',
        }}
      >
        <Box
          sx={{
            display: { xs: 'none', md: 'block' },
            width: SIDEBAR_WIDTH,
            flex: 'none',
            position: 'sticky',
            top: 0,
            height: '100dvh',
          }}
        >
          <Sidebar projects={projects} />
        </Box>
        <Drawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          sx={{ display: { md: 'none' } }}
          slotProps={{ paper: { sx: { width: 280, border: 0 } } }}
        >
          <Sidebar
            projects={projects}
            onNavigate={() => setDrawerOpen(false)}
          />
        </Drawer>

        <Box
          sx={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <Box
            sx={{
              display: { xs: 'flex', md: 'none' },
              alignItems: 'center',
              gap: 1,
              px: 1,
              height: 56,
              borderBottom: 1,
              borderColor: 'divider',
              bgcolor: 'background.paper',
              position: 'sticky',
              top: 0,
              zIndex: 5,
            }}
          >
            <IconButton
              aria-label="Abrir menu"
              onClick={() => setDrawerOpen(true)}
            >
              <MenuRounded />
            </IconButton>
            <Logo />
          </Box>
          <Outlet />
        </Box>
      </Box>
    </ProjectsContext.Provider>
  )
}
