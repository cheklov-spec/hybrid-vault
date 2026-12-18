// Inspect the whole post-execute envelope, not just its model-facing text.
// Match known credential echoes, not arbitrary transformations or attachment bytes.
// All scratch data is per call. Never log the input, the match or a caught error.
function variants(secret) {
  const bytes=Buffer.from(secret,'utf8')
  const hex=bytes.toString('hex')
  const base64=bytes.toString('base64')
  const url=encodeURIComponent(secret)
  const form=new URLSearchParams([['v',secret]]).toString().slice(2)
  const all=hex.replace(/../g,'%$&')
  const lowerEscapes=s=>s.replace(/%[A-F0-9]{2}/g,m=>m.toLowerCase())
  const json=JSON.stringify(secret).slice(1,-1)
  return new Set([secret,json,json.replaceAll('/','\\/'),url,lowerEscapes(url),form,lowerEscapes(form),
    all,all.toUpperCase(),hex,hex.toUpperCase(),base64,base64.replace(/=+$/,''),bytes.toString('base64url')])
}

/** Return false to withhold the entire result. No secret-bearing replacement. */
export function protectResult(result,secrets) {
  try {
    const patterns=new Set()
    for(const secret of typeof secrets==='string'?[secrets]:secrets) {
      if(secret==null || secret==='')continue
      if(typeof secret!=='string')return false
      for(const value of variants(secret))patterns.add(value)
    }
    if(!patterns.size)return true
    const unsafe=text=>{
      for(const p of patterns)if(text.includes(p))return true
      return false
    }
    const values=[],keys=[],textBlocks=[]
    // Do not call toJSON or getters. JSON-shaped shared subtrees are normal:
    // only a repeated ancestor is a cycle. Bound malformed and excessive inputs.
    const ancestors=new Set()
    let remaining=16*1024*1024,nodes=250000
    function visit(value,depth,key) {
      if(--nodes<0 || depth>128)return false
      if(value==null)return true
      if(typeof value==='string') {
        if((remaining-=value.length)<0)return false
        values.push(value)
        if(key==='text')textBlocks.push(value)
        return true
      }
      if(typeof value==='boolean'||typeof value==='number') {values.push(String(value));return true}
      if(typeof value!=='object' || ancestors.has(value))return false
      ancestors.add(value)
      const array=Array.isArray(value)
      for(const name of Object.getOwnPropertyNames(value)) {
        if(array && name==='length')continue
        const prop=Object.getOwnPropertyDescriptor(value,name)
        if(!prop || !Object.hasOwn(prop,'value'))return false
        if(!array) {
          if((remaining-=name.length)<0)return false
          keys.push(name)
        }
        if(!visit(prop.value,depth+1,name))return false
      }
      ancestors.delete(value)
      return true
    }
    if(!visit(result,0,''))return false
    // Text blocks have interleaved type tags (and sometimes metadata); check
    // their concatenated projection separately from nested JSON scalar values.
    return !unsafe(values.join('')) && !unsafe(keys.join('')) && !unsafe(textBlocks.join(''))
  } catch {return false}
}
