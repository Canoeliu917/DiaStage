import { type Figure,type Pt,angle,bones,sub,len,unit,perp,add,mul,clamp,lerp,point,limbWidth,resizeLimb } from './figure'

const dot=([x,y]:Pt,[a,b]:Pt)=>x*a+y*b

export function pickLimb(f:Figure,pt:Pt){
  let selected=-1,gap=32
  bones(f).slice(2).forEach(([a,b],k)=>{
    const v=sub(b,a)
    if(!len(v))return
    const p=lerp(a,b,clamp(dot(sub(pt,a),v)/dot(v,v),0,1))
    const d=len(sub(pt,p))
    if(d<gap){gap=d;selected=Math.floor(k/2)}
  })
  return selected
}

function axes(f:Figure,i:number){
  const pair=bones(f).slice(2+2*i,4+2*i)
  const [a,b]=pair.sort(([a,b],[c,d])=>len(sub(d,c))-len(sub(b,a)))[0]!
  const tangent=unit(sub(b,a))
  return {origin:lerp(a,b,.5),tangent,normal:perp(tangent)}
}

export const measures=['收窄','外扩','缩短','伸长']
export function adjust(f:Figure,i:number,handle:number,delta:Pt,finish:boolean){
  const {normal,tangent}=axes(f,i)
  const width=limbWidth(f,i),sign=handle%2?1:-1
  const tap=finish&&len(delta)<3
  if(handle<2)return resizeLimb(f,i,width+(tap?sign*6:Math.round(dot(delta,normal)*sign*1.5)),1)
  return resizeLimb(f,i,width,1+(tap?sign*.04:dot(delta,tangent)/210))
}

export function Arrows({f,i}:{f:Figure;i:number}){
  if(!f.limbs[i])return null
  const {origin,tangent,normal}=axes(f,i)
  const side=24+limbWidth(f,i)*.13
  return <g data-limb={i}>
    {measures.map((title,n)=>{
      const direction=n<2?normal:tangent
      const pos=n<2?add(origin,mul(normal,n?side:-side)):
        add(origin,mul(tangent,n===3?23:-23))
      const d=n%2?'M-2 0L-14 .5 M-9 -5L-15 0L-9 5 M2 0L14 -.5 M9 -5L15 0L9 5':
        'M-15 0L-3 .5 M-8 -5L-2 0L-8 5 M15 0L3 -.5 M8 -5L2 0L8 5'
      return <g key={n} data-resize={n} aria-label={title} transform={`translate(${point(pos)}) rotate(${angle(direction)})`}>
        <title>{title}</title>
        <rect x="-18" y="-13" width="36" height="26" fill="transparent"/>
        <path d={d} fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/>
        <path d={d} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
      </g>
    })}
  </g>
}
