import AudioFileOutlined from '@mui/icons-material/AudioFileOutlined'
import CodeOutlined from '@mui/icons-material/CodeOutlined'
import DescriptionOutlined from '@mui/icons-material/DescriptionOutlined'
import FolderZipOutlined from '@mui/icons-material/FolderZipOutlined'
import ImageOutlined from '@mui/icons-material/ImageOutlined'
import InsertDriveFileOutlined from '@mui/icons-material/InsertDriveFileOutlined'
import PictureAsPdfOutlined from '@mui/icons-material/PictureAsPdfOutlined'
import SlideshowOutlined from '@mui/icons-material/SlideshowOutlined'
import TableChartOutlined from '@mui/icons-material/TableChartOutlined'
import VideoFileOutlined from '@mui/icons-material/VideoFileOutlined'
import type { SvgIconProps } from '@mui/material/SvgIcon'
import type { ComponentType } from 'react'
import { type FileKind, fileKind } from '../../lib/files'

const ICONS: Record<FileKind, ComponentType<SvgIconProps>> = {
  image: ImageOutlined,
  pdf: PictureAsPdfOutlined,
  document: DescriptionOutlined,
  spreadsheet: TableChartOutlined,
  presentation: SlideshowOutlined,
  archive: FolderZipOutlined,
  audio: AudioFileOutlined,
  video: VideoFileOutlined,
  code: CodeOutlined,
  other: InsertDriveFileOutlined,
}

// Ícone pelo tipo do arquivo (PDF, planilha, áudio...).
export function FileIcon({
  mimeType,
  fileName,
  ...props
}: SvgIconProps & { mimeType: string; fileName: string }) {
  const Icon = ICONS[fileKind(mimeType, fileName)]

  return <Icon {...props} />
}
