import {resolve,relative,isAbsolute} from 'node:path'

const refusal='Vault values are private. Offer vault_private_view for owner-only viewing or copying. Do not retry via another tool.'
const marker=/\[vault:sec_[0-9a-f]{24}\]|hv:ref:v1:sec_[0-9a-f]{24}|\bhybridVault\/(?:reveal|unlock|backup)\b/i
const shell=new Set(['bash','pwsh','powershell','run_code','cua_run_code','terminal_write','terminal_send'])
const clipboard=/\b(?:pbpaste|pbcopy|xclip|xsel|wl-copy|wl-paste|Get-Clipboard|Set-Clipboard)\b|(?:navigator\s*\.\s*clipboard|NSPasteboard|generalPasteboard|pyperclip)\b|\bthe\s+clipboard\b/i
const sinks=new Set(['write','edit','apply_patch','present','read','read_image','glob','grep','web_fetch','web_search','schedule_create','schedule_edit'])

// Defense in depth for explicit operations, not a sandbox or shell parser.
// No clipboard reads, no secret comparisons, and no logging of tool arguments.
export function privacyGuard(dir){
  const root=resolve(dir)
  const inside=path=>{
    if(typeof path!=='string'||!path)return false
    const tail=relative(root,resolve(path))
    return tail==='' || (tail!=='..' && !tail.startsWith('../') && !tail.startsWith('..\\') && !isAbsolute(tail))
  }
  return ({name,arguments:args})=>{
    if(!shell.has(name) && !sinks.has(name))return
    const paths=[args?.file_path,args?.path,args?.workdir,...(Array.isArray(args?.files)?args.files.map(f=>f?.path):[])]
    if(paths.some(inside))return refusal
    // Shell clipboard commands can read an owner-copied secret even after lock.
    const source=shell.has(name)?[args?.command,args?.code,args?.input,args?.text].filter(x=>typeof x==='string').join('\n'):''
    if(source && (clipboard.test(source)||source.includes(root)||/(?:~|\$HOME|\$\{HOME\})\/\.dsh\/hybrid-vault\b/.test(source)))return refusal
    const serialized=JSON.stringify(args??{})
    if(marker.test(serialized) || serialized.includes(root) || /(?:^|[\\/])\.credentials\.ya?ml\b/i.test(serialized))return refusal
  }
}
