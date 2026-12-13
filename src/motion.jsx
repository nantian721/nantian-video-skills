import React,{useState,useEffect} from 'react'
import {ArrowUpRight,Bookmark,ChevronDown,ChevronsLeft,Clapperboard,Code2,FileText,Github,Image,LayoutGrid,Link2,LoaderCircle,Maximize2,Minimize2,Monitor,Music2,Network,Play,RefreshCw,Shapes,Smartphone,Sparkles,Type,Users,X,ChartColumn} from 'lucide-react'
import {pm,pmRoot,getMotion,fromInput,filterKey,linkedKey} from './motion'
import './motion.css'

const ext={target:'_blank',rel:'noreferrer'}
const icons=[Monitor,Smartphone,ChartColumn,Network,Type,Shapes,Sparkles,Users,Image,Music2,Code2]
const example=linkedKey(pm.example)
export function MotionSearch({go,notify,input}){
  const [url,setUrl]=useState('')
  function load(raw){
    const ref=fromInput(raw)
    if(!ref)return notify('请粘贴 prompt-motion.com 的案例或筛选链接')
    go(ref.key)
    setUrl('')
  }
  return <form className="search motionSearch" onSubmit={e=>{e.preventDefault();load(url)}}
    onDragOver={e=>e.preventDefault()} onDrop={e=>{
      e.preventDefault()
      const text=e.dataTransfer.getData('text/uri-list')||e.dataTransfer.getData('text/plain')
      load(text.split(/\r?\n/).find(s=>s&&!s.startsWith('#'))||'')
    }}>
    <Link2 size={17}/><input ref={input} value={url} onChange={e=>setUrl(e.target.value)}
      aria-label="Prompt Motion 案例链接" placeholder="拖入或粘贴案例链接" autoComplete="off"/>
    <button type="submit" disabled={!url.trim()}>打开</button>
  </form>
}
function Dropdown({value,set,items,label}){
  return <label className="pmSelect"><select aria-label={label} value={value} onChange={e=>set(e.target.value)}>
    {items.map(([k,v])=><option key={k} value={k}>{v}</option>)}
  </select><ChevronDown size={14}/></label>
}
function OfficialPage({page}){
  const [attempt,again]=useState(0)
  const [status,setStatus]=useState('loading')
  useEffect(()=>{
    if(status!=='loading')return
    const timeout=setTimeout(()=>setStatus('slow'),12000)
    return ()=>clearTimeout(timeout)
  },[attempt,status])
  return <div className="pmViewport">
    {status!=='ready'&&<div className={'pmWait '+status}>
      {status==='loading'?<><LoaderCircle size={23}/>正在加载 Prompt Motion</>:<>
        <span>加载较慢</span>
        <button onClick={()=>{setStatus('loading');again(attempt+1)}}><RefreshCw size={14}/>重试</button>
        <a href={page.url} {...ext}>原站 ↗</a><button aria-label="忽略加载提醒" onClick={()=>setStatus('ready')}><X size={13}/></button>
      </>}
    </div>}
    <iframe key={attempt} title="Prompt Motion 原站" src={page.url+(page.filters?'#gallery':'')} referrerPolicy="no-referrer"
      allow="autoplay; fullscreen; clipboard-write; picture-in-picture" allowFullScreen
      sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms"
      onLoad={()=>setStatus('ready')} onError={()=>setStatus('slow')}/>
  </div>
}
const topics=[['all','全部主题'],...pm.tags]
export function MotionPanel({page,go,side,setSide,leave,picks,toggle,lastFilter,notify}){
  const [wide,setWide]=useState(false)
  const filters=page.filters||lastFilter
  const skill=page.skill
  const marked=picks.includes(page.key)
  function change(n){
    const updated={...filters,...n}
    if(updated.model==='chatgpt'&&updated.type==='skill'){
      if(n.type==='skill')updated.model='all'
      else updated.type='all'
    }
    go(filterKey(updated))
  }
  useEffect(()=>{
    function escape(e){if(e.key==='Escape')setWide(false)}
    window.addEventListener('keydown',escape)
    return ()=>window.removeEventListener('keydown',escape)
  },[])
  return <>
    <aside className={'side pmNav'+(side?' mobile':'')}>
      <div className="mobileTop">Prompt Motion<button onClick={()=>setSide(false)} aria-label="收起分类"><X size={19}/></button></div>
      <button className="navitem pmBack" onClick={leave}><ChevronsLeft size={18}/>返回视频样片库</button>
      <div className="caption">{skill?'关联技能':'原站主题'}</div>
      {skill?pm.skills.map((s,i)=><button key={s.slug} onClick={()=>go(linkedKey(s))} className={'pmCase'+(skill===s?' active':'')}>
        <span>{String(i+1).padStart(2,'0')}</span><div>{s.title}<small>{s.name}</small></div>
      </button>):topics.map(([k,label],i)=>{
        const Icon=i?icons[i-1]:LayoutGrid
        return <button key={k} aria-pressed={filters.tag===k&&!!page.filters}
          className={'navitem '+(filters.tag===k&&page.filters?'active':'')} onClick={()=>change({tag:k})}>
          <Icon size={18}/><span>{label}</span>
        </button>
      })}
      <div className="asideBottom"><button className="footLink" onClick={()=>go(pmRoot)}>
        <span className="dot"/>产品界面 × Claude<ArrowUpRight size={15}/></button></div>
    </aside>
    <main className={'pmStage'+(wide?' pmWide':'')}>
      <div className="pmHead">
        <div className="pmTabs">
          <button aria-pressed={!skill} onClick={()=>go(filterKey(filters))}>在线案例</button>
          <button aria-pressed={!!skill} onClick={()=>go(linkedKey(skill||pm.skills[0]))}>关联技能 <b>{pm.skills.length}</b></button>
        </div>
        <div className="pmControls">
          <button title={marked?'移出待选清单':'加入待选清单'} aria-pressed={marked} className={'pinRef'+(marked?' saved':'')} onClick={()=>toggle(page)}>
            <Bookmark size={15} fill={marked?'currentColor':'none'}/>{marked?'已收藏':'收藏'+page.kind.replace('关联','')}</button>
          <a href={page.url+(page.filters?'#gallery':'')} {...ext} title="在新窗口打开当前选择">原站<ArrowUpRight size={15}/></a>
          <button title={wide?'还原窗口':'放大浏览'} aria-label={wide?'还原窗口':'放大浏览'} onClick={()=>setWide(!wide)}>{wide?<Minimize2 size={17}/>:<Maximize2 size={17}/>}</button>
        </div>
      </div>
      {page.filters?<div className="pmOptions">
        <Dropdown label="主题" items={topics} value={filters.tag} set={tag=>change({tag})}/>
        <Dropdown label="模型" items={[['all','全部模型'],...pm.models]} value={filters.model} set={model=>change({model})}/>
        <Dropdown label="内容类型" items={[['all','全部类型'],...pm.types]} value={filters.type} set={type=>change({type})}/>
        <button className="tryOne" onClick={()=>go(example)}><Play size={13}/>看示例 · 界面变形</button>
      </div>:<div className="pmOptions focusCase">
        {skill?<><Dropdown label="关联技能" items={pm.skills.map(s=>[s.slug,s.title])} value={skill.slug} set={slug=>go(pmRoot+'/'+slug)}/>
          <a className="skillSource" {...ext} href={skill.entry}><Github size={15}/>查看 SKILL.md<ArrowUpRight size={13}/></a>
          <span className="pmBio">{skill.about}</span></>:<>
          <button onClick={()=>go(filterKey(filters))}><ChevronsLeft size={15}/>返回筛选</button>{page.custom?<input className="refName" key={page.slug} aria-label="案例名称" placeholder="给这条案例起个名字（可选）" maxLength={64}
          defaultValue={page.title===page.slug?'':page.title} onChange={e=>{
            try{localStorage.setItem('nantian.motion.name.'+page.slug,e.target.value)}catch{notify('浏览器未保存名称')}
          }}/> : <strong>{page.title}</strong>}
          <span className="pmBio">{page.info}</span></>}
      </div>}
      <OfficialPage key={page.key} page={page}/>
      <p className="pmFoot"><span>Prompt Motion 原站视图</span>{page.filters?'收藏筛选保存上方条件。将单条案例拖到顶部，或粘贴卡片链接再收藏。':'当前收藏对象为上方所选案例。原站内跳转不会改变收藏对象。'}</p>
    </main>
  </>
}
export function SavedMotion({items,go,toggle,picks}){
  return <div className="savedMotion">{items.map(r=><div className="savedRef" key={r.key}>
    <button className="refTitle" onClick={()=>go(r.key)}>{r.skill?<Github/>:r.slug?<FileText/>:<Clapperboard/>}
      <div><strong>{r.title}</strong><small>{r.info}</small></div></button>
    {r.skill&&<a href={r.skill.entry} {...ext}>SKILL.md<ArrowUpRight size={14}/></a>}
    <button aria-label={(picks.includes(r.key)?'移除 ':'收藏 ')+r.title} aria-pressed={picks.includes(r.key)} onClick={()=>toggle(r)}><Bookmark size={17} fill={picks.includes(r.key)?'currentColor':'none'}/></button>
  </div>)}</div>
}
