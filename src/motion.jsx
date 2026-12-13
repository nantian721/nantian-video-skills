import React,{useState,useRef,useEffect} from 'react'
import {Bookmark,Copy,ArrowUpRight,Github,FileText,Clapperboard,ChevronDown} from 'lucide-react'
import {pm,filterKey,getMotion,allMotion} from './motion'
import './motion.css'

const ext={target:'_blank',rel:'noreferrer'}
export function MotionFilters({filters,change,toggle,picks,total,inPlayer}){
  const ref=getMotion(filterKey(filters)),saved=picks.includes(ref.key)
  const select=(key,label,options)=><label>
    <select value={filters[key]} aria-label={label} onChange={e=>change({...filters,[key]:e.target.value})}>
      <option value="all">{label}</option>
      {options.map(([v,t])=><option key={v} value={v}>{t}</option>)}
    </select><ChevronDown size={14}/></label>
  const preset=filterKey({...filters,play:undefined})===filterKey(pm.defaults)
  return <div className="pmFilters">
    {select('play','全部播放方式',[['inline','映选播放 '+inPlayer],['outside','原站观看 '+(total-inPlayer)]])}
    {select('tag','全部主题',pm.tags)}
    {select('model','全部模型',pm.models)}
    {select('type','全部类型',pm.types)}
    <button className="pmPreset" aria-pressed={preset} onClick={()=>change({...(preset?allMotion:pm.defaults),play:filters.play})}>产品 UI · Claude</button>
    <button className="pmSave" aria-pressed={saved} onClick={()=>toggle(ref)}><Bookmark size={15} fill={saved?'currentColor':'none'}/>{saved?'已存筛选':'收藏筛选'}</button>
    {filterKey(filters)!==filterKey(allMotion)&&<button className="pmClear" onClick={()=>change(allMotion)}>重置筛选</button>}
  </div>
}

const archiveBase='https://raw.githubusercontent.com/yihui-dev/awesome-opus5-5-videos/92aee2f586ac0715cb3cbcb6384834f98a33383d/prompts/'
async function fetchPrompt(c,local,signal){
  const url=local?'./prompt/'+c.slug:archiveBase+c.archive+'.md'
  const options=local?{method:'POST',headers:{'X-Yingxuan-Reader':'1'}}:{}
  const res=await fetch(url,{...options,signal,cache:'no-store',credentials:'omit'})
  if(!res.ok||!res.headers.get('content-type')?.startsWith('text/plain'))throw Error()
  const body=await res.text()
  if(local)return body
  const match=body.replaceAll('\r','').match(/## Prompt\n\n```text\n([\s\S]+?)\n```\s*$/)
  if(!match||!body.includes('('+c.post+')'))throw Error()
  return match[1]
}

async function writeText(text,container){
  try{await navigator.clipboard.writeText(text);return true}catch{
    // HTTP on a private LAN or browsers that require a new user gesture.
    const area=document.createElement('textarea')
    area.value=text;area.className='pmCopyArea'
    const previous=document.activeElement
    container.appendChild(area);area.focus({preventScroll:true});area.select()
    try{return document.execCommand('copy')}catch{return false}
    finally{area.remove();previous?.focus({preventScroll:true})}
  }
}

export function MotionDetails({item:r,localReader,children}){
  const [original,setOriginal]=useState('')
  const [busy,setBusy]=useState(false)
  const [message,report]=useState('')
  const [view,show]=useState('cn')
  const panel=useRef(null),request=useRef(null)
  useEffect(()=>()=>request.current?.abort(),[])
  const c=r.pm, hasPrompt=c.types.includes('prompt')
  const tags=new Map(pm.tags)
  const canRead=hasPrompt&&(localReader||c.shared)
  const sourceName=localReader?'作者原文':'开源库收录的提示词'
  async function copy(source){
    if(busy)return
    setBusy(true);report('')
    let content=source==='cn'?r.prompt:original
    try{
      if(!content){
        request.current=new AbortController()
        content=await fetchPrompt(c,localReader,request.current.signal)
        if(!content.trim())throw Error()
        setOriginal(content)
      }
      if(!panel.current)return
      show(source)
      const copied=await writeText(content,panel.current)
      report(copied?'已复制'+(source==='cn'?'中文参考提示词':sourceName):'浏览器未允许自动复制，请选取下方文字复制。')
    }catch(err){
      if(err.name!=='AbortError')report('暂时读不到作者原文，请打开下方的来源链接。')
    }finally{setBusy(false)}
  }
  return <div className="details pmDetails" ref={panel}>
    <div className="metaTop">{r.category}<a href={r.url} {...ext}>Prompt Motion <ArrowUpRight size={13}/></a></div>
    <h2>{r.name}</h2>
    <div className="author">{r.owner} · {c.engine}</div>
    <div className="pmTags">{c.tags.map(t=><span key={t}>{tags.get(t)}</span>)}</div>
    {children}
    {canRead&&<button className="pmCopy" onClick={()=>copy('original')} disabled={busy}><Copy size={15}/>{busy?'正在读取…':localReader?'复制原提示词':'复制公开提示词'}</button>}
    <button className="pmCopy" onClick={()=>copy('cn')} disabled={busy}><Copy size={15}/>复制中文参考提示词</button>
    {message&&<p className="pmStatus" role="status">{message}</p>}
    {r.skill&&<div className="pmSkill"><strong>{r.skill.name}</strong>
      <p>{r.skill.about}</p><a href={r.skill.entry} {...ext}><Github size={15}/>查看技能文件 <ArrowUpRight size={14}/></a></div>}
    <div className="pmSource">
      <a href={r.url+(hasPrompt?'#entry-prompt':'')} {...ext}>{hasPrompt?'查看作者原文':'查看案例来源'} <ArrowUpRight size={14}/></a>
      {c.post&&<a href={c.post} {...ext}>作者原帖 <ArrowUpRight size={14}/></a>}
      {hasPrompt&&!localReader&&c.shared&&<small>公开提示词取自 <a href={'https://github.com/yihui-dev/awesome-opus5-5-videos/blob/main/prompts/'+c.archive+'.md'} {...ext}>开源记录</a>，措辞可能和原站不同。</small>}
      {hasPrompt&&!canRead&&<small>在线版可复制中文参考，作者原文可在来源页复制。</small>}
      {!hasPrompt&&<small>这个案例提供了技能文件，没有单列作者提示词。</small>}
    </div>
    <div className="pmTabs">
      <button aria-pressed={view==='cn'} onClick={()=>show('cn')}>映选中文参考</button>
      {original&&<button aria-pressed={view==='original'} onClick={()=>show('original')}>{sourceName}</button>}
    </div>
    <pre tabIndex="0" className="pmText">{view==='cn'?r.prompt:original}</pre>
  </div>
}
export function SavedMotion({items,go,toggle,picks}){
  return <div className="savedMotion">{items.map(r=><div className="savedRef" key={r.key}>
    <button className="refTitle" onClick={()=>r.slug?window.open(r.url,'_blank','noopener,noreferrer'):go(r.key)}>{r.skill?<Github/>:r.slug?<FileText/>:<Clapperboard/>}
      <div><strong>{r.title}</strong><small>{r.info}</small></div></button>
    {r.skill&&<a href={r.skill.entry} {...ext}>SKILL.md<ArrowUpRight size={14}/></a>}
    <button aria-label={(picks.includes(r.key)?'移除 ':'收藏 ')+r.title} aria-pressed={picks.includes(r.key)} onClick={()=>toggle(r)}><Bookmark size={17} fill={picks.includes(r.key)?'currentColor':'none'}/></button>
  </div>)}</div>
}
