import { useEffect } from 'react'
import type { ReactNode } from 'react'
import type { DocumentBody, DocumentBodyProps, Translate } from '../types.ts'

/**
 * 只在 creator UI 模式下登记。dsh 把它挂进原右栏；它不渲染编辑器，
 * 只把文件交给工作台。不调用、不包装 dsh 的打开流程。
 */
export function createForwardBody(
  open: (sessionId: string, path: string) => void,
  missing: () => void,
  t: Translate,
): DocumentBody {
  return function ForwardToCreator(props: DocumentBodyProps): ReactNode {
    const { sessionId } = props
    const meta = props.useResource(props.resourceAddress)
    const absolutePath = meta.value?.absolutePath
    // dsh 复用已挂载的文档标签：同一文件再次点开只递增 revision，不重挂组件。
    const revision = props.useTabInfo().tab.navigation.revision
    useEffect(() => {
      if (absolutePath !== undefined) open(sessionId, absolutePath)
      else if (meta.status === 'failed') missing()
    }, [absolutePath, sessionId, revision, meta.status])
    return <div className="dce-overlay">{t('forward.opened')}</div>
  }
}
