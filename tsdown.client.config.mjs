import { readFileSync } from 'node:fs'
import { defineConfig } from 'tsdown'

const { name } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))

// dsh 的模块系统只认 `__ModuleLoader__.load({ id, factory })`：id 必须等于包名，
// factory 收到的 require 只能解析平台共享模块（react 等），所以它们必须留作外部依赖；
// 其余运行时依赖（marked）必须打进来，否则产物里留下 require 会在 dsh 里解析失败。
export default defineConfig({
  entry: { client: 'src/client/index.tsx' },
  tsconfig: 'tsconfig.client.json',
  format: 'cjs',
  inputOptions: { platform: 'browser' },
  target: 'es2023',
  outDir: 'lib',
  clean: false,
  dts: false,
  sourcemap: false,
  deps: { neverBundle: ['react', 'react/jsx-runtime', 'react-dom', '@deepseek-ai/dsh-client-ui-primitives'], alwaysBundle: ['marked'] },
  outExtensions: () => ({ js: '.js' }),
  outputOptions: {
    banner: `window.__ModuleLoader__.load({\n\tid: ${JSON.stringify(name)},\n\tfactory: (require) => {\n\t\tvar module = { exports: {} };\n\t\tvar exports = module.exports;`,
    footer: '\t\treturn module.exports;\n\t}\n});',
  },
})
