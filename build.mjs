/** ساخت پلاگین dsh-file-download: کپی نیمهٔ Host و بسته‌بندی نیمهٔ مرورگر در قالب lazy-CJS. */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const outDir = join(here, 'lib')
const PACKAGE_NAME = 'dsh-file-download'
await mkdir(outDir, { recursive: true })

await writeFile(join(outDir, 'index.js'), await readFile(join(here, 'src/host/index.js'), 'utf8'), 'utf8')

let client = await readFile(join(here, 'src/client/index.js'), 'utf8')
const exported = []
client = client.replace(/^export (const|function|class) ([A-Za-z0-9_$]+)/gm, (_m, kind, name) => {
  exported.push(name)
  return `${kind} ${name}`
})
if (/^\s*(import|export)\s/m.test(client)) throw new Error('client bundle still contains an ESM statement')

const body = [
  `window.__ModuleLoader__.load({id:${JSON.stringify(PACKAGE_NAME)},factory:require=>{`,
  'var module={exports:{}};var exports=module.exports;',
  client,
  ...exported.map(name => `exports.${name}=${name};`),
  'return module.exports}});',
].join('\n')
await writeFile(join(outDir, 'client.js'), body, 'utf8')
console.log(`built lib/index.js and lib/client.js (exports: ${exported.join(', ')})`)
