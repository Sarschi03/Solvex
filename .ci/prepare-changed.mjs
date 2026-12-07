import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const [base, head = 'HEAD'] = process.argv.slice(2)
if (!base || !/^[a-f0-9]{40}$/i.test(base)) throw new Error('Provide the 40-character PR base SHA.')
if (head !== 'HEAD' && !/^[a-f0-9]{40}$/i.test(head)) throw new Error('Invalid head SHA.')
const files = execFileSync('git', ['diff', '--name-only', '--diff-filter=ACMR', '-z', `${base}...${head}`], { encoding: 'utf8' }).split('\0').filter(Boolean)
const root = process.cwd()
const code = files.filter(file => /\.(tsx?|[cm]?js)$/.test(file) && !/(^|\/)(node_modules|dist|coverage|generated|fixtures|quality-reports|megalinter-reports)\//.test(file))
for (const file of code) {
  const source = path.resolve(root, file)
  if (!source.startsWith(root + path.sep)) throw new Error('Changed path escaped repository.')
  const destination = path.join(root, 'quality-reports', 'changed', file)
  await mkdir(path.dirname(destination), { recursive: true })
  await writeFile(destination, await readFile(source))
}
await mkdir('quality-reports/changed', { recursive: true })
await writeFile('quality-reports/changed-files.json', JSON.stringify({ base, head, code }, null, 2))
console.log(`Prepared ${code.length} changed source files for duplication analysis.`)
