// 开发期验证：连到用 --remote-debugging-port=9333 启动的 DeepSeek Harness 页面。
//   node scripts/cdp.mjs eval "<表达式>"     打印 JSON 结果（支持 await）；"@文件" 从文件读表达式
//   node scripts/cdp.mjs shot <out.png>       整窗截图
const PORT = process.env.DSH_CDP_PORT ?? '9333'

async function pageSocket() {
  const targets = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()
  const page = targets.find(t => t.type === 'page' && t.url.startsWith('dsh-app://'))
  if (page === undefined) throw new Error('no dsh-app page; start dsh with scripts/restart-dsh.ps1')
  return page.webSocketDebuggerUrl
}

async function session() {
  const ws = new WebSocket(await pageSocket())
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject })
  let id = 0
  const pending = new Map()
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data)
    const waiter = pending.get(msg.id)
    if (waiter === undefined) return
    pending.delete(msg.id)
    if (msg.error) waiter.reject(new Error(msg.error.message))
    else waiter.resolve(msg.result)
  }
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    id += 1
    pending.set(id, { resolve, reject })
    ws.send(JSON.stringify({ id, method, params }))
  })
  return { send, close: () => ws.close() }
}

const [command, arg] = process.argv.slice(2)
const cdp = await session()
try {
  if (command === 'eval') {
    const { readFile } = await import('node:fs/promises')
    const expression = arg.startsWith('@') ? await readFile(arg.slice(1), 'utf8') : arg
    const result = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (result.exceptionDetails) {
      console.error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text)
      process.exitCode = 1
    } else {
      console.log(JSON.stringify(result.result.value, null, 2))
    }
  } else if (command === 'shot') {
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' })
    const { writeFile } = await import('node:fs/promises')
    await writeFile(arg, Buffer.from(data, 'base64'))
    console.log(`wrote ${arg}`)
  } else {
    console.error('usage: node scripts/cdp.mjs eval "<expr>" | shot <out.png>')
    process.exitCode = 2
  }
} finally {
  cdp.close()
}
