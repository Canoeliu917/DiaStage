import {add,sub,mul,len,lerp,unit,perp,bones,trace,rad,point,cordPoints,drawCord,type Pt,type Figure} from './figure'

import { profile } from './profile'

// Only geometry is delegated to Paper.js. No scene or SVG from a saved file is evaluated.
type Vector={x:number;y:number}
type PaperPath={
  segments:{point:Vector;handleIn:Vector;handleOut:Vector}[]
  simplify(tolerance:number):boolean
  length:number
  getPointAt(offset:number):Vector
}
type Scope={
  project:unknown
  setup(size:number[]):void
  Path:new(options:{insert:false;segments:unknown[]})=>PaperPath
}
declare global { interface Window {paper?:Scope} }
type Knot=[Pt,Pt,Pt] // anchor and absolute incoming/outgoing handles
export type Spline={knots:Knot[];mode:number;index:number;source:Figure;origin:Knot[]}
const xy=(a:Vector):Pt=>[a.x,a.y]

export function shape(f:Figure,mode:number,index:number):Spline|null{
  const scope=window.paper
  if(!scope)return null
  if(!scope.project)scope.setup([650,852])
  let pts:Pt[]
  if(mode===3){
    const a=f.angle*rad
    pts=profile(f.yarn).guide.map(([u,v])=>{
      const x=u*f.headWidth/100
      return add(f.neck,mul([x*Math.cos(a)-v*Math.sin(a),v*Math.cos(a)+x*Math.sin(a)],f.head*.0065))
    })
  } else if(mode===2) {
    const stroke=f.ink[index]!
    const [a,b]=bones(f)[stroke.bone]!
    pts=stroke.points.map(([t,y])=>add(lerp(a,b,t),mul(perp(unit(sub(b,a))),y)))
  }else pts=cordPoints(f)
  if(pts.length<2)return null
  const path=new scope.Path({segments:pts,insert:false})
  path.simplify(mode===3?1.6:3.5)
  if(path.segments.length<2)return null
  const knots=path.segments.map((s):Knot=>{
    const p=xy(s.point)
    return [p,add(p,xy(s.handleIn)),add(p,xy(s.handleOut))]
  })
  return {knots,mode,index,source:f,origin:knots}
}

export function revise(edit:Spline,i:number,j:number,delta:Pt){
  const knots=edit.knots.slice()
  const k=knots[i]!
  if(edit.mode===3){
    const drift=sub(add(k[j]!,delta),edit.origin[i]![j]!)
    const max=(j?12:7)*edit.source.head/100
    if(len(drift)>max)delta=sub(delta,mul(unit(drift),len(drift)-max))
  }
  knots[i]=k.map((q,m)=>!j||j===m?add(q,delta):q) as Knot
  const path=new window.paper!.Path({insert:false,segments:knots.map(([p,a,b])=>[p,sub(a,p),sub(b,p)])})
  const n=Math.max(12,Math.min(180,Math.ceil(path.length/(edit.mode===3?1.1:3))))
  const line=Array.from({length:n+1},(_,i)=>xy(path.getPointAt(path.length*i/n)||{x:k[0][0],y:k[0][1]}))
  return {spline:{...edit,knots},line}
}

export function applyCurve(edit:Spline,points:Pt[],head:(f:Figure,l:Pt[])=>Figure){
  const {mode,index,source:f}=edit
  if(mode===4)return drawCord(f,points)
  if(mode===2){
    const ink=f.ink.slice()
    const old=f.ink[index]!
    const stroke=trace(f,points,old.brush?old.bone:undefined)
    if(stroke.bone===1)return f
    ink[index]={...stroke,brush:old.brush}
    return {...f,ink}
  }
  const yarn=f.yarn.slice()
  yarn[index]=head({...f,yarn:[]},points).yarn[0]!
  return {...f,yarn}
}

function locked(s:Spline,i:number){
  return s.mode===4&&(i===0||i===s.knots.length-1)||s.mode===3&&(i===0||i===s.knots.length-1)
}
function controls(s:Spline,i:number){
  return s.knots[i]!.map((q,j)=>j===0?!locked(s,i):((j===1?i>0:i<s.knots.length-1)&&len(sub(q,s.knots[i]![0]))>1))
}
export function pickKnot(s:Spline,pt:Pt){
  let best=s.mode===3?5:15
  let pick:number[]=[]
  s.knots.forEach((k,i)=>controls(s,i).forEach((ok,j)=>{
    const d=len(sub(k[j]!,pt))
    if(ok&&d<best){pick=[i,j];best=d}
  }))
  return pick
}
export function Nodes({s}:{s:Spline}){
  const r=s.mode===3?1.9:5.5
  return <g data-nodes="" stroke="#272321" fill="white" strokeWidth={r*.28}>
    <path fill="none" opacity=".68" d={'M'+point(s.knots[0]![0])+s.knots.slice(1).map(([q,a],i)=>
      'C'+point(s.knots[i]![2])+' '+point(a)+' '+point(q)).join('')}/>
    {s.knots.map((k,i)=><g key={i}>
      {controls(s,i).map((ok,j)=>ok&&<g key={j} className="sk-pin">
        {!!j&&<path d={'M'+point(k[0])+'L'+point(k[j]!)} stroke="#6c6661"/>}
        {j?<circle cx={k[j]![0]} cy={k[j]![1]} r={r*.78}/>:<rect x={k[0][0]-r} y={k[0][1]-r} width={2*r} height={2*r} stroke="#b70b0e"/>}
      </g>)}
    </g>)}
  </g>
}
