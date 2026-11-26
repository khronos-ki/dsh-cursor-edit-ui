import * as primitives from '@deepseek-ai/dsh-client-ui-primitives'
import type { ReactNode } from 'react'

function SketchFolder({ open }: { readonly open: boolean }): ReactNode {
  return (
    <svg className="cui-icon cui-icon-folder" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"
        d={open ? 'M1.5 4.5v8h11l2-5.5H4l-2.5 5.5M1.5 4.5V3h4l1.5 1.5h5.5V7' : 'M1.5 3h4l1.5 1.5h7.5v8h-13z'} />
    </svg>
  )
}

function SketchFile(): ReactNode {
  return (
    <svg className="cui-icon cui-icon-file" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" d="M3.5 1.5h6l3 3v10h-9zM9.5 1.5v3h3" />
    </svg>
  )
}

/** 与 dsh 自带文件树同款：文件夹开 / 合两种，文件按类型着色。 */
export function EntryIcon({ name, type, expanded }: { readonly name: string; readonly type: 'file' | 'directory' | 'other'; readonly expanded: boolean }): ReactNode {
  if (type === 'directory') {
    const Folder = expanded ? primitives.IconFolderOpenRegular : primitives.IconFolderCloseRegular
    return Folder === undefined ? <SketchFolder open={expanded} /> : <Folder size={16} className="cui-icon cui-icon-folder" />
  }
  const { FileTypeIcon, classifyFileType } = primitives
  if (FileTypeIcon === undefined || classifyFileType === undefined) return <SketchFile />
  return <FileTypeIcon kind={classifyFileType(name)} size={16} className="cui-icon" />
}

export function RefreshIcon(): ReactNode {
  const Refresh = primitives.IconRefreshOutlineRegular
  if (Refresh !== undefined) return <Refresh size={14} className="cui-icon" />
  return (
    <svg className="cui-icon" width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"
        d="M14.5 8A6.5 6.5 0 1 1 13 3.6L14.5 5.1M14.5 1.5V5.1H10.9" />
    </svg>
  )
}
