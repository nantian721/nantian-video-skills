import config from '../docs/prompt-motion.json'

export const pmRoot='prompt-motion'
export const pm=config
const tags=new Map(pm.tags)
const allowed=(list,s)=>s==='all'||list.some(([key])=>key===s)
const slugPattern=/^[a-z0-9][a-z0-9_-]{0,92}-[a-f0-9]{6,10}$/
const serialize=({type,tag,model})=>{
  const q=new URLSearchParams()
  for (const [key,val] of Object.entries({type,tag,model})) {
    if(val&&val!=='all')q.set(key,val)
  }
  return q.size?'?'+q.toString():''
}
export function filterKey(filters){
  return pmRoot+(serialize(filters)||'?all')
}
function customName(slug){
  try{return localStorage.getItem('nantian.motion.name.'+slug)?.slice(0,64).replace(/[\x00-\x1f]/g,' ').trim()}catch{return ''}
}
export function getMotion(key){
  if(typeof key!=='string')return null
  if(key.startsWith(pmRoot+'/')){
    const slug=key.slice(pmRoot.length+1)
    if(!slugPattern.test(slug))return null
    const skill=pm.skills.find(x=>x.slug===slug)
    const curated=skill||(slug===pm.example.slug?pm.example:null)
    const title=curated?.title||customName(slug)||slug
    const info=skill?skill.name+' · @'+skill.author:curated?'@'+curated.author:'Prompt Motion'
    return {key,slug,skill,title,info,custom:!curated,url:pm.origin+slug,kind:skill?'关联技能':'案例',keyword:[title,slug,info,skill?.repo,skill?.about,skill?.model,skill?.tags.join(' '),skill?.tags.map(tag=>tags.get(tag)).join(' '),'Prompt Motion'].join(' ').toLowerCase()}
  }
  if(key!==pmRoot&&!key.startsWith(pmRoot+'?'))return null
  const q=new URLSearchParams(key.split('?')[1]||'')
  const f=key===pmRoot?pm.defaults:{tag:q.get('tag')||'all',type:q.get('type')||'all',model:q.get('model')||'all'}
  if(!allowed(pm.tags,f.tag)||!allowed(pm.models,f.model)||!allowed(pm.types,f.type))return null
  const title=[tags.get(f.tag)||'全部主题',new Map(pm.models).get(f.model),new Map(pm.types).get(f.type)].filter(Boolean).join(' · ')
  return {key:filterKey(f),filters:f,title,url:pm.origin+serialize(f),info:'Prompt Motion · 筛选入口',kind:'筛选',keyword:(title+' Prompt Motion '+f.tag).toLowerCase()}
}
export function fromInput(raw){
  const value=raw.trim()
  if(slugPattern.test(value))return getMotion(pmRoot+'/'+value)
  try{
    const u=new URL(value)
    if(u.origin!==new URL(pm.origin).origin||u.username||u.password)return null
    const slug=u.pathname.replace(/^\/|\/$/g,'')
    if(slug)return slugPattern.test(slug)?getMotion(pmRoot+'/'+slug):null
    return getMotion(pmRoot+(u.search||'?all'))
  }catch{return null}
}
export const linkedKey=entry=>pmRoot+'/'+entry.slug
