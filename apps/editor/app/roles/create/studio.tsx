'use client'

import { TurnArrow } from '../../../components/dia-editions/turn-arrow'
import { cafe, cafeInk } from './cafe'
import { memo, useRef, useState, useEffect, type PointerEvent } from 'react'
import { type Figure, type Pt, type Joint, add, sub, clamp, len, unit, mul, lerp, headCenter, lookAt, point,
  initial, limits, joints, move, reshape, stretch, drawLimb, drawCord, form, forms, decode, roots, trace, rad, cordPoints, gripIndex,
} from './figure'
import { Nodes, applyCurve, shape, revise, pickKnot, type Spline } from './curves'
import { Ink, nib, Brush, Head } from './ink'
import { contour } from './profile'
import { freshPose, randomFigure } from './cast'
import { Choices } from './accents'
import { folds,assist } from './folds'
import { adjust,Arrows,pickLimb,measures } from './tailor'
import { setStroke } from './scenery'
import { Card, weaves, sheetBox } from './card'
import { express as perform, tilt } from './expression'
import { design } from './cut'
import { lead, tug } from './pull'
import { StudioIcon } from './icons'

const tools=[['关节'],['画笔']]
const patterns=[['原形',[]],['上宽',contour(1.12,.88)],['圆润',contour(1.06,1.12)]] as const
const lineActions=['拉拽','扭转','固定','重画']
const segments=['左臂','右臂','左腿','右腿','躯干']
const base=initial()
const draftKey='diastage.role.draft.v1'
const savedNote='已保存'
const steps=[['头',3],['身',0],['衣服',2],['红线',4],['场景',5]] as const
const Sample=memo(function Sample({index}:{index:number}){return <svg viewBox="28 5 472 602" aria-hidden="true"><Ink f={{...form(index),weight:160}}/></svg>})
type Gesture={extend?:boolean;prop?:boolean;cloth?:number[];resize?:number;pull:number;down:Pt;at:Joint|null;part:number;points:Pt[];before:Figure}
const size=(f:Figure,arms:boolean)=>{
  const a=roots(f)
  const values=f.limbs.flatMap((s,i)=>s&&(i<2)===arms?[len(sub(s[0],a[i]!))+len(sub(s[1],s[0]))]:[])
  return values.length?Math.round(values.reduce((x,y)=>x+y,0)/values.length):0
}

function drawHead(f:Figure,line:Pt[]):Figure{
  const s=Math.sin(f.angle*rad), c=Math.cos(f.angle*rad)
  const path:Pt[]=line.map(pt=>{
    const [x,y]=sub(pt,f.neck)
    return [clamp((c*x+s*y)/(.0065*f.head*f.headWidth/100),-85,85),clamp((-s*x+c*y)/(.0065*f.head),-154,12)]
  })
  const yarn=f.yarn.length||len(path[0]!)<25?f.yarn:contour(1,1)
  if(!yarn.length)path.unshift([0,0])
  return {...f,yarn:[...yarn,path]}
}
function feed(g:Gesture,mode:number,finish=false):Figure {
  const {at,before,points,part,down}=g
  const p=points[points.length-1]!
  if(g.extend)return points.length>1?lead(before,points,finish):before
  if(g.resize!==undefined)return adjust(before,part,g.resize,sub(p,down),finish)
  if(mode===2&&part>0){
    if(points.length<2||part===1&&!finish)return before
    const line=setStroke(points,true)
    if(part===1){
      const cut=design(before,line)
      if(cut)return cut
    }
    if(!g.cloth)return before
    const stroke=trace(before,line,undefined,g.cloth)
    stroke.brush=part===1?'seam':'shadow'
    return {...before,ink:[...before.ink,stroke]}
  }
  if(mode===2&&finish){
    const fold=part<0&&!before.autoFolds?assist(before,points):null
    if(!fold&&points.length<2)return before
    const stroke=trace(before,fold?.line||setStroke(points,part<0),fold?.bone,g.cloth)
    if(fold||g.cloth)stroke.brush='seam'
    return stroke.bone===1?before:{...before,ink:[...before.ink,stroke]}
  }
  if(at) return move(before,at,add(at.at,sub(p,down)))
  if(points.length<2) return before
  if(mode===1) {
    if(part===4) {
      if(len(sub(p,down))<55) return before
      const [a,b]=down[1]<p[1]?[down,p]:[p,down]
      return reshape(before,{neck:a,hip:add(a,mul(unit(sub(b,a)),clamp(len(sub(b,a)),90,230)))})
    }
    return drawLimb(before,part,points)
  }
  if(mode===5){
    const stroke:Pt[]=setStroke(points,part<0).map(([x,y])=>[clamp(x,33,620),clamp(y,-51,680)])
    const scene=before.scene||[]
    return {...before,scene:[...scene,stroke],sceneInk:g.prop?[...before.sceneInk||[],scene.length]:before.sceneInk}
  }
  if(mode===3) return drawHead(before,points)
  if(mode===4) return drawCord({...before,anchor:undefined},points)
  return before
}

const nearest=(f:Figure,p:Pt)=>joints(f).sort((a,b)=>len(sub(p,a.at))-len(sub(p,b.at)))[0]!
function autoPart(f:Figure,p:Pt) {
  const starts=roots(f)
  return [0,1,2,3].sort((a,b)=>len(sub(p,starts[a]!))-len(sub(p,starts[b]!)))[0]!
}

function Marker({pt,focus=false}:{pt:Pt;focus?:boolean}){
  return <g transform={`translate(${point(pt)})`} className="sk-pin" data-focus={focus}>
    <circle r="16" fill="transparent"/>
    <circle r={focus?7:5.5} fill="#fff" stroke={focus?'#000':'#635f5a'} strokeWidth="1.5"/>
    <circle r={focus?3:1.8} fill="#292725"/>
  </g>
}

function Range({name,n,min,max,change,begin,degree=false}:{
  name:string;n:number;min:number;max:number;change:(n:number)=>void;begin:()=>void;degree?:boolean
}){
  return <label className="sk-range"><span>{name}</span>
    <input type="range" min={min} max={max} value={n} aria-label={name}
      onPointerDown={begin} onKeyDown={e=>{if(!e.repeat&&/^(Arrow|Page|Home|End)/.test(e.key))begin()}}
      onChange={e=>change(+e.currentTarget.value)}/>
    <output>{Math.round(n)}{degree?'°':''}</output></label>
}

export function Studio({offline=false}:{offline?:boolean}){
  const [f,set]=useState<Figure>(()=>({...base,scene:cafe,sceneInk:cafeInk}))
  const [spline,edit]=useState<Spline|null>(null)
  const handle=useRef<{s:Spline;i:number;j:number;p:Pt;f:Figure}|null>(null)
  const [mode,tool]=useState(3)
  const [detail,enlarge]=useState(false)
  const [prop,setProp]=useState(false)
  const step=mode<=1?1:mode===3?0:mode===2?2:mode-1
  const title=steps[step]![0]
  const started=useRef(false)
  useEffect(()=>{
    if(started.current)return
    started.current=true
    try {
      const raw=localStorage.getItem(draftKey)
      const saved=raw&&decode(raw,true)
      if(saved){set(saved);return}
    } catch {say('此处无法读取本地草稿。')}
    set(freshPose())
  },[])
  function keep(){
    try {
      localStorage.setItem(draftKey,JSON.stringify(f))
      edit(null);say(savedNote)
    } catch {say('无法保存到本机，请导出角色卡。')}
  }
  const [action,select]=useState(0)
  const [echo,show]=useState<Figure|null>(null)
  const loop=useRef(0)
  useEffect(()=>()=>cancelAnimationFrame(loop.current),[])
  function stop(){cancelAnimationFrame(loop.current);show(null)}
  function pullLine(g:Gesture,delta:Pt){return tug(g.before,g.part,delta,g.pull)}
  function spring(g:Gesture,delta:Pt){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){stop();return}
    const begin=performance.now()
    const force:Pt=len(delta)<4?[3,47]:delta
    function tick(now:number){
      const t=(now-begin)/1000
      if(t>.94){stop();return}
      const oscillation=Math.exp(-5.9*t)*(Math.cos(18*t)+.328*Math.sin(18*t))
      show(pullLine(g,mul(force,oscillation)))
      loop.current=requestAnimationFrame(tick)
    }
    loop.current=requestAnimationFrame(tick)
  }
  const [part,target]=useState(-1)
  const shown=echo||f
  const [clean,preview]=useState(false)
  const [hover,over]=useState<Pt|null>(null)
  const [line,sketch]=useState<Pt[]>([])
  const [note,say]=useState('')
  const [past,save]=useState<Figure[]>([])
  const [future,redo]=useState<Figure[]>([])
  const drawing=useRef<Gesture|null>(null)
  const svg=useRef<SVGSVGElement>(null)
  const file=useRef<HTMLInputElement>(null)
  const head=headCenter(f)
  const blank=mode===1&&part===4&&!f.limbs.some(Boolean)&&line.length===0
  const zoom=mode===3&&detail&&!clean
  function toggleCurve(){
    if(spline){edit(null);return}
    const s=shape(f,mode,mode===2?f.ink.length-1:0)
    if(!s){say('当前笔画太短或画笔还在载入。');return}
    say('');edit(s);preview(false)
  }
  function remember(){
    edit(null)
    save(prev=>[...prev.slice(-39),f])
    redo([])
    say('')
  }
  function apply(next:Figure) {remember();set(next);preview(false)}
  function choose(n:number){
    enlarge(false)
    edit(null);tool(n);preview(false);target(n===2?1:-1);say('');over(null)
  }
  function go(i:number){const n=steps[i]![1];choose(n)}
  function back(){
    edit(null);if(!past.length)return
    redo([...future,f]);set(past[past.length-1]!);save(past.slice(0,-1));say('')
  }
  function forward(){
    edit(null);if(!future.length)return
    save([...past,f]);set(future[future.length-1]!);redo(future.slice(0,-1));say('')
  }
  useEffect(()=>{
    function history(e:KeyboardEvent){
      if(e.target instanceof HTMLInputElement&&e.target.type==='text'||drawing.current||handle.current)return
      if(e.key==='Escape'&&spline){edit(null);return}
      if(!(e.ctrlKey||e.metaKey)||!['z','y'].includes(e.key.toLowerCase()))return
      e.preventDefault()
      if(e.shiftKey||e.key.toLowerCase()==='y')forward()
      else back()
    }
    window.addEventListener('keydown',history)
    return ()=>window.removeEventListener('keydown',history)
  })
  function locate(e:PointerEvent<SVGSVGElement>):Pt{
    const matrix=e.currentTarget.querySelector<SVGGElement>('[data-drawing]')!.getScreenCTM()!
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse())
    return [clamp(p.x,33,620),clamp(p.y,-51,680)]
  }
  function start(e:PointerEvent<SVGSVGElement>){
    const hit=e.target as Element
    if(!hit.closest('[data-drawing]')||e.button!==0||drawing.current||handle.current) return
    const down=locate(e)
    const felt=(mode===0||mode===3&&!zoom&&len(sub(down,f.neck))>8)&&hit.closest('[data-felt]')
    const at=felt?joints(f).find(j=>j.part===5)!:nearest(f,down)
    if(!clean&&(hit.closest('[data-tip]')||f.anchor&&len(sub(down,cordPoints(f).at(-1)!))<6)){
      edit(null)
      e.currentTarget.setPointerCapture(e.pointerId)
      drawing.current={extend:true,pull:-1,down,at:null,before:f,part:-1,points:[cordPoints(f).at(-1)!]}
      say('');return
    }
    if(spline){
      const [i,j]=pickKnot(spline,down)
      if(i===undefined||j===undefined)return
      e.currentTarget.setPointerCapture(e.pointerId)
      handle.current={s:spline,i,j,p:down,f}
      return
    }
    if(mode===5&&!clean&&(f.scene?.length||0)>=160){
      say('布景已满 160 笔。');return
    }
    const resize=hit.closest('[data-resize]')?.getAttribute('data-resize')
    if(mode===0&&!clean&&resize!=null){
      e.currentTarget.setPointerCapture(e.pointerId)
      drawing.current={resize:+resize,pull:-1,down,at:null,before:f,part,points:[down]}
      say('');return
    }
    const cord=cordPoints(f)
    const pick=gripIndex(cord,down)
    const onThread=!felt&&hit.closest('[data-wool]')
    const canPull=clean||mode===4&&action!==3||mode===0&&len(sub(at.at,down))>10||mode===3&&!zoom
    const pull=onThread&&canPull?(mode===4&&!clean?action:0):-1
    if(mode===3&&pull<0&&!felt&&len(sub(head,down))>f.head*.55+7)return
    if(mode===0&&!clean&&pull===-1)target(len(sub(down,at.at))<22&&at.part<4?at.part:pickLimb(f,down))
    if(pull===-1&&(clean||mode===0&&!felt&&len(sub(down,at.at))>27||mode===4&&action!==3))return
    let cloth:number[]|undefined
    if(mode===2&&pull<0){
      const finger=new DOMPoint(e.clientX,e.clientY)
      const panel=Array.from(e.currentTarget.querySelectorAll<SVGPathElement>('[data-cloth]')).reverse()
        .find(path=>path.isPointInFill(finger.matrixTransform(path.getScreenCTM()!.inverse())))
      if(!panel&&part===2)return
      cloth=panel?.dataset.cloth!.split(',').map(Number)
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    const selected=mode===1&&part<0?autoPart(f,down):part
    drawing.current={prop,cloth,pull,down,at:mode===0||felt?at:null,before:f,part:pull>=0?pick:selected,points:[down]}
    say('')
  }
  function drag(e:PointerEvent<SVGSVGElement>,finish=false){
    const pt=locate(e),g=drawing.current
    if(handle.current){
      const {s,i,j,p,f:before}=handle.current
      if(len(sub(p,pt))>0){
        const {spline:next,line:points}=revise(s,i,j,sub(pt,p))
        edit(next)
        set(applyCurve(next,points,drawHead))
      }else{edit(s);set(before)}
      if(finish){
        if(len(sub(p,pt))>0){save(prev=>[...prev.slice(-39),before]);redo([])}
        handle.current=null
      }
      return
    }
    if(!g){if(mode<=2&&!clean)over(pt);return}
    if(g.pull>=0){
      const delta=sub(pt,g.down)
      const next=pullLine(g,delta)
      if(!finish){show(next);return}
      drawing.current=null;over(null)
      if(g.pull===0) spring(g,delta)
      else {show(null);apply(next)}
      return
    }
    if(g.extend&&g.points.length===1&&len(sub(pt,g.down))<2){
      if(finish)drawing.current=null
      return
    }
    const last=g.points[g.points.length-1]!
    if(len(sub(last,pt))>(zoom?.38:1.4))g.points.push(pt)
    if(g.points.length>1||finish&&(g.resize!==undefined||mode===2)){
      const next=feed(g,mode,finish)
      set(next)
      if(!g.extend&&(mode===1||mode===2&&g.part<=1)) sketch(g.points.slice())
      if(finish){
        if(next!==g.before){save(prev=>[...prev.slice(-39),g.before]);redo([])}
        if(!g.extend&&mode===1&&part===4&&next!==g.before)target(-1)
      }
    }
    if(finish){sketch([]);drawing.current=null;over(null)}
  }
  function write(){
    const exportNode=svg.current!.cloneNode(true) as SVGSVGElement
    exportNode.querySelectorAll('[data-edit],[data-guides]').forEach(node=>node.remove())
    exportNode.setAttribute('viewBox',sheetBox)
    exportNode.setAttribute('width','2000')
    exportNode.setAttribute('height','2368')
    const meta=document.createElementNS('http://www.w3.org/2000/svg','metadata')
    meta.id='diastage-figure';meta.textContent=JSON.stringify(f)
    exportNode.prepend(meta)
    const blob=new Blob([new XMLSerializer().serializeToString(exportNode)],{type:'image/svg+xml;charset=utf-8'})
    const a=document.createElement('a')
    a.download=(f.name.trim()||'未命名')+'-自创角色卡.svg'
    a.href=URL.createObjectURL(blob);a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    say('已导出')
  }
  const range=(label:string,key:'angle'|'headWidth'|'head'|'waist'|'shoulder'|'breadth'|'weight'|'hem'|'sag'|'leftToe'|'rightToe'|'pelvis',min:number,max:number)=>
    <Range name={label} n={f[key]} min={min} max={max} degree={['angle','leftToe','rightToe','pelvis'].includes(key)} begin={remember} change={n=>set(key==='breadth'?{...f,breadth:n,limbWidths:undefined}:key==='angle'?lookAt(f,n):reshape(f,{[key]:n}))}/>
  const active=hover?nearest(f,hover):null
  const guided=mode===2&&part<0&&!f.autoFolds&&!clean&&!spline
  const suggestion=guided?assist(f,line.length?line:hover?[hover]:[]):null
  const selected=mode===0&&part>=0&&f.limbs[part]
  const arm=size(f,true),leg=size(f,false),height=Math.round(len(sub(f.neck,f.hip)))
  return <main onPointerDownCapture={stop} className="sk-page" data-offline={offline}>
    <header className="sk-top">
      <a href={offline?'http://127.0.0.1:4826/':'/'} className="sk-brand">咫台 DiaStage</a>

      <nav>
        <button title="打开" aria-label="打开" onClick={()=>file.current?.click()}><StudioIcon name="open"/></button>
        <input type="file" ref={file} hidden accept=".svg,image/svg+xml" onChange={async e=>{
          const chosen=e.target.files?.[0];e.target.value=''
          if(!chosen) return
          const next=decode(await chosen.text())
          if(next){apply(next);choose(0)}else say('请打开从这里导出的自创角色卡 SVG。')
        }}/>
        <button aria-label="撤销" title="撤销 · Ctrl + Z" disabled={!past.length} onClick={back}><TurnArrow/></button>
        <button aria-label="重做" title="重做 · Ctrl + Shift + Z" disabled={!future.length} onClick={forward}><TurnArrow forward/></button>
        <button title="保存" aria-label={'保存'+title} disabled={blank} onClick={keep}><StudioIcon name="save"/></button>
        <button title="导出 SVG" aria-label="导出" disabled={blank} onClick={write}><StudioIcon name="export"/></button>
      </nav>
    </header>
    <div className="sk-layout">
      <nav className="sk-steps" aria-label="角色设计">
        {steps.map(([label],i)=><button key={label} aria-pressed={step===i} onClick={()=>go(i)}>
          <StudioIcon name={([1,0,2,3,4] as const)[i]!}/><span>{label}</span>
        </button>)}
      </nav>
      <section className="sk-center" data-detail={zoom}>
        <div className="sk-paper">
        <svg ref={svg} xmlns="http://www.w3.org/2000/svg" className="sk-card" data-tool={mode} aria-label="自创角色卡画布"
          viewBox={zoom?`${head[0]-100} ${head[1]-90} 200 180`:sheetBox}
          onPointerDown={start} onPointerMove={e=>drag(e)} onPointerUp={e=>drag(e,true)} onPointerLeave={()=>over(null)}
          onPointerCancel={()=>{stop();if(handle.current){set(handle.current.f);edit(handle.current.s);handle.current=null}if(drawing.current)set(drawing.current.before);drawing.current=null;sketch([])}}>
          <Card f={shown} showFigure={!blank}>
            {!clean&&<g data-guides="">
              {blank&&<g fill="#625e59" textAnchor="middle">
                <path d="M246 133Q222 210 234 300 M223 281L234 300L245 281" fill="none" stroke="#bcb8b3" strokeWidth="2"/>
              </g>}
              {mode===0&&joints(shown).map((j,i)=>{
                const focus=!!active&&!!hover&&len(sub(hover,j.at))<23&&active.part===j.part
                return (j.part!==5||focus)&&<Marker key={i} pt={j.at} focus={focus}/>
              })}
              {selected&&<Arrows f={f} i={part}/>}
              {guided&&<g data-suggestions="" fill="none" strokeLinecap="round" pointerEvents="none">
                {folds(f).map(({line,label},i)=><path key={i} d={nib(line)} data-fold={label} stroke="#8c9292" strokeWidth="2.1" opacity=".7"/>)}
                {suggestion&&!line.length&&<path d={nib(suggestion.line)} stroke="#000" strokeWidth="3.2"/>}
              </g>}
              {mode===1&&part!==4&&roots(f).map((pt,i)=><Marker key={i} pt={pt} focus={part===i||part===-1&&!!hover&&autoPart(f,hover)===i}/>)}
              {mode===3&&<circle cx={f.neck[0]} cy={f.neck[1]} r="2" fill="#fff" stroke="#b70b0e" strokeWidth=".8"/>}
              <g>{line.length>1&&(mode===2?<Brush line={suggestion?.line||line} size={4.7*f.weight/100}/>:<path d={nib(line)} stroke="#000" opacity={mode===1?.25:.6} strokeWidth={mode===1?1.9:1} fill="none"/>)}</g>
              {spline&&<Nodes s={spline}/>}
            </g>}
          </Card>
        </svg>
        </div>
        <div className="sk-foot">
          <button title="从空白起笔" aria-label="从空白起笔" onClick={()=>{
            apply({...base,scene:f.scene,sceneInk:f.sceneInk,limbs:[null,null,null,null],name:'',dress:f.dress})
            choose(1);target(4)
          }}><StudioIcon name="blank"/></button>
          <input aria-label="角色名" value={f.name} maxLength={8} placeholder="未命名" onFocus={remember} onChange={e=>set({...f,name:e.target.value})}/>
          <button title="随机自创" aria-label="随机自创" onClick={()=>{apply(randomFigure(f));choose(3)}}><StudioIcon name="random"/></button>
          <button title="预览" aria-label="预览" aria-pressed={clean} onClick={()=>{edit(null);preview(!clean)}} disabled={blank}>
            <svg viewBox="0 0 40 40" fill="currentColor"><path d="M2 21Q19 0 38 20Q21 39 2 21M4 21Q20 35 36 20Q20 6 4 21" fillRule="evenodd"/><circle cx="20" cy="20" r="6"/><circle cx="22" cy="18" r="1.7" fill="white"/></svg>
          </button>
        </div>
      </section>
      <span role="status">{note}</span>
      <aside className="sk-right" data-mode={mode}>
        {step===1&&<>
        <div className="sk-forms">{forms.map((name,i)=><button key={name} title={name} aria-label={name} aria-pressed={f.shape===i}
          onClick={()=>{const {neck,hip,shoulder,waist,breadth,head,limbs,angle}=form(i)
            const next={...f,shape:i,neck,hip,shoulder,waist,breadth,head,limbs,angle,limbWidths:undefined,pelvis:0,leftToe:0,rightToe:0}
            apply(f.mood===undefined?next:perform(next,f.mood,f.gaze??1));choose(0)}}>
          <Sample index={i}/></button>)}</div>
        <div className="sk-tools">
          {tools.slice(0,2).map(([name],i)=><button key={name} aria-pressed={mode===i&&!clean} onClick={()=>choose(i)}>
            <StudioIcon name={i?'draw':'joint'}/>{name}</button>)}
        </div>
        </>}
        {mode===0&&<div className="sk-parts sk-limb-tools">
          {segments.slice(0,4).map((name,i)=><button key={name} disabled={!f.limbs[i]} aria-pressed={i===part&&!clean} onClick={()=>{preview(false);target(i===part?-1:i)}}>{name}</button>)}
        </div>}
        {selected&&!clean&&<div className="sk-parts sk-limb-tools">
          {measures.map((label,n)=><button key={label} onClick={()=>apply(adjust(f,part,n,[0,0],true))}>
            <span aria-hidden="true" className={n<2?'':'sk-vertical'}>{n%2?'←→':'→←'}</span>{label}</button>)}
        </div>}
        {mode===1&&<div className="sk-parts">{['自动',...segments].map((s,i)=><button key={s}
          aria-pressed={part===i-1} onClick={()=>target(i-1)}>{s}</button>)}</div>}
        {mode===5&&<div className="sk-tools">
          <button aria-pressed={!prop} onClick={()=>{setProp(false);preview(false)}}>后景</button>
          <button aria-pressed={prop} onClick={()=>{setProp(true);preview(false)}}>道具</button>
        </div>}
        {mode===5&&<div className="sk-actions">
          <button className="sk-action" aria-pressed={part<0} onClick={()=>target(part<0?0:-1)}>理线</button>
          <button className="sk-action" aria-label="退一笔" title="退一笔" disabled={!f.scene?.length} onClick={()=>apply({...f,anchor:f.anchor?.kind==="prop"&&f.anchor.index===f.scene!.length-1?undefined:f.anchor,scene:f.scene!.slice(0,-1),sceneInk:f.sceneInk?.filter(i=>i<f.scene!.length-1)})}><TurnArrow/></button>
          {!f.scene?.length&&<button className="sk-action" onClick={()=>apply({...f,scene:cafe,sceneInk:cafeInk})}>桌椅</button>}
          {!!f.scene?.length&&<button className="sk-action" onClick={()=>apply({...f,anchor:f.anchor?.kind==="prop"?undefined:f.anchor,scene:[],sceneInk:[]})}>清空</button>}
        </div>}
        {mode===2&&<>
        <div className="sk-parts sk-brushes">{[1,0,2].map(i=>
          <button key={i} aria-pressed={Math.max(part,0)===i} onClick={()=>{target(i||-1);edit(null);preview(false);say('')}}>
            <svg viewBox="0 0 70 32" aria-hidden="true"><path fill="#000" d={[
              'M7 27Q23 10 55 5Q28 11 7 27M19 28Q34 13 62 11Q39 16 19 28M33 27L51 19L42 24Z',
              'M4 23C16 28 33 2 54 8Q65 10 64 16C51 -3 18 33 4 23',
              'M5 25Q35 -1 65 9Q37 12 19 25L36 12ZM29 23Q44 12 59 14L45 17Z',
            ][i]}/></svg>{['衣褶','衣线','铺影'][i]}
          </button>)}</div>
        <div className="sk-actions">
          {part<=0&&<button className="sk-action" aria-pressed={!!f.autoFolds} onClick={()=>apply({...f,autoFolds:!f.autoFolds})}>自动褶</button>}
          {part<=0&&!f.autoFolds&&<button className="sk-action" aria-pressed={part<0} onClick={()=>{target(part<0?0:-1);edit(null)}}>辅助线</button>}
          <button className="sk-action" disabled={!f.ink.length&&!Object.keys(f.cut||{}).length} onClick={()=>apply({...f,ink:[],cut:{}})}>清笔</button>
        </div>
        <Choices kind="lapel" f={f} apply={apply}/>
        <Choices kind="tie" f={f} apply={apply}/>
        <Range name="墨影" n={f.shade??50} min={0} max={100} begin={remember} change={shade=>set({...f,shade})}/>
        {range('墨重','weight',55,195)}
        </>}
        {mode===3&&<div className="sk-actions">
          <button className="sk-action" onClick={toggleCurve} aria-pressed={!!spline}>{spline?'完成':'修形'}</button>
          <button className="sk-action" onClick={()=>{
            const {head,angle,headWidth}=form(f.shape)
            apply({...f,yarn:[],head,angle:f.mood===undefined?angle:tilt(f.mood,f.gaze??1),headWidth,weave:0,strandWeight:100})
          }}>复原</button>
          <button className="sk-action" aria-pressed={zoom} onClick={()=>{enlarge(!zoom);preview(false)}}>{zoom?'全身':'放大'}</button>
        </div>}
        {mode===4&&<>
          <div className="sk-parts sk-line-tools">{lineActions.map((label,i)=><button key={label} aria-pressed={action===i} onClick={()=>{edit(null);select(i);say('');preview(false)}}>
            <svg viewBox="0 0 58 37" aria-hidden="true" fill="#000">
              <path d={['M25 3H29L28 15L35 11L26 22L18 10L25 15Z','M5 15L13 16L10 18Q15 30 35 25Q14 35 7 20L4 23ZM50 20L43 18L46 16Q41 7 29 9Q46 3 49 15L53 12Z','M26 3L39 9L34 11L33 18L29 20L22 34L26 19L21 14L26 11ZM27 6L29 10L35 9Z','M16 28L22 16L42 1L49 7L26 25ZM20 24L25 19L24 18ZM25 16L29 20L45 6L42 5Z'][i]} fillRule="evenodd"/>
              <path d={['M3 7Q9 30 26 30T55 4','M2 12C18 9 39 33 38 20S16 3 20 17S47 23 56 10','M3 7Q19 32 26 24Q40 34 55 15','M3 18Q3 33 17 28C38 22 33 38 54 21'][i]} fill="none" stroke="#b70b0e" strokeWidth="1.9"/>
            </svg>{label}</button>)}</div>
          <div className="sk-actions">
            <button className="sk-action" onClick={()=>apply({...f,cord:[],pin:null,anchor:undefined,sag:base.sag})}>收线</button>
            {!f.pin&&<button className="sk-action" onClick={toggleCurve} aria-pressed={!!spline}>{spline?'完成':'修形'}</button>}
            {f.pin&&<button className="sk-action" onClick={()=>apply({...f,pin:null})}>松开</button>}
          </div>
        </>}
        {mode===4&&range('垂度','sag',0,190)}
        {mode===5&&<div className="sk-dry">
          <svg viewBox="0 0 260 38" aria-hidden="true"><path d="M3 28Q51 21 92 12L43 24Q124 5 241 10L151 10L212 12Q108 13 4 31M56 28Q122 14 254 12L142 17Z" fill={prop?"#000":"#9ea2a3"}/>
          <path d="M3 24Q82 8 177 7M31 33Q158 15 230 16" stroke="#c4c6c7" fill="none"/></svg>

        </div>}
        {mode===3&&<>

          <div className="sk-forms sk-weaves">
            {weaves.map((title,i)=><button key={title} title={title} aria-label={title} aria-pressed={(f.weave??0)===i} onClick={()=>apply({...f,weave:i})}>
              <svg viewBox="0 0 60 48" fill="none" stroke="#b70b0e" strokeLinecap="round">
                {Array.from({length:8},(_,j)=><path key={j} strokeWidth={j%3?1.55:.7}
                  transform={`translate(0 ${j*2.2})`} d={[
                    'M6 23Q24 9 54 8','M5 8Q26 10 54 23',
                    j%2?'M6 24Q32 8 54 6':'M6 6Q34 12 54 24','M5 18C27 -9 40 38 55 9'
                  ][i]}/>)}
              </svg>
            </button>)}
          </div>

        <Choices kind="hat" f={f} apply={apply}/>
        <div className="sk-forms sk-heads">
          {patterns.map(([title,lines])=><button key={title} title={title} aria-label={title} aria-pressed={JSON.stringify(f.yarn[0])===JSON.stringify(lines[0])} onClick={()=>apply({...f,yarn:[...lines]})}>
            <svg viewBox="-55 -116 110 126"><Head lines={[...lines]} mood={f.mood} gaze={f.gaze} pitch={f.angle} weave={f.weave} weight={f.strandWeight}/></svg>
          </button>)}
        </div>
        </>}
        {(mode===0||mode===1||mode===3)&&<div className="sk-adjust" key={mode}>

        {mode===3&&<>
          <Range name="线重" n={f.strandWeight??100} min={72} max={128} begin={remember} change={n=>set({...f,strandWeight:n})}/>
        {range('大小','head',...limits.head)}
        {range('宽度','headWidth',...limits.headWidth)}
        {range('偏转','angle',...limits.angle)}
        </>}
        {mode!==3&&<>

        {range('肩宽','shoulder',54,148)}
        {range('胯宽','waist',46,122)}
        {range('胯倾','pelvis',-18,18)}
        <Range name="躯干" n={height} min={90} max={235} begin={remember}
          change={n=>set(reshape(f,{neck:lerp(f.hip,f.neck,n/len(sub(f.neck,f.hip)))}))}/>

        {arm>0&&<Range name="臂长" n={arm} min={Math.min(95,arm)} max={Math.max(275,arm)} begin={remember} change={n=>set(stretch(f,true,n/arm))}/>}
        {leg>0&&<Range name="腿长" n={leg} min={Math.min(145,leg)} max={Math.max(345,leg)} begin={remember} change={n=>set(stretch(f,false,n/leg))}/>}
        {f.limbs[2]&&range('左踝','leftToe',-20,38)}
        {f.limbs[3]&&range('右踝','rightToe',-20,38)}
        {range('粗细','breadth',58,145)}
        </>}
        </div>}
      </aside>
    </div>
  </main>
}

