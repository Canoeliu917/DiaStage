import { useId, type ReactNode } from 'react'
import { add, clamp, lerp, mul, perp, point as p, sub, unit, type Figure, type Pt } from './figure'
import { Marks } from './marks'

// The page light stays above the left shoulder even when the drawing turns.
export const inkLevel=(f:Figure)=>clamp((f.shade??50)/100,0,1)
export const darkSide=([x,y]:Pt)=>.6*x+.8*y

// A short pressure stroke on a quadratic seam. Its split tip only retraces
// part of the stroke, with no random offsets when the pose changes.
export function pen(a:Pt,b:Pt,c:Pt,weight:number,split=false){
  const at=(t:number,width=0)=>{
    const u=lerp(a,b,t),v=lerp(b,c,t)
    return p(add(lerp(u,v,t),mul(perp(unit(sub(v,u))),width*weight)))
  }
  return `M${p(a)} L${at(.14,.85)} Q${at(.4,.53)} ${p(c)}
    Q${at(.52,-.09)} ${at(.24,-.53)} L${p(a)}Z`+
    (split?`M${at(.18,1.29)} Q${at(.44,.83)} ${at(.85,.28)} Q${at(.44,1.25)} ${at(.18,1.29)}Z`:'')
}

// Offset the actual outline towards the light and ink only the exposed rim.
// Clip joint folds and cast shadows to the same piece of cloth.
export function Cloth({f,d,bones=[],undo,strokes,children}:{f:Figure;d:string;bones?:number[];undo?:string;strokes?:string;children?:ReactNode}){
  const id='fabric'+useId().replace(/[^a-zA-Z0-9_-]/g,'')
  const torso=bones[0]===0
  const ink=inkLevel(f)
  const down:Pt=torso?unit(sub(f.hip,f.neck)):[0,1]
  const shift:Pt=[-darkSide(perp(down)),darkSide(down)]
  return <>
    <path fill="#fff" stroke="#000" strokeLinejoin="miter" strokeMiterlimit="2.8"
      strokeWidth={(bones.length?1.64:1.38)*f.weight/100} d={d} data-cloth={bones.length?bones.join(','):undefined}/>
    <defs><clipPath id={id}><path d={d}/></clipPath></defs>
    <g clipPath={`url(#${id})`}>
      {ink>0&&<g fill="#000" stroke="none" opacity={Math.min(1,ink*3)}>
        <path fillRule="evenodd" d={`M-900-900H900V900H-900Z${d}`}
          transform={`translate(${p(mul(shift,-ink*(torso?7:bones.length?4:1.7)))})`}/>
        <g transform={undo}>{children}</g>
      </g>}
      {strokes&&<path d={strokes} fill="#000" stroke="none" transform={undo}/>}
      {!!bones.length&&!!f.ink.length&&<g transform={undo}><Marks f={f} bones={bones} local={torso}/></g>}
    </g>
  </>
}
