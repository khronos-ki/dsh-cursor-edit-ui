import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { forwardToWorkbench } from '../shell/claim-open.ts'
import type { DocumentBody, DocumentBodyProps, Translate } from '../types.ts'

/**
 * 只在 creator UI 模式下登记。dsh 把它挂进原右栏；它不渲染编辑器，
 * 只把文件交给工作台并关掉原右栏里那张隐藏标签，释放原右栏持有的目录监听句柄。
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
    const { tab } = props.useTabInfo()
    // dsh 复用已挂载的文档标签：同一文件再次点开只递增 revision，不重挂组件。
    const revision = tab.navigation.revision
    useEffect(() => {
      forwardToWorkbench(
        { sessionId, absolutePath, status: meta.status },
        { open, missing, close: () => { tab.actions?.close?.() } },
      )
    }, [absolutePath, sessionId, revision, meta.status, tab.actions])
    return <div className="dce-overlay">{t('forward.opened')}</div>
  }
}
