import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const root=new URL('../',import.meta.url)
const read=name=>readFileSync(new URL(name,root),'utf8')
const src=read('client.js')
const start='    // SHIELD_SOURCE_START\n',end='    // SHIELD_SOURCE_END'
const i=src.indexOf(start),j=src.indexOf(end)
if (i<0 || j<=i || src.lastIndexOf(start)!==i || src.lastIndexOf(end)!==j) throw Error('Invalid Shield boundaries')
const body=read('shield-scanner.js').trimEnd().split('\n').map(s=>s?'    '+s:'').join('\n')+'\n'+['shield-ui.js','credential-ui.js','access-ui.js','mcp-ui.js','private-view.js'].map(x=>read(x).trimEnd()).join('\n')+'\n'
const next=src.slice(0,i+start.length)+body+src.slice(j)
if (process.argv.includes('--check')) {
  if (next!==src) throw Error('Regenerate Shield: node scripts/build-shield.mjs')
} else writeFileSync(fileURLToPath(new URL('client.js',root)),next)
