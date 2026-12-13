import config from '../docs/prompt-motion.json'

export const pmRoot='prompt-motion'
export const pm=config
const tags=new Map(pm.tags)
export const allMotion={tag:'all',model:'all',type:'all',play:'all'}
const cases=new Map(pm.cases.map(c=>[c.slug,c]))
const allowed=(list,s)=>s==='all'||list.some(([key])=>key===s)
const slugPattern=/^[a-z0-9][a-z0-9_-]{0,92}-[a-f0-9]{6,10}$/
const serialize=({type,tag,model,play})=>{
  const q=new URLSearchParams()
  for (const [key,val] of Object.entries({type,tag,model,play})) {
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
    const curated=cases.get(slug)||skill
    const title=customName(slug)||curated?.title||slug
    const info=skill?skill.name+' · @'+skill.author:curated?'@'+curated.handle:'Prompt Motion'
    return {key,slug,skill,title,info,custom:!curated,url:pm.origin+slug,kind:skill?'关联技能':'案例',keyword:[title,slug,info,skill?.repo,skill?.about,skill?.model,skill?.tags.join(' '),skill?.tags.map(tag=>tags.get(tag)).join(' '),'Prompt Motion'].join(' ').toLowerCase()}
  }
  if(key!==pmRoot&&!key.startsWith(pmRoot+'?'))return null
  const q=new URLSearchParams(key.split('?')[1]||'')
  const f=key===pmRoot?allMotion:{tag:q.get('tag')||'all',type:q.get('type')||'all',model:q.get('model')||'all',play:q.get('play')||'all'}
  if(!['all','inline','outside'].includes(f.play)||!allowed(pm.tags,f.tag)||!allowed(pm.models,f.model)||!allowed(pm.types,f.type))return null
  const title=[tags.get(f.tag)||'全部主题',new Map(pm.models).get(f.model),new Map(pm.types).get(f.type),({inline:'可直接播放',outside:'原站观看'})[f.play]].filter(Boolean).join(' · ')
  return {key:filterKey(f),filters:f,title,url:pm.origin+serialize({...f,play:undefined}),info:'Prompt Motion · 筛选入口',kind:'筛选',keyword:(title+' Prompt Motion '+f.tag).toLowerCase()}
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

const directions={
  promo:'先交代使用场景，再跟随一次真实操作呈现结果。保持控件位置连续，重要文案停留到能读完。',
  motion:'用同一处视觉锚点连接前后构图。起步短促，接近落点时减速，保留一拍完整定格。',
  story:'固定角色造型与光源方向，用远景交代环境，近景表现转折，让结尾呼应开场。',
  music:'先按主拍划分段落，把主要动作落在强拍，间奏降低运动密度，最后一拍收住。',
  explainer:'先提出一个问题，再逐步展示过程与结论。每次只突出一个概念，数字与单位同屏出现。',
  editing:'按动作方向匹配相邻镜头，快速段后留一处较长镜头，保证主体可辨认。',
  shorts:'前两秒给出明确的观看理由。每屏只讲一个要点，字幕限定两行，避开底部操作区。',
  craft:'先展示完成效果，再拆解关键步骤。用同一素材做前后对比，最后回放一遍完整流程。'
}
function ratio(w,h){
  const gcd=(a,b)=>b?gcd(b,a%b):a
  const d=gcd(w,h)
  return w/d+'∶'+h/d
}
export function caseRows(categories){
  let native=0,external=0
  return pm.cases.map(c=>{
    const ref=getMotion(linkedKey(c)),category=categories[c.kind]
    const subjects=c.tags.map(t=>tags.get(t))
    const prompt='请制作一段以「'+c.title+'」为主题的'+category+'短片，画幅 '+ratio(c.w,c.h)+'。\n'+
      c.brief+'。\n'+directions[c.kind]+(subjects.length?'\n可参考的视觉元素有'+subjects.join('、')+'。':'')
    const keyword=[ref.keyword,c.title,c.brief,category,c.engine,c.model,...subjects,...c.tags,
      c.tags.includes('product-ui')?'产品 UI':'',c.types.includes('prompt')?'提示词 prompt':'',ref.skill?'技能 skill':''].join(' ').toLowerCase()
    return {key:ref.key,id:ref.title,name:ref.title,slug:ref.title,owner:'@'+c.handle,category,kind:c.kind,
      url:ref.url,desc:c.brief,pm:c,skill:ref.skill,prompt,keyword,rank:c.video?(native++ + .5):5000+external++,count:c.video?1:0,
      clips:[c.video?{type:'video',source:'motion',src:c.video,original:c.video,poster:c.poster,preview:c.preview,duration:c.duration,
        w:c.w,h:c.h,title:c.title,codec:'MP4'}:{type:'link',source:'motion',original:ref.url,platform:'Prompt Motion',title:c.title}]}
  })
}
export function fitsCase(c,f){
  return !!c&&(!f.play||f.play==='all'||(f.play==='inline')===Boolean(c.video))&&(f.tag==='all'||c.tags.includes(f.tag))&&(f.model==='all'||c.model===f.model)
    &&(f.type==='all'||c.types.includes(f.type))
}
