import { memo } from 'react'
import { add, clamp, len, lerp, mul, perp, sub, unit, type Pt } from './figure'
import { nib } from './marks'
import { getStroke } from './vendor/freehand'

// Ease short tremors along the local tangent. Keep both ends, the pitch of the
// floorboards, and deliberate corners instead of snapping to a geometric shape.
export function setStroke(points:Pt[],smart:boolean):Pt[]{
  if(!smart||points.length<3)return points
  const last=points.length-1
  return points.map((p,i)=>{
    if(!i||i===last)return p
    const incoming=unit(sub(p,points[i-1]!)),outgoing=unit(sub(points[i+1]!,p))
    if(len(sub(incoming,outgoing))>1)return p
    const offset=(step:number)=>{
      const a=points[i-step]!,b=points[i+step]!
      const u=len(sub(p,a)),v=len(sub(b,p))
      return sub(lerp(a,b,u/(u+v||1)),p)
    }
    const drift=lerp(offset(1),offset(Math.min(3,i,last-i)),.32)
    return add(p,mul(drift,Math.min(.55,1.1/(len(drift)||1))))
  })
}

const SceneStroke=memo(function SceneStroke({line,black}:{line:Pt[];black:boolean}){
  if(line.length<2)return null
  const start=line[0]!,end=line[line.length-1]!
  const near=clamp((start[1]+end[1])/1160,0,1)
  const phase=start[0]*.19+start[1]*.11
  const samples:number[][]=[]
  let run=0,load=0
  for(let i=1;i<line.length;i++){
    const p=line[i-1]!,q=line[i]!,d=len(sub(q,p)),n=Math.ceil(d/4)
    if(!n)continue
    // A turn plants the pen. A quick return over a chair rail carries its weight.
    const turn=i===1?0:len(sub(unit(sub(q,p)),unit(sub(p,line[i-2]!))))*.5
    load=Math.max(load,turn*turn)
    const pressure=.57-.21*clamp(d/15,0,1)
    for(let j=0;j<n;j++){
      const t=run+d*j/n
      const press=.58*turn*Math.max(0,1-d*j/(n*13))+.24*Math.max(0,1-t/12)
      const grain=.17*Math.sin(t*.047+phase)+.09*Math.cos(t*.21-phase)
      samples.push([...lerp(p,q,j/n),clamp(pressure+press+grain,.06,1)])
    }
    run+=d
  }
  if(!run)return null
  samples.push([...end,.14])
  const dry=Math.min(24,run*.21)
  const stroke=getStroke(samples,{size:1.5+.65*near+1.45*load,thinning:.83,streamline:0,smoothing:.26,
    simulatePressure:false,start:{taper:Math.min(5,run*.1)},end:{taper:dry},last:true}) as Pt[]

  // A fine strand parts from the wet stroke at the lift. Do not double every contour.
  const tip:Pt[]=[end]
  let back=0
  for(let j=samples.length-2;j>=0&&back<dry;j--){
    const p=samples[j]! as Pt,q=samples[j+1]! as Pt
    const axis=sub(q,p)
    back+=len(axis)
    tip.push(add(p,mul(perp(unit(axis)),1.05*Math.sin(Math.PI*clamp(back/dry,0,1)))))
  }
  const depth=black?1:.34+.29*near+.29*load+.08*Math.cos(phase)
  const echo:Pt[]=[]
  if(run>48&&Math.sin(phase)>.15){
    const n=Math.ceil(samples.length*(.28+.16*Math.cos(phase)))
    for(let i=0;i<n;i++){
      const p=samples[i]! as Pt,q=samples[i+1]! as Pt
      const axis=unit(sub(q,p))
      const offset=(1-i/n)*(1.8+1.25*Math.cos(phase))
      if(!i)echo.push(add(p,mul(axis,-4)))
      echo.push(add(p,mul(perp(axis),offset)))
    }
  }
  return <g opacity={depth} fill={black?'#000':undefined}>
    {echo.length>2&&<path d={nib(echo)} stroke="#717575" strokeWidth=".88" fill="none" opacity=".72"/>}
    <path d={nib(stroke)+'Z'}/>
    {tip.length>3&&<path d={nib(tip)} stroke="#777a79" strokeWidth=".49" fill="none" opacity=".72"/>}
  </g>
})

export function Backdrop({lines,ink=[]}:{lines:Pt[][];ink?:number[]}){
  return <g data-scenery="" fill="#545958" stroke="none" pointerEvents="none">
    {lines.map((line,index)=><SceneStroke key={index} line={line} black={ink.includes(index)}/>)}
  </g>
}
