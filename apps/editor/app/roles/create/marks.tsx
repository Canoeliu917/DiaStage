import {add,bones as skeleton,len,lerp,mul,perp,point as p,sub,unit,type Figure,type Pt} from './figure'
import { getStroke } from './vendor/freehand'

const black='#000'

export function nib(points:Pt[]){
  if(!points.length) return ''
  return 'M'+p(points[0]!)+points.slice(1).map((q,i)=>'Q'+p(points[i]!)+' '+p(lerp(points[i]!,q,.5))).join('')+'L'+p(points[points.length-1]!)
}

// Mouse speed controls pressure. A clipped heel and longer taper give a pen point.
export function Brush({line,size}:{line:Pt[];size:number}){
  const path=getStroke(line,{size,thinning:.74,smoothing:.48,streamline:.25,simulatePressure:true,
    start:{taper:3,cap:false},end:{taper:17,cap:false},last:true}) as Pt[]
  if(!path.length)return null
  return <g data-brush="" fill={black} stroke="none">
    <path d={nib(path)+'Z'}/>
  </g>
}

// Turn one gesture into a tapered patch on the far side of the raised seam.
// Compute in stage space so a sleeve changing direction does not turn the light.
function Wash({line,weight}:{line:Pt[];weight:number}){
  const widths=[0]
  for(let i=1;i<line.length;i++)widths.push(widths[i-1]!+len(sub(line[i]!,line[i-1]!)))
  const total=widths[widths.length-1]!
  if(!total)return null
  const away:Pt=[.6,.8]
  const flank=line.map((q,i)=>{
    const n=perp(unit(sub(line[Math.min(line.length-1,i+2)]!,line[Math.max(0,i-2)]!)))
    const shadow=mul(n,.6*n[0]+.8*n[1])
    const t=widths[i]!/total
    return add(q,mul(lerp(away,shadow,.7),Math.min(14,total*.31)*weight*Math.sin(Math.PI*t)**.82*(1.28-.62*t)))
  })
  return <g data-wash="" fill={black} stroke="none">
    <path d={nib([...line,...flank.reverse()])+'Z'}/>
    <path d={nib(line)} stroke={black} strokeWidth={weight*1.32} fill="none"/>
    {total>32&&<path d={nib(flank.slice(1,Math.ceil(.77*line.length)))} transform="translate(1.8 2.7)" fill="none" stroke={black} strokeWidth=".9"/>}
  </g>
}

export function Marks({f,bones,local}:{f:Figure;bones:readonly number[];local:boolean}){
  const strokes=f.ink.filter(s=>s.brush&&bones.includes(s.bone))
  if(!strokes.length)return null
  const frame=skeleton(f),[x,y]=unit(sub(f.hip,f.neck))
  return <g data-marks="" transform={local?`matrix(${y} ${x} ${-x} ${y} 0 0) translate(${-f.neck[0]} ${-f.neck[1]})`:undefined}>
    {strokes.map(({bone,points,brush},i)=>{
      const [a,b]=frame[bone]!,n=perp(unit(sub(b,a)))
      const line=points.map(([t,d])=>add(lerp(a,b,t),mul(n,d)))
      return brush==='shadow'?<Wash key={i} line={line} weight={f.weight/100}/>:<Brush key={i} line={line} size={3.5*f.weight/100}/>
    })}
  </g>
}
