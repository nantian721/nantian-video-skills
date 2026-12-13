import {Boxes, Megaphone, GraduationCap, Scissors, Smartphone, UserRound, Clapperboard, Sparkles, BookOpen, Music2} from 'lucide-react'
export const icons=[Boxes,Megaphone,GraduationCap,Scissors,Smartphone,UserRound,Clapperboard,Sparkles,BookOpen,Music2]
import {getMotion,caseRows} from './motion'
export const featured=[77,428,326,108,145,16,4,658,584,244,97,78,250,8,278,40,36,114,241,95,110,74,158,468,583,67,356,190,215,20,49,30,642,307,435,23,6,394,296,329,28,267,59,122,109,33,331,104,662,461,90,447,105,548,19,47,102,178,591]
export const filterLabels={all:'全部',base:'技能项目', 'prompt-motion':'提示词与案例',video:'项目视频',gif:'动图',bench:'同题实测',link:'站外观看'}
export const sourceTitle={readme:'项目说明',tree:'项目目录',author:'作者网站',benchmark:'同题实测',outside:'站外样片'}
export const fmtDuration=sec=>Math.floor(Math.round(sec)/60)+':'+String(Math.round(sec)%60).padStart(2,'0')
export const toolsKey='nantian.yingxuan.list.v1'
export const playedKey='nantian.yingxuan.played.v1'
export const readPrefs=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))||fallback}catch{return fallback}}
export const inlineClip=r=>r.clips[0]?.type==='gif'||r.clips[0]?.type==='video'
export function forMode(r,mode) {
  if(r.pm||mode==='all'||mode==='base')return r.clips[0]
  if(mode==='bench')return r.clips.find(c=>c.source==='benchmark')
  return r.clips.find(c=>c.type===mode&&c.source!=='benchmark')
}
export function matches(r,mode) {
  if(mode==='all')return inlineClip(r)
  if(mode==='base')return !r.pm&&inlineClip(r)
  return !r.pm&&Boolean(forMode(r,mode))
}
export function init(data) {
  for (const r of data.rows) for (const m of r.clips) {
    if(m.type!=='link'){
      if(m.src?.startsWith('sample/')){m.cached=m.src;data.desktop=true}
      m.src=m.cached||m.original
    }
  }
  data.categories.find(c=>c.key==='general').name='框架与工具'
  const cats=Object.fromEntries(data.categories.map(c=>[c.key,c.name]))
  data.rows.forEach(r=>{
    r.category=cats[r.kind]
    r.rank=featured.includes(r.number)?featured.indexOf(r.number):60+r.number/6
    r.keyword=[r.id,r.desc,r.category,r.language,...r.clips.map(x=>x.title)].join(' ').toLowerCase()
    r.slug=r.name==='skills'?r.owner+' / skills':r.name
    r.count=r.clips.filter(m=>m.type!=='link').length
  })
  data.items=[...data.rows,...caseRows(cats)]
  return data
}
export const allClips=rows=>rows.flatMap(r=>r.clips)
export function exportFile(picks,rows){
  const lines=['# 南天映选 · 待选技能','', '共 '+picks.length+' 条记录，按收藏先后排列。','']
  for(const [i,k] of picks.entries()){
    const r=rows.find(row=>row.key===k)
    if(!r){
      const ref=getMotion(k)
      if(!ref)continue
      lines.push('## '+(i+1)+'. ['+ref.title.replace(/[^\p{L}\p{N} ·（）_-]/gu,' ')+']('+ref.url+')','',ref.info,'')
      if(ref.skill)lines.push(ref.skill.about,'','- [技能文件]('+ref.skill.entry+')','- [GitHub 项目](https://github.com/'+ref.skill.repo+')','')
      continue
    }
    if(r.pm){
      const title=r.name.replace(/[\[\]\r\n]/g,' ')
      lines.push('## '+(i+1)+'. ['+title+']('+r.url+')','',r.category+' · '+r.owner+' · '+r.pm.engine,
        '','- [Prompt Motion 来源]('+r.url+')')
      if(r.pm.video)lines.push('- [原片]('+r.pm.video+')')
      if(r.pm.post)lines.push('- [作者发布]('+r.pm.post+')')
      if(r.skill)lines.push('- [技能文件]('+r.skill.entry+')')
      lines.push('','**映选中文参考提示词**','',r.prompt,'')
      continue
    }
    lines.push('## '+(i+1)+'. ['+r.id+']('+r.url+')','',r.category+' · '+r.language+' · '+(r.license||'协议未标注')+(r.security!=='safe'?' · 原目录标记为需审查':''),'',r.desc,'')
    for(const m of r.clips)lines.push('- ['+m.title.replace(/[\[\]\r\n]/g,' ')+']('+new URL(m.original).href.replaceAll('(','%28').replaceAll(')','%29')+')')
    lines.push('')
  }
  const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/markdown;charset=utf-8'}))
  const a=document.createElement('a')
  a.href=url
  a.download='南天映选-待选技能-'+picks.length+'.md'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),1500)
}
export const stars=n=>n<1000?n:(n/1000).toFixed(1)+'k'
