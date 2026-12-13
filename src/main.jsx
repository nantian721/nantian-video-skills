import React, {useState, useRef, useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {Search,Bookmark,ArrowDownToLine,Info,LayoutGrid,X,Menu,ArrowUpRight,ChevronDown,Check,ArrowUp,Eye,ArrowDownWideNarrow,Orbit,Clapperboard} from 'lucide-react'
import {icons, filterLabels, toolsKey, playedKey, readPrefs, inlineClip, init, forMode, matches, exportFile} from './data'
import {Card, Viewer, Summary, RemoteList} from './media'
import {pmRoot,pm,getMotion,fromInput,filterKey,fitsCase,allMotion} from './motion'
import './style.css'
import './view.css'
import {MotionFilters,SavedMotion} from './motion.jsx'
const root=createRoot(document.getElementById('root'))
const readHash=()=>window.location.hash.slice(1)
const landing=new URLSearchParams(location.search)
const hashFor=r=>r.pm?r.key:'project-'+r.number
function App({data}) {
  const {items:rows,categories}=data
  const atHash=k=>rows.find(r=>r.clips.length&&hashFor(r)===k)
  const initial=getMotion(readHash())
  const savedKey=data.desktop?'yingxuan.list.v1':toolsKey
  const historyKey=data.desktop?'yingxuan.played.v1':playedKey
  const [filters,setFilters]=useState(()=>initial?.filters||allMotion)
  const [cat,setCat]=useState(categories.find(c=>c.key===(landing.get('cat')||readHash()))?.key||'')
  const [mode,setMode]=useState(()=>initial?pmRoot:Object.hasOwn(filterLabels,readHash())?readHash():atHash(readHash())?.clips[0]?.type==='link'?'link':'all')
  const motion=mode===pmRoot
  const [outside,setOutside]=useState(()=>initial?.slug&&!atHash(readHash())?initial:null)
  const [text,setText]=useState(()=>landing.get('q')||'')
  const [sort,setSort]=useState('mix')
  const [list,setList]=useState(false)
  const [unseen,setUnseen]=useState(false)
  const [side,setSide]=useState(false)
  const [stats,setStats]=useState(false)
  const [selected,setSelected]=useState(()=>atHash(readHash())?.key||'')
  const [picks,setPicks]=useState(()=>readPrefs(savedKey,[]).filter(id=>rows.some(r=>r.key===id)||getMotion(id)))
  const [played,setPlayed]=useState(()=>readPrefs(historyKey,[]))
  const [limit,setLimit]=useState(24)
  const [message,setMessage]=useState('')
  const [top,setTop]=useState(false)
  const input=useRef(),clock=useRef(),next=useRef(),openFrom=useRef([])
  const notify=s=>{clearTimeout(clock.current);setMessage(s);clock.current=setTimeout(()=>setMessage(''),2000)}
  const persist=(key,x)=>{try{localStorage.setItem(key,JSON.stringify(x))}catch{notify('本次选择未能保存，请导出备份')}}
  const toggle=r=>{
    const old=picks.includes(r.key)
    const arr=old?picks.filter(k=>k!==r.key):[...picks,r.key]
    setPicks(arr);notify(old?'已从待选清单移除':'已加入待选清单')
    persist(savedKey,arr)
  }
  function mark(k){
    setPlayed(prev=>{
      if(prev.includes(k))return prev
      const a=[...prev,k];persist(historyKey,a);return a
    })
  }
  const scope=rows.filter(r=>(list?picks.includes(r.key):motion?fitsCase(r.pm,filters):matches(r,mode)||(mode==='all'&&text.trim()&&r.pm))&&(!unseen||!played.includes(r.key)))
  const keywords=text.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const sources=motion?rows.filter(r=>r.pm&&(!cat||cat===r.kind)&&(!unseen||!played.includes(r.key))
    &&keywords.every(k=>r.keyword.includes(k))&&fitsCase(r.pm,{...filters,play:'all'})):[]
  const inPlayer=sources.filter(inlineClip).length
  const matching=scope.filter(r=>keywords.every(k=>r.keyword.includes(k)))
  const results=matching.filter(r=>!cat||r.kind===cat)
  if(sort==='mix')results.sort(list?(a,b)=>picks.indexOf(b.key)-picks.indexOf(a.key):(a,b)=>a.rank-b.rank)
  if(sort==='star')results.sort((a,b)=>(b.stars||0)-(a.stars||0))
  if(sort==='name')results.sort((a,b)=>a.name.localeCompare(b.name))
  if(sort==='long')results.sort((a,b)=>(forMode(b,mode)?.duration||0)-(forMode(a,mode)?.duration||0))
  const refKeys=list?picks.slice().reverse().filter(k=>!rows.some(r=>r.key===k)):outside?[outside.key]:[]
  const refs=refKeys.map(getMotion).filter(r=>r&&keywords.every(k=>r.keyword.includes(k)))
  const visibleRefs=cat?[]:refs
  const cards=results.filter(inlineClip),links=results.filter(r=>!inlineClip(r))
  const total=visibleRefs.length+results.length
  const active=rows.find(r=>r.key===selected)
  const ordered=[...cards,...links]
  const listItems=openFrom.current.length?openFrom.current:ordered
  const pos=listItems.findIndex(r=>r.key===selected)
  const categoryName=categories.find(c=>c.key===cat)?.name
  const h1=list?'待选清单':categoryName||({[pmRoot]:'Prompt Motion',base:'技能项目',bench:'同题实测',link:'站外观看'}[mode]||'视频样片库')
  const setHash=(key='')=>history.replaceState(null,'',location.pathname+(key?'#'+key:''))
  const modeHash=(k,c)=>k===pmRoot?filterKey(filters):k==='all'?c:k
  const open=r=>{openFrom.current=ordered;setSelected(r.key);setHash(hashFor(r))}
  const step=dir=>{const r=listItems[pos+dir];if(r){setSelected(r.key);setHash(hashFor(r))}}
  const close=()=>{setSelected('');openFrom.current=[];setHash(modeHash(mode,cat))}
  const reset=(saved=false)=>{
    setList(saved);setCat('');setMode('all');setText('');setUnseen(false);setSide(false)
    setOutside(null);setStats(false);setSort('mix');setHash('');window.scrollTo(0,0)
  }
  function goMotion(key){
    const ref=getMotion(key)
    if(!ref)return
    reset();setMode(pmRoot);setFilters(ref.filters||allMotion);setHash(ref.key)
    openFrom.current=[];setSelected(atHash(ref.key)?.key||'')
    if(ref.slug&&!atHash(ref.key))setOutside(ref)
  }
  function fromLink(raw){
    const ref=fromInput(raw)
    if(!ref)return false
    goMotion(ref.key);return true
  }
  const setCategory=k=>{setCat(k);setSide(false);setHash(modeHash(mode,k))}
  const changeMode=k=>{
    if(k===pmRoot&&mode!==pmRoot)setFilters(allMotion)
    setMode(k);setOutside(null);setHash(k===pmRoot&&mode!==pmRoot?pmRoot:modeHash(k,cat))
    if(k===pmRoot)setSort('mix')
  }
  const changeFilter=f=>{setFilters(f);setOutside(null);setHash(filterKey(f))}
  useEffect(()=>{setLimit(24);window.scrollTo(0,0)},[text,mode,cat,sort,list,unseen,filters])
  useEffect(()=>{
    const listen=e=>{
      if(e.key==='Escape'){if(active)close();else if(stats)setStats(false);else if(side)setSide(false);else if(text)setText('');return}
      if(e.target.tagName==='TEXTAREA'||e.target.tagName==='INPUT'||e.target.tagName==='SELECT'||stats||side)return
      if(!active&&e.key==='/'){e.preventDefault();input.current.focus()}
      if(!active||e.target.tagName==='VIDEO'||document.fullscreenElement)return
      if(e.key==='ArrowLeft')step(-1)
      if(e.key==='ArrowRight')step(1)
      if(e.key.toLowerCase()==='s'&&!e.ctrlKey&&!e.metaKey)toggle(active)
    }
    const scroll=()=>setTop(scrollY>650)
    window.addEventListener('keydown',listen);window.addEventListener('scroll',scroll)
    return ()=>{window.removeEventListener('keydown',listen);window.removeEventListener('scroll',scroll)}
  })
  useEffect(()=>{
    function pop(){const k=readHash(),r=atHash(k)
      if(getMotion(k)){goMotion(k);return}
      setOutside(null)
      if(r&&r.clips.length){openFrom.current=[];setList(false);setText('');setUnseen(false);setCat('');setMode(inlineClip(r)?'all':'link');setSelected(r.key);return}
      setSelected('');setList(false);setText('');setCat(categories.find(x=>x.key===k)?.key||'');setMode(Object.keys(filterLabels).includes(k)?k:'all')
    }
    window.addEventListener('hashchange',pop);return()=>window.removeEventListener('hashchange',pop)
  },[])
  useEffect(()=>{
    document.body.style.overflow=selected||stats||side?'hidden':''
    if(selected)mark(selected)
  },[selected,stats,side])
  useEffect(()=>{
    const io=new IntersectionObserver(entries=>{if(entries[0]?.isIntersecting)setLimit(prev=>Math.min(prev+24,results.length))},{rootMargin:'450px'})
    if(next.current)io.observe(next.current)
    return()=>io.disconnect()
  },[limit,results.length,motion])
  const listLink=(k,label,Icon,count)=><button key={k} onClick={()=>setCategory(k)} className={'navitem '+(cat===k?'active':'')} aria-pressed={cat===k}><Icon size={18}/><span>{label}</span><i>{count}</i></button>
  return <>
    <header>
      <button className="hamburger" aria-label="选择分类" onClick={()=>setSide(true)}><Menu size={23}/></button>
      <button className="brand" onClick={()=>reset()} aria-label="南天映选首页"><img src="./appicon.svg" width="33" alt=""/><strong>{data.desktop?'映选':'南天映选'}</strong>{data.desktop&&<span>视频技能库</span>}</button>
      <div className="finder">
        <label className="search" onDragOver={e=>e.preventDefault()} onDrop={e=>{
          e.preventDefault()
          const raw=e.dataTransfer.getData('text/uri-list')||e.dataTransfer.getData('text/plain')
          if(!fromLink(raw))setText(raw)
        }}><Search size={18}/><input ref={input} value={text} onChange={e=>setText(e.target.value)}
          onPaste={e=>{if(fromLink(e.clipboardData.getData('text')))e.preventDefault()}}
          onKeyDown={e=>{if(e.key==='Enter')fromLink(text)}}
          placeholder="搜索技能、案例、作者或风格" aria-label="搜索技能和案例"/>{text?<button aria-label="清空搜索" onClick={()=>setText('')}><X size={16}/></button>:<kbd>/</kbd>}</label>
        <button className="sourceTab" onClick={()=>list?goMotion(pmRoot):changeMode(motion?'all':pmRoot)}>{motion?<><Clapperboard size={16}/>全部来源</>:<><Orbit size={17}/>Prompt Motion</>}</button>
      </div>
      <div className="headtools">
        <button className={'saveList '+(list&&!motion?'accent':'')} onClick={()=>reset(motion?true:!list)}><Bookmark size={17} fill={list?'currentColor':'none'}/><span>待选清单</span><b>{picks.length}</b></button>
        <a className="projectHub" href="https://github.com/nantian721/nantian-video-skills" rel="noreferrer" target="_blank">GitHub <ArrowUpRight size={14}/></a>
        <button className="about" onClick={()=>setStats(true)} aria-label="收录说明" title="收录说明"><Info size={20}/></button>
      </div>
    </header>
    {side&&<button className="scrim" aria-label="关闭分类" onClick={()=>setSide(false)} />}
    <aside className={side?'side mobile':'side'}>
      <div className="mobileTop">视频分类<button onClick={()=>setSide(false)} aria-label="收起分类"><X/></button></div>
      {list&&<button className="return" onClick={()=>reset()}>← 返回样片库</button>}
      {listLink('','全部分类',LayoutGrid,matching.length+refs.length)}
      <div className="caption">视频分类</div>
      {categories.map((c,i)=>listLink(c.key,c.name,icons[i],matching.filter(r=>r.kind===c.key).length))}
      <div className="asideBottom">
        <button className="footLink" onClick={()=>{setSide(false);setStats(true)}}><span className="dot"></span>{data.rows.filter(inlineClip).length} 个项目 · {pm.cases.length} 条案例<ArrowUpRight size={15}/></button>
      </div>
    </aside>
    <main>
      <div className="titleLine">
        <h1>{h1}{list&&categoryName?' · '+categoryName:''}<span>{total}</span></h1>
        <div className="tools">
          {list&&<button disabled={!picks.length} className="mainButton" onClick={()=>exportFile(picks,rows)}><ArrowDownToLine size={17}/>导出清单</button>}
          {!list&&<button className={'eye '+(unseen?'chosen':'')} onClick={()=>setUnseen(!unseen)} aria-pressed={unseen}>{unseen?<Check size={16}/>:<Eye size={17}/>}隐藏已看</button>}
          <label className="order"><ArrowDownWideNarrow size={17}/><select aria-label="排序" value={sort} onChange={e=>setSort(e.target.value)}><option value="mix">{list?'最近加入':'默认排序'}</option>{!motion&&<option value="star">星标最多</option>}<option value="long">时长优先</option><option value="name">名称排序</option></select><ChevronDown size={13}/></label>
        </div>
      </div>
      {!list?<div className="filters">
        {Object.entries(filterLabels).map(([k,label])=><button key={k} className={k===mode?'on':''} onClick={()=>changeMode(k)} aria-pressed={k===mode}>{label}{k===pmRoot?' '+pm.cases.length:k==='base'?' '+data.rows.filter(inlineClip).length:''}</button>)}
      </div>:<p className="hint">清单保存在当前浏览器中，可导出带有项目地址和样片链接的 Markdown 文件。</p>}
      {motion&&<MotionFilters {...{filters,toggle,picks,inPlayer}} total={sources.length} change={changeFilter}/>}
      {mode==='video'&&<p className="hint">来自项目说明、仓库和作者网站，含成片、效果片段与操作演示。播放时连接原站。</p>}
      {mode==='bench'&&<p className="hint">同一组文案、15 秒应用宣传片。以下播放的是 Agent Skills Hub 的实测版本。</p>}
      {mode==='link'&&<p className="hint">这些项目的案例需在原平台观看，网络或登录状态可能影响播放。</p>}
      {cat&&<button className="clearCat" onClick={()=>setCategory('')}>{categoryName}<X size={14}/></button>}
      {visibleRefs.length>0&&<><div className="refSection">Prompt Motion · {list?'已收藏的筛选与外链':'暂未收录，查看来源或收藏链接'}</div><SavedMotion items={visibleRefs} go={goMotion} toggle={toggle} picks={picks}/></>}
      {!total&&<div className="empty"><Bookmark size={36}/><h2>{list&&!picks.length?'还没有加入清单的项目':'没有符合条件的项目'}</h2><p>{list&&!picks.length?'点击样片右上角的书签，留下你喜欢的效果。':'试试其他关键词、分类或媒体类型。'}</p><button className="mainButton" onClick={()=>reset()}>查看全部样片</button></div>}
      <div className="grid">
        {cards.slice(0,limit).map(r=><Card key={r.key} item={r} media={forMode(r,mode)} marked={picks.includes(r.key)} watched={played.includes(r.key)} toggle={toggle} open={open} blocked={!!active||stats||side}/>)}
      </div>
      {limit>=cards.length&&links.length>0&&<>
        {(motion||cards.length>0)&&<h2 className="outsideHead">原站观看 <span>{links.length}</span></h2>}
        <RemoteList items={links.slice(0,Math.max(0,limit-cards.length))} {...{open,picks,toggle}}/>
      </>}
      {limit<results.length?<button className="load" ref={next} onClick={()=>setLimit(limit+24)}>加载更多</button>:total>0&&<p className="end">已显示全部 {total} 项</p>}
    </main>
    {active&&<Viewer localReader={data.localReader} key={active.key} item={active} {...{mode,step,close,pos,toggle}} size={listItems.length} marked={picks.includes(active.key)}/>}
    {stats&&<Summary data={data} close={()=>setStats(false)}/>}
    {top&&!active&&<button className="toTop" onClick={()=>window.scrollTo({top:0,behavior:'smooth'})} aria-label="回到顶部"><ArrowUp size={18}/></button>}
    {message&&<div className="toast" role="status"><Check size={16}/>{message}</div>}
  </>
}
fetch('./library.json').then(async r=>({...await r.json(),localReader:r.headers.get('X-Yingxuan-Reader')==='1'})).then(d=>root.render(<App data={init(d)}/>)).catch(()=>root.render(<p style={{padding:24}}>暂时无法读取样片目录。请刷新页面，或通过项目里的启动脚本打开样片库。</p>))
