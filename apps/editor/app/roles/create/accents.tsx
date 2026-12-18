import { hats } from './hats'
import { ties, collars } from './adorn'
import { angle, sub, clamp, point as p, type Figure } from './figure'
import { profile } from './profile'

const items={hat:hats,lapel:collars,tie:ties}
const frames={hat:'-47 -42 94 56',lapel:'-52 -16 104 85',tie:'-42 -10 84 111'}

function Detail({data}:{data:typeof hats[number]}){
  return <g stroke="#000" strokeWidth="1.45" strokeLinejoin="miter" strokeLinecap="round">
    <path d={data.face} fill="#fff"/>
    <path d={data.ink} fill="#000" stroke="none"/>
    <path d={data.line} strokeWidth="1" fill="none"/>
  </g>
}

export function Choices({kind,f,apply}:{kind:keyof typeof items;f:Figure;apply:(f:Figure)=>void}){
  return <div className="sk-accents" data-kind={kind}>
    {items[kind].map((item,i)=><button key={item.name} title={item.name} aria-label={item.name}
      aria-pressed={f[kind]===i} onClick={()=>apply({...f,[kind]:f[kind]===i?undefined:i})}>
      <svg viewBox={frames[kind]} aria-hidden="true"><Detail data={item}/></svg>
    </button>)}
  </div>
}

export function Neckwear({f}:{f:Figure}){
  if(f.lapel===undefined&&f.tie===undefined)return null
  const turn=angle(sub(f.hip,f.neck))-90
  return <g transform={`translate(${p(f.neck)}) rotate(${turn}) scale(${clamp(f.shoulder/106,.8,1.2)})`}>
    {f.lapel!==undefined&&<Detail data={collars[f.lapel]!}/>}
    {f.tie!==undefined&&<g transform={`translate(0 5) rotate(${-turn*.38})`}><Detail data={ties[f.tie]!}/></g>}
  </g>
}

export function Hat({f}:{f:Figure}){
  if(f.hat===undefined)return null
  const y=profile(f.yarn).map([0,-83])[1]
  return <g transform={`translate(0 ${y}) scale(${(f.gaze??1)<0?-1.54:1.54} 1.54)`}><Detail data={hats[f.hat]!}/></g>
}
