import assert from 'node:assert/strict'
import { test } from 'node:test'
import { openQuote, type OpenQuoteDeps } from '../src/client/quote/open-quote.ts'

function fakes(text: string | undefined, opened = true) {
  const log: string[] = []
  const deps: OpenQuoteDeps = {
    openFile: async (sessionId, path) => { log.push(`open ${sessionId} ${path}`); return opened ? `key:${path}` : undefined },
    text: key => { log.push(`text ${key}`); return text },
    showEditor: (key) => { log.push(`show ${key}`) },
    reveal: (key, range) => { log.push(`reveal ${key} ${String(range.startLine)}:${String(range.startColumn)}-${String(range.endLine)}:${String(range.endColumn)}`) },
    notify: (kind) => { log.push(`notify ${kind}`) },
  }
  return { deps, log }
}

test('打开文件并选中那几行', async () => {
  const { deps, log } = fakes('a\nb\nc\nd')
  await openQuote(deps, 's1', { path: 'E:\\book\\x.md', start: 2, end: 3, text: 'b\nc' })
  assert.deepEqual(log, ['open s1 E:\\book\\x.md', 'show key:E:\\book\\x.md', 'text key:E:\\book\\x.md', 'reveal key:E:\\book\\x.md 2:1-3:2'])
})

test('行号对不上时按原文就近找', async () => {
  const { deps, log } = fakes('new\na\nb\nc')
  await openQuote(deps, 's1', { path: 'x.md', start: 2, end: 3, text: 'b\nc' })
  assert.equal(log.at(-1), 'reveal key:x.md 3:1-4:2')
})

test('原文找不到：只打开文件并提示', async () => {
  const { deps, log } = fakes('全改了')
  await openQuote(deps, 's1', { path: 'x.md', start: 2, end: 3, text: 'b\nc' })
  assert.deepEqual(log, ['open s1 x.md', 'show key:x.md', 'text key:x.md', 'notify not-found'])
})

test('打不开（读失败已由打开流程报错）：不再选中也不再提示', async () => {
  const { deps, log } = fakes('a', false)
  await openQuote(deps, 's1', { path: 'x.md', start: 1, end: 1, text: 'a' })
  assert.deepEqual(log, ['open s1 x.md'])
})
