import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { explorerCommand, explorerSpawnOptions, runReveal, type RevealServices } from '../src/routes/reveal.ts'
import { parseRevealRequest } from '../src/shared/protocol.ts'

const scratch = mkdtempSync(join(tmpdir(), 'cui-reveal-'))
after(() => { rmSync(scratch, { recursive: true, force: true }) })

function services(cwd: string): RevealServices {
  return {
    sessions: { get: id => id === 's1' ? { header: { cwd } } : undefined },
    logger: { info: () => {}, warn: () => {} },
  }
}

async function codeOf(promise: Promise<unknown>): Promise<string | undefined> {
  try {
    await promise
    return undefined
  } catch (error) {
    return (error as { code?: string }).code
  }
}

test('请求校验：协议、会话、路径', () => {
  assert.deepEqual(parseRevealRequest({ protocol: 1, sessionId: 's', path: 'a.md' }), {
    ok: true, value: { protocol: 1, sessionId: 's', path: 'a.md' },
  })
  assert.equal(parseRevealRequest({ protocol: 2, sessionId: 's', path: 'a.md' }).ok, false)
  assert.equal(parseRevealRequest({ protocol: 1, sessionId: '', path: 'a.md' }).ok, false)
  assert.equal(parseRevealRequest({ protocol: 1, sessionId: 's', path: '' }).ok, false)
})

test('各平台打开命令：Windows 选中该项，mac 用 open -R，Linux 打开所在文件夹', () => {
  assert.deepEqual(explorerCommand('win32', 'C:\\book\\a.md', false), {
    command: 'explorer.exe', args: ['/select,"C:\\book\\a.md"'],
  })
  assert.deepEqual(explorerCommand('darwin', '/book/a.md', false), {
    command: 'open', args: ['-R', '/book/a.md'],
  })
  assert.deepEqual(explorerCommand('linux', '/book/a.md', false), {
    command: 'xdg-open', args: ['/book'],
  })
  assert.deepEqual(explorerCommand('linux', '/book/docs', true), {
    command: 'xdg-open', args: ['/book/docs'],
  })
})

test('在工作目录内存在的文件才打开；越界、找不到、只读会话也能看', async () => {
  const cwd = join(scratch, 'proj')
  mkdirSync(join(cwd, 'docs'), { recursive: true })
  writeFileSync(join(cwd, 'docs', 'a.md'), 'hi')
  const spawned: { command: string; args: readonly string[] }[] = []
  const spawn: RevealServices['spawn'] = (command, args) => {
    spawned.push({ command, args })
    return { unref() {} }
  }
  await runReveal(services(cwd), { protocol: 1, sessionId: 's1', path: join(cwd, 'docs', 'a.md') }, { spawn, platform: 'win32' })
  assert.equal(spawned.length, 1)
  assert.equal(spawned[0]?.command, 'explorer.exe')
  assert.match(spawned[0]?.args[0] ?? '', /[/]select,/u)
  assert.equal(await codeOf(runReveal(services(cwd), { protocol: 1, sessionId: 's1', path: join(cwd, 'ghost.md') }, { spawn, platform: 'win32' })), 'not-found')
  assert.equal(await codeOf(runReveal(services(cwd), { protocol: 1, sessionId: 's1', path: join(scratch, 'outside.md') }, { spawn, platform: 'win32' })), 'sandbox')
  assert.equal(await codeOf(runReveal(services(cwd), { protocol: 1, sessionId: 'nope', path: 'a.md' }, { spawn, platform: 'win32' })), 'bad-request')
})

test('宿主 Context 没有 spawn 服务：不读 services.spawn，用传入的打开函数', async () => {
  const cwd = join(scratch, 'ctx')
  mkdirSync(cwd, { recursive: true })
  writeFileSync(join(cwd, 'a.md'), 'x')
  const spawned: string[] = []
  const raw = services(cwd)
  const ctx = new Proxy(raw, {
    get(target, prop, receiver) {
      if (prop === 'spawn') throw new Error('cannot get property "spawn" without inject')
      return Reflect.get(target, prop, receiver)
    },
  })
  await runReveal(ctx, { protocol: 1, sessionId: 's1', path: join(cwd, 'a.md') }, {
    spawn: (command) => { spawned.push(command); return { unref() {} } },
    platform: 'win32',
  })
  assert.deepEqual(spawned, ['explorer.exe'])
})

test('Windows spawn 不隐藏、不 detach，否则资源管理器开在应用后面', () => {
  const win = explorerSpawnOptions('win32')
  assert.equal('windowsHide' in win && win.windowsHide, false)
  assert.equal('detached' in win && win.detached, false)
  assert.equal(win.windowsVerbatimArguments, true)
  const mac = explorerSpawnOptions('darwin')
  assert.equal(mac.detached, true)
  assert.equal(mac.windowsVerbatimArguments, undefined)
})

test('有 showItemInFolder 时走它，不 spawn：窗口能到前台', async () => {
  const cwd = join(scratch, 'fg')
  mkdirSync(cwd, { recursive: true })
  writeFileSync(join(cwd, 'a.md'), 'x')
  const spawned: string[] = []
  const shown: string[] = []
  await runReveal(services(cwd), { protocol: 1, sessionId: 's1', path: join(cwd, 'a.md') }, {
    spawn: (command) => { spawned.push(command); return { unref() {} } },
    showItemInFolder: (absolute) => { shown.push(absolute) },
    platform: 'win32',
  })
  assert.deepEqual(spawned, [])
  assert.deepEqual(shown, [join(cwd, 'a.md')])
})

test('showItemInFolder 失败时退回 spawn', async () => {
  const cwd = join(scratch, 'fallback')
  mkdirSync(cwd, { recursive: true })
  writeFileSync(join(cwd, 'a.md'), 'x')
  const spawned: string[] = []
  await runReveal(services(cwd), { protocol: 1, sessionId: 's1', path: join(cwd, 'a.md') }, {
    spawn: (command) => { spawned.push(command); return { unref() {} } },
    showItemInFolder: () => { throw new Error('no electron') },
    platform: 'win32',
  })
  assert.deepEqual(spawned, ['explorer.exe'])
})
