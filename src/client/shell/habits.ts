export interface PluginOperationLike {
  readonly phase: string
  readonly reason: string
  readonly target: string | null
}

/** 窗口正在关时标上。热停用 / 卸载没有 pagehide。 */
export function listenPagehide(target: Pick<EventTarget, 'addEventListener' | 'removeEventListener'>): () => boolean {
  let unloading = false
  const mark = (): void => { unloading = true }
  target.addEventListener('pagehide', mark)
  return () => {
    target.removeEventListener('pagehide', mark)
    return unloading
  }
}

/** DSH 点卸载时会先发本包 `remove`/`started`；关掉「已开启」走 bundle，不算。 */
export function isOurUninstall(operation: PluginOperationLike, name: string): boolean {
  return operation.phase === 'started' && operation.reason === 'remove' && operation.target === name
}

/** 卸包会先热停用再 `pnpm remove`。轮询到不在才算卸完；一直在就是停用。 */
export async function waitUntilGone(options: {
  readonly stillInstalled: () => Promise<boolean>
  readonly wait: (ms: number) => Promise<void>
  readonly delayMs: number
  readonly tries: number
}): Promise<boolean> {
  for (let i = 0; i < options.tries; i += 1) {
    await options.wait(options.delayMs)
    try {
      if (!await options.stillInstalled()) return true
    } catch {
      return true
    }
  }
  return false
}

export const UNINSTALL_POLL_MS = 400
export const UNINSTALL_POLL_TRIES = 25
