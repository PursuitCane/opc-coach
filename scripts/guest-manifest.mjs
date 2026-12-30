import fs from 'node:fs'
import {createHash} from 'node:crypto'
const files = {}
for (const name of fs.readdirSync('dist', {recursive:true})) {
  const path = 'dist/' + name
  if (fs.lstatSync(path).isFile()) {
    files[name] = createHash('sha256').update(fs.readFileSync(path)).digest('hex')
  }
}
fs.writeFileSync('dist/manifest.json', JSON.stringify({revision:process.env.GITHUB_SHA, files}))
