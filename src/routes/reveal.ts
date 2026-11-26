import { spawn as nodeSpawn } from 'node:child_process'
import { lstat } from 'node:fs/promises'
import { createRequire } from 'node:module'
import * as nodePath from 'node:path'
import { RemoteError } from '@deepseek-ai/dsh-typert-protocol'
import type { HostServices } from '../host-types.ts'
import { containedPath } from '../shared/paths.ts'
import { parseRevealRequest, type FsFailureCode } from '../shared/protocol.ts'

export type RevealSpawn = (command: string, args: readonly string[]) => { unref(): void }

export type RevealServices = Pick<HostServices, 'sessions' | 'logger'>

export interface RevealOptions {
  readonly spawn?: RevealSpawn
  /** Electron `shell.showItemInFolder`：会把已打开的资源管理器提到前台。 */
  readonly showItemInFolder?: (absolute: string) => void
  readonly platform?: NodeJS.Platform
}

export interface ExplorerSpawnOptions {
  readonly stdio: 'ignore'
  readonly detached?: boolean
  readonly windowsVerbatimArguments?: boolean
}

function fail(code: FsFailureCode, message: string): RemoteError {
  return new RemoteError(code, message, {})
}

function errnoOf(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null || !('code' in error)) return undefined
  const { code } = error as { readonly code?: unknown }
  return typeof code === 'string' ? code : undefined
}

/** 只打开系统文件管理器，不改文件。只读会话也可以。 */
export function explorerCommand(platform: NodeJS.Platform, absolute: string, isDirectory: boolean): {
  readonly command: string
  readonly args: readonly string[]
} {
  if (platform === 'win32') return { command: 'explorer.exe', args: [`/select,"${absolute}"`] }
  if (platform === 'darwin') return { command: 'open', args: ['-R', absolute] }
  return { command: 'xdg-open', args: [isDirectory ? absolute : nodePath.dirname(absolute)] }
}

/** Windows 不能 hide / detach：子进程没有前台权限，窗口会开在 dsh 后面。 */
export function explorerSpawnOptions(platform: NodeJS.Platform): ExplorerSpawnOptions {
  if (platform === 'win32') return { stdio: 'ignore', windowsVerbatimArguments: true }
  return { detached: true, stdio: 'ignore' }
}

function electronShowItemInFolder(): ((absolute: string) => void) | undefined {
  try {
    const electron = createRequire(import.meta.url)('electron') as {
      readonly shell?: { readonly showItemInFolder?: (path: string) => void }
    }
    const show = electron.shell?.showItemInFolder
    return show === undefined ? undefined : (absolute) => { show(absolute) }
  } catch {
    return undefined
  }
}

function defaultSpawn(command: string, args: readonly string[]): { unref(): void } {
  const child = nodeSpawn(command, [...args], explorerSpawnOptions(process.platform))
  child.unref()
  return child
}

export async function runReveal(services: RevealServices, args: unknown, options: RevealOptions = {}): Promise<void> {
  const parsed = parseRevealRequest(args)
  if (!parsed.ok) throw fail('bad-request', parsed.message)
  const { sessionId, path } = parsed.value
  const session = services.sessions.get(sessionId)
  const cwd = session?.header.cwd
  if (session === undefined || cwd === undefined) {
    throw fail('bad-request', `session "${sessionId}" is not live or has no working directory`)
  }
  const absolute = containedPath(cwd, path, nodePath)
  if (absolute === undefined) throw fail('sandbox', `"${path}" is outside the session working directory`)
  let isDirectory = false
  try {
    isDirectory = (await lstat(absolute)).isDirectory()
  } catch (error) {
    if (errnoOf(error) === 'ENOENT') throw fail('not-found', `nothing at "${absolute}"`)
    throw fail('fs-failed', error instanceof Error ? error.message : String(error))
  }
  const show = options.showItemInFolder ?? (options.spawn === undefined ? electronShowItemInFolder() : undefined)
  if (show !== undefined) {
    try {
      show(absolute)
      return
    } catch {
      // Electron 不可用或调用失败时退回 spawn。
    }
  }
  const { command, args: cmdArgs } = explorerCommand(options.platform ?? process.platform, absolute, isDirectory)
  // 不要读 services.spawn：宿主是 cordis Context，未 inject 的属性会抛 without inject。
  const spawn = options.spawn ?? defaultSpawn
  try {
    spawn(command, cmdArgs).unref()
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    services.logger.warn('dsh-cursor-edit-ui: reveal %s 失败：%s', absolute, message)
    throw fail('fs-failed', message)
  }
}
