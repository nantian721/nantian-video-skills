import React,{useRef,useState,useEffect} from 'react'
import {Play,Bookmark,ChevronLeft,ChevronRight,ArrowUpRight,Volume2,VolumeX,Check,ExternalLink,Github,Star,X,Layers2,AlertCircle,Link2} from 'lucide-react'
import {forMode,inlineClip,fmtDuration,stars,sourceTitle,allClips} from './data'

import {MotionDetails} from './motion.jsx'
const ext={target:'_blank',rel:'noreferrer'}
function Book({item,marked,toggle,full=false}) {
  const label=marked?'移出待选清单':'加入待选清单'
  return <button aria-label={label} aria-pressed={marked} title={label} onClick={e=>{e.stopPropagation();toggle(item)}} className={(full?'mainButton':'book')+(marked?' marked':'')}>
    <Bookmark size={full?17:18} fill={marked?'currentColor':'none'}/>{full&&(marked?'已加入清单':label)}
  </button>
}

export function Card({item:r,media:m,marked,toggle,open,watched,blocked}) {
  const [hover,start]=useState(false)
  const timer=useRef()
  const stop=()=>{clearTimeout(timer.current);start(false)}
  useEffect(()=>{if(blocked)stop();return()=>clearTimeout(timer.current)},[blocked])
  const thumb=hover&&!blocked
  return <article className="card" data-number={r.number} data-case={r.pm?.slug}>
    <div className="art" onPointerEnter={e=>{if(e.pointerType==='mouse'&&!blocked)timer.current=setTimeout(()=>start(true),270)}} onPointerLeave={stop}>
      <button className="thumb" aria-label={'看样片 '+r.id} onClick={()=>open(r)}>
        <img className={m.w/m.h<1.33?'contain':''} loading="lazy" decoding="async" alt="" src={m.poster}/>
        {thumb&&(m.type==='video'?<video src={m.preview||m.src} poster={m.poster} autoPlay muted playsInline loop preload="none" onError={stop}/>:<img className="contain" alt="" src={m.src} onError={stop}/>)}
        {watched&&<span className="watched"><Check size={13}/>已看</span>}
        <span className="timing">{m.type==='video'?<Play size={11} fill="white" strokeWidth={0}/>:<strong>动图</strong>}{r.pm&&<strong>提示词</strong>}{m.duration>0?fmtDuration(m.duration):null}</span>
        {r.pm&&<span className="multi pmLogo">Prompt Motion</span>}
        {m.source==='benchmark'&&<span className="multi">同题实测</span>}
        {r.count>1&&m.source!=='benchmark'&&<span className="multi"><Layers2 size={13}/>{r.count} 条</span>}
      </button>
      <Book item={r} {...{marked,toggle}}/>
    </div>
    <div className="nameRow"><button onClick={()=>open(r)} title={r.id}>{r.slug}</button>{r.pm?<span className="pmModel">{r.pm.model==='claude'?'Claude':'ChatGPT'}</span>:<span className="star"><Star size={13}/>{stars(r.stars)}</span>}</div>
    <div className="spec"><span>{r.category}</span><i/> <span>{r.owner}</span>{r.security==='caution'&&<b>需审查</b>}</div>
    <p className="desc" title={r.desc}>{r.desc}</p>
  </article>
}
export function RemoteList({items,open,picks,toggle}){
  if(!items.length)return null
  return <section className="rowList">
    {items.map(r=>r.pm?<div className="remote pmRemote" key={r.key} data-case={r.pm.slug}>
      <a className="openSource" href={r.url} {...ext} aria-label={'原站观看 '+r.name}>
        {r.pm.poster?<img src={r.pm.poster} loading="lazy" alt=""/>:<ExternalLink size={18}/>}
        <span>原站观看 ↗</span>
      </a>
      <button className="jump" onClick={()=>open(r)}><span><strong>{r.name}</strong>
        <small>{r.category} · {r.owner} · {r.pm.engine}</small>
        <span>{r.desc}</span></span></button>
      <button className="remotePrompt" onClick={()=>open(r)}>{r.skill?'技能和提示词':'查看提示词'}</button>
      <Book item={r} marked={picks.includes(r.key)} toggle={toggle}/>
    </div>:<div className="remote" key={r.key}>
      <button className="jump" onClick={()=>open(r)}><ExternalLink size={20}/><span><strong>{r.id}</strong><small>{r.category} · {r.clips.length} 条站外案例</small><span>{r.desc}</span></span></button>
      <Book item={r} marked={picks.includes(r.key)} toggle={toggle}/>
    </div>)}
  </section>
}

function Frame({children,close,name,kind=''}) {
  const modal=useRef()
  useEffect(()=>{
    const q=modal.current, focus=document.activeElement
    q.focus({preventScroll:true})
    const tab=e=>{
      if(e.key!=='Tab')return
      const nodes=q.querySelectorAll('button:not([disabled]),a,input,video,pre[tabindex]')
      if(e.shiftKey&&(document.activeElement===nodes[0]||document.activeElement===q)){e.preventDefault();nodes[nodes.length-1]?.focus()}
      else if(!e.shiftKey&&document.activeElement===nodes[nodes.length-1]){e.preventDefault();nodes[0]?.focus()}
    }
    q.addEventListener('keydown',tab)
    return ()=>{q.removeEventListener('keydown',tab);focus?.focus({preventScroll:true})}
  },[])
  return <div className="overlay" onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <section className={'box '+kind} tabIndex="-1" ref={modal} role="dialog" aria-modal="true" aria-label={name}>{children}</section>
  </div>
}
export function Viewer({item:r,mode,marked,toggle,close,pos,step,size,localReader}){
  const [idx,select]=useState(()=>Math.max(0,r.clips.indexOf(forMode(r,mode))))
  const [broken,fail]=useState(false)
  const m=r.clips[idx]
  const [attempt,retry]=useState(0)
  const local=inlineClip(r)
  const many=r.clips.length>1
  function pick(i){fail(false);select(i);retry(v=>v+1)}
  return <Frame name={r.name} close={close}>
    <div className="boxtop">
      <button title="上一项" aria-label="上一项" disabled={pos<1} onClick={()=>step(-1)}><ChevronLeft/></button>
      <span>{pos+1} / {size}</span>
      <button title="下一项" aria-label="下一项" disabled={pos<0||pos>=size-1} onClick={()=>step(1)}><ChevronRight/></button>
      <button className="close" onClick={close} aria-label="关闭预览"><X size={21}/></button>
    </div>
    <div className="detail">
      {local?<div className="stage">
        <div className="screen">
          {broken?<div className="empty mediaError"><h2>暂时无法播放</h2><p>{m.compatibility==='hevc'?'该原片使用 HEVC 编码，部分浏览器无法解码。':'原站可能无法访问，或浏览器不支持这种格式。'}</p><button onClick={()=>pick(idx)}>重试</button><a href={r.url} {...ext}>前往来源页 ↗</a></div>:
            m.type==='video'?<video key={m.src+attempt} className={m.h>m.w?'portrait':''} src={m.src} controls autoPlay playsInline preload="auto" onError={()=>fail(true)} poster={m.poster}/>:<img key={m.src+attempt} alt={m.title} src={m.src} onError={()=>fail(true)}/>}
        </div>
        <div className="quality">
          <span>{r.pm?'Skillry · 作者原片':m.w+' × '+m.h}</span>
          <span>{m.codec.toUpperCase()}</span>
          {!r.pm&&m.type==='video'&&<span>{m.audio?<Volume2 size={14}/>:<VolumeX size={14}/>}{m.audio?'有声轨':'静音'}</span>}
          {r.pm&&<a href={'https://skillry.dev/ai-videos/opus-5-5/'+r.pm.archive} {...ext}>来源<ArrowUpRight size={14}/></a>}
          <a href={m.src} {...ext}>{m.cached?'单独打开':'原片链接'}<ArrowUpRight size={14}/></a>
        </div>
      </div>:<div className="links">
        <h3>{r.pm?'原站观看':'站外样片'}</h3>
        {r.pm?.poster&&<a className="remoteImage" href={r.url} {...ext}><img src={r.pm.poster} alt={r.name}/></a>}
        <p>{r.pm?'这条作品暂时只能在原站播放。可以在这里复制提示词、收藏，或打开下方单条作品。':'点击标题前往发布平台观看。'}</p>
        {r.clips.map(c=><a key={c.original} href={c.original} {...ext}><span>{c.platform}</span>{c.title}<ArrowUpRight size={17}/></a>)}
      </div>}
      {r.pm?<MotionDetails item={r} localReader={localReader}><Book item={r} {...{marked,toggle}} full/></MotionDetails>:<div className="details">
        <div className="metaTop">{r.category}<span className="star"><Star size={14}/>{stars(r.stars)}</span></div>
        <h2>{r.name}</h2>
        <div className="author">{r.owner} &nbsp; / &nbsp; {r.language}</div>
        <p>{r.desc}</p>
        <Book item={r} {...{marked,toggle}} full/>
        {local&&<div className="choices">
          <div className="minihead">{many?'可选样片 · '+r.clips.length:'样片信息'}</div>
          {many?<div className="clips">{r.clips.map((c,i)=><button key={c.src} className={i===idx?'now':''} aria-pressed={i===idx} onClick={()=>pick(i)}><Play size={12} fill={i===idx?'currentColor':'none'}/><span>{c.title}</span><i>{fmtDuration(c.duration)}</i></button>)}</div>:<p className="single">{m.title} · {fmtDuration(m.duration)}</p>}
          <div className="provenance">{sourceTitle[m.source]}{m.shared?' · '+m.shared+' 个项目共用此样片':''}{m.cached?' · 本机缓存':' · 原站加载'}</div>
        </div>}
        <nav className="linksout">
          <a href={r.url} {...ext}><Github size={16}/>GitHub 项目<ArrowUpRight size={15}/></a>
          {local&&<a href={m.link||m.original} {...ext}><Link2 size={16}/>{m.source==='benchmark'?'实测记录':'样片来源'}<ArrowUpRight size={15}/></a>}
        </nav>
        <p className="legal">目录所列许可  {r.license==='NOASSERTION'||!r.license?'未明确':r.license}</p>
        {r.security==='caution'&&<a className="risk" href={r.audit} {...ext}><AlertCircle size={15}/>原目录提示风险，安装前查看审查记录</a>}
      </div>}
    </div>
  </Frame>
}
export function Summary({data,close}) {
  const [q,change]=useState('')
  const rows=data.rows
  const local=rows.filter(inlineClip), other=rows.filter(r=>r.clips[0]?.type==='link')
  const all=allClips(local)
  const count=t=>new Set(all.filter(m=>m.type===t).map(m=>m.src)).size
  const authored=local.filter(r=>forMode(r,'video')||forMode(r,'gif'))
  const ownVideo=authored.filter(r=>forMode(r,'video'))
  const missing=rows.filter(r=>!r.clips.length)
  return <Frame close={close} name="收录说明" kind="summary">
    <div className="boxtop"><h2>南天映选 · 收录说明</h2><button className="close" onClick={close} aria-label="关闭说明"><X/></button></div>
    <div className="notes">
      <p>按 <a {...ext} href="https://github.com/zhenbai123/GPT-code-video-skills/tree/ef323efe68a14e215307f067cc45782fcab9a279">2026 年 12 月 11 日目录</a>核对 {rows.length} 个项目，保留原分类与当时的星标数。公开资料核对至 12 月 13 日。</p>
      <p>{local.length} 个项目列入样片库。项目公开资料中，{ownVideo.length} 个有视频，另有 {authored.length-ownVideo.length} 个只找到动图。还有 {local.length-authored.length} 个只找到第三方实测。部分项目同时有多种样片，筛选结果会重叠。</p>
      <p>去掉共用文件后有 {count('video')} 条视频、{count('gif')} 张动图。部分样片是功能操作或效果片段。封面为低分辨率预览，悬停和播放会请求原站。源链接、地区和格式可能影响播放。另有 {other.length} 个项目需要去原站观看。</p>
      <p>样片来自项目公开材料和 <a {...ext} href="https://agentskillshub.top/best/claude-video-skills/">Agent Skills Hub</a> 的 16 条同题实测。本页只选取代表案例，项目展示效果与本机安装后表现可能有差异。书签只保存在当前浏览器，收藏不会触发安装。</p>
      <p>由 <a href="https://github.com/nantian721" {...ext}>南天</a> 整理。<a href="https://github.com/nantian721/nantian-video-skills" {...ext}>安装 Skill</a> · <a href="https://github.com/nantian721/nantian-video-skills/issues" {...ext}>反馈失效链接或联系移除</a></p>
      <p>另收录 <a href="https://prompt-motion.com/?tag=product-ui&model=claude" {...ext}>Prompt Motion</a>  的 246 条案例，按用途归入同一套分类。其中 126 条匹配到 Skillry 收录的作者原片，可用映选播放器观看。其余 120 条标明「原站观看」。封面和视频从来源站按需加载。中文参考提示词由映选编写，作者原文归作者所有。本机版在点击复制时只读取对应单条作者原文。在线版的「公开提示词」来自开源记录。</p>
      <h3>未收录样片的项目 <span>{missing.length}</span></h3>
      <p>只发现静态图片、示例输入、链接失效或暂时无法核实的项目均列在这里。</p>
      <input placeholder="查找未收录的项目" aria-label="查找未收录的项目" value={q} onChange={e=>change(e.target.value)}/>
      {missing.filter(r=>r.keyword.includes(q.toLowerCase())).map(r=><a className="excluded" key={r.key} href={r.url} {...ext}><span>{r.id}<small>{r.note}</small></span><ArrowUpRight size={15}/></a>)}
    </div>
  </Frame>
}
