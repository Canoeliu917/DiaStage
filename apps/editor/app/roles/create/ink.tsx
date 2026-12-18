import { Hat, Neckwear } from './accents'
import { memo } from 'react'
import { add,trace,bones,clamp,cordPoints,lerp,mul,perp,point as p,roots,sub,unit,type Figure,type Pt } from './figure'
import { Brush } from './marks'
export { Brush,nib } from './marks'
import { Limb,Grip } from './limb'
import { Costume } from './costume'
import { strands } from './threads'
import { profile } from './profile'
import { folds } from './folds'

const black='#000'

// Width, crown lift, fibre tension and forward sweep. Keep the neck tied at (0,0).
const felt=[
  [1,1,0,3],[.92,1.05,.3,2],[1.02,.94,-.46,4],[1.07,1.06,.48,3],
  [1.08,.91,.72,6],[.99,1.02,-.28,2],[.95,1.06,.35,6],[1.04,.9,-.54,1],
] as const
export const Head=memo(function Head({lines,weave=0,weight=100,mood,gaze=0,pitch=0}:{
  lines:Pt[][];weave?:number;weight?:number;mood?:number;gaze?:number;pitch?:number
}){
  const {map}=profile(lines)
  const direction=.72*gaze+.28*Math.sin(pitch*Math.PI/90)
  function turn(pt:Pt,i:number){
    const [x,y]=pt, strand=i>=8&&i<63
    const mirrored=strand&&(weave===1||weave===2&&((i>=14&&i<22)||(i>=27&&i<35)||(i>=42&&i<48)||i>=56))
    const arc=strand&&weave===3?Math.max(0,1-(x/31)**2)*Math.sin(-y*.032)*(6+x*.34):0
    const [u,v]=map([mirrored?4-x:x,y+arc])
    if(mood===undefined&&!direction)return [u,v] as Pt
    const [width,lift,tension,sweep]=felt[mood??0]!
    const h=Math.min(1,Math.max(0,-v/100)), arch=4*h*(1-h)
    const flow=mood===5&&i%4<2?-tension:tension
    const bend=strand?arch*flow*(5-u*u/190+direction*u*.29):0
    return [u*width+direction*(sweep*h+7*arch*(.35+h)),v*lift-bend-direction*u*arch*(strand?.29:.17)] as Pt
  }
  return <g data-felt="" strokeLinejoin="round" strokeLinecap="round">
    {strands.map(([fill,stroke,w,points],i)=><path key={i} stroke={stroke} fill={fill} strokeWidth={i<8||weight===100?w:w*weight/100}
      d={points.map(pt=>typeof pt==='string'?pt:p(turn(pt,i))).join(' ')}/>)}
  </g>
})
const inside=([x,y]:Pt):Pt=>[clamp(x,34,620),clamp(y,-50,679)]
function controls(line:Pt[],i:number){
  const a=line[i]!,b=line[i+1]!
  return [add(a,mul(sub(b,line[i-1]||a),.16)),sub(b,mul(sub(line[i+2]||b,a),.16))] as const
}
export function Ink({f,garment=false,threaded=false}:{f:Figure;garment?:boolean;threaded?:boolean}) {
  // Derive creases again after moving an elbow or changing the cut.
  if(f.autoFolds){
    const creases=folds(f).map(({line,bone})=>({...trace(f,line,bone),brush:'seam' as const}))
    f={...f,ink:[...f.ink,...creases]}
  }
  const bases=roots(f), anchors=bones(f)
  const limb=(i:number)=>f.limbs[i]&&<Limb sample={garment} f={f} from={bases[i]!} segment={f.limbs[i]!} i={i}/>
  return <g fill="none" stroke={black} strokeWidth={2.25*f.weight/100} strokeLinejoin="miter" strokeMiterlimit={3} strokeLinecap="butt">
    {limb(2)}{limb(3)}
    <Costume f={f}/>
    <Neckwear f={f}/>
    {limb(0)}{limb(1)}
    {!garment&&<>
    {f.ink.map(({bone,points,brush},i)=>{
      if(brush)return null
      const [a,b]=anchors[bone]!, v=sub(b,a)
      return <Brush key={i} line={points.map(([t,y])=>add(lerp(a,b,t),mul(perp(unit(v)),y)))} size={4.7*f.weight/100}/>
    })}
    {threaded&&<Yarn anchor={f.anchor?.kind} line={cordPoints(f)} width={3.15}/>}
    <g transform={`translate(${p(f.neck)}) rotate(${f.angle}) scale(${.0065*f.head*f.headWidth/100} ${.0065*f.head})`}>
      <Head lines={f.yarn} mood={f.mood} gaze={f.gaze} pitch={f.angle} weave={f.weave} weight={f.strandWeight}/>
      <Hat f={f}/>
    </g>
    <Grip f={f}/>
    {threaded&&f.pin&&<g transform={`translate(${p(f.pin[1])})`}><circle r="5.5" stroke="#000" fill="#fff"/><circle r="2.7" fill="#b70b0e" stroke="none"/></g>}
    </>}
  </g>
}
function Yarn({line,width,anchor}:{line:Pt[];width:number;anchor?:"hand"|"prop"}){
  if(line.length<2)return null
  const end=line[line.length-1]!,v=sub(end,line[line.length-2]!)
  const d='M'+p(line[0]!)+line.slice(1).map((q,i)=>{
    const [a,b]=controls(line,i)
    return 'C'+p(inside(a))+' '+p(inside(b))+' '+p(q)
  }).join('')
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round" data-wool="">
    <path data-edit="" data-cord="" d={d} stroke="transparent" strokeWidth="21" pointerEvents="stroke"/>
    <path d={d} stroke="#830609" strokeWidth={width}/>
    <path d={d} stroke="#b70b0e" strokeWidth={width*.77} transform={`translate(0 ${-width*.11})`}/>
    <path d={d} stroke="#d02e30" strokeWidth={width*.14} transform={`translate(0 ${-width*.24})`}/>
    <path stroke="#a30809" strokeWidth={width*.22} d={line.map((pt,i)=>{
      const n=perp(unit(sub(line[i+1]||pt,line[i-1]||pt)))
      return `M${p(add(pt,mul(n,width*.55)))}l${p(mul(add(n,mul(perp(n),.67)),-width))}`
    }).join('')}/>
    <g transform={`translate(${p(end)}) rotate(${Math.atan2(v[1],v[0])*180/Math.PI})`}>
      {anchor==="prop"&&<path d="M-4 -2Q1 6 3 0T-3 1" stroke="#b70b0e" strokeWidth="2.2"/>}
      {!anchor&&<path d="M-4-1Q1-2 6-3M-3 0Q4 0 8 2M-2 1Q2 1 3 3" stroke="#b70b0e" strokeWidth="1"/>}
      <circle data-edit="" data-tip="" r="15" fill="transparent" stroke="none"/>
    </g>
  </g>
}
