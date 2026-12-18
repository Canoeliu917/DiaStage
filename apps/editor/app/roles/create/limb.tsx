import { add, angle, cordPoints, dot, foot, grasp, len, lerp, limbWidth, mul, perp, point as p, roots, sub, unit,
  type Figure, type Pt, type Segment } from './figure'
import { Cloth, darkSide, inkLevel, pen } from './shade'

const black='#000', paper='#fff'

// Keep the wrist on the forearm axis. The fingers flex around the thread
// contact, not around the origin of the hand drawing.
function handFrame(f:Figure,i:number) {
  const [elbow,wrist]=f.limbs[i]!,dir=unit(sub(wrist,elbow)),at=grasp(f,i)
  const sign=i?1:-1,held=f.anchor?.kind==='hand'&&f.anchor.index===i
  const lead=held?cordPoints(f).at(-2):null
  const pull=lead?sign*dot(perp(dir),unit(sub(lead,at))):0
  const transform=`translate(${p(at)}) rotate(${angle(dir)}) scale(1 ${sign}) translate(-10 0)`
  return {transform,held,pull,dir}
}
function Hand({f,i,width}:{f:Figure;i:number;width:number}) {
  const {transform,held,pull,dir}=handFrame(f,i)
  const weight=f.weight/100
  // Relax the last two fingers and let the thumb open with the lifted arm.
  const reach=(1-dir[1])*.5, bend=(i?1:-1)*dir[0]*4+6-10*reach
  const tip=25+4*reach, thumb=7+4*reach
  const edge=held
    ?`Q5 -3.8 9 -5.6L15 -5 20 ${-2+2*pull} 18 ${1.5+pull} 15 3.7 13 3.5 12 4.8 7 4.8`
    :`Q6 -4.6 12 -5.5L18 ${-5+.35*bend} ${tip-3} ${bend-4-reach}
       Q${tip-2} ${bend-3} ${tip-4} ${bend-2.8}L18 ${-3+.4*bend} ${tip} ${bend-1}
       Q${tip+1} ${bend+.8} ${tip-2} ${bend+.6}L17 ${.5*bend} ${tip-3} ${bend+2.6}
       Q${tip-3} ${bend+4} ${tip-6} ${bend+3}L12 ${3+.28*bend}
       L${16-reach} ${thumb-1} Q16 ${thumb+1.5} 13 ${thumb}L6 4.8`
  return <g transform={transform} strokeWidth={1.29*weight}>
    <path fill={paper} d={`M-2 ${-width}L0 ${-width}${edge}Q5 3.6 0 ${width}L-2 ${width}`}/>
    <path stroke="none" fill={black} d={held?'M2-4L10-6 15-5 10-4ZM7 5L15 2 12 5Z'
      :`M2-4L12-5.7 17 ${-5+.3*bend} 8-3.6Z M6 4.8L14 ${thumb} 10 4Z`}/>
    <path strokeWidth={weight} d={held?`M15 -2L17 ${pull} 14 3`:'M8 1L12 3'}/>
  </g>
}
export function Grip({f}:{f:Figure}){
  if(f.anchor?.kind!=='hand'||!f.limbs[f.anchor.index])return null
  const {transform,pull}=handFrame(f,f.anchor.index)
  return <g transform={transform} strokeWidth={1.14*f.weight/100} pointerEvents="none">
    <path fill={paper} d={`M3 2Q7 -1 10 -1.8L${13-pull} ${-1.7+pull}Q15 0 12 1L8 4.5 6 4.5`}/>
    <path stroke="none" fill={black} d="M6 5L13 0 11 3Z"/>
  </g>
}

function Shoe({f,i}:{f:Figure;i:number}){
  const [knee,ankle]=f.limbs[i]!
  const {sign,lift}=foot(f,i)
  const ballet=!f.cut&&f.dress===9
  const b=unit(sub(knee,ankle)), n=perp(b)
  const edge=(x:number,y:number)=>p(add(add(ankle,mul(b,y)),mul(n,(ballet?4.4:5.4)*x)))
  const h=len(sub(ankle,knee))
  return <g strokeWidth={1.51*f.weight/100}>
    <path fill={paper} d={`M${edge(-1.35,h*.33)}L${edge(-.8,-3)} ${edge(.92,-3)} ${edge(1.2,h*.33)}`}/>
    <path fill={black} stroke="none" d={`M${edge(-sign*1.25,h*.29)}L${edge(-sign*.15,-2)} ${edge(-sign,-3)}Z`}/>
    {ballet&&<path d={`M${edge(-1,4)}L${edge(1,18)} ${edge(-1,10)} ${edge(1,6)}`}/>}
    <g transform={`translate(${p(ankle)}) scale(${sign} 1) rotate(${lift})`} fill={black} stroke="none">
      <path d={ballet
        ?'M-6-3Q0 7 6 0Q16 11 46 16Q23 16 5 13L-9 15Z'
        :'M-7-6L-1 2 5-4Q9 7 23 11L46 16Q24 16 6 14L-8 16Z'}/>
      <path d={ballet?'M4 7L25 13 8 11Z':'M8 4Q14 10 31 13L13 12Z'} fill={paper}/>
      <path d={pen([-9,15],[10,14],[46,16],1.48*f.weight/100)}/>
    </g>
  </g>
}

// Cut widths at the root, elbow/knee and cuff for each sleeve and trouser.
export const sleeves=[
  [24,26,12],[14,13,9],[10,9,6],[15,10,6],[14,12,7],[20,26,33],[19,17,11],[18,15,12],
  [18,19,16],[10,8,5],[18,17,7],[25,30,10],[17,10,6],[23,23,11],[16,14,11],[13,12,8],
] as const
export const trousers=[
  [31,30,15],[22,17,12],[15,11,7],[21,17,13],[19,15,8],[18,17,10],[29,27,18],[21,17,11],
  [19,14,9],[14,10,6],[25,23,24],[32,34,13],[21,18,13],[28,24,13],[23,19,14],[18,14,8],
] as const

// One cut for the outline, its shadow on the costume and the drawing guide.
export function limbCut(f:Figure,i:number,from:Pt,segment:Segment){
  const [mid,end]=segment,arm=i<2,side=i%2?1:-1,d=f.cut?2:f.dress
  const a=unit(sub(mid,from)),b=unit(sub(end,mid)), n=perp(a),k=perp(b)
  const joint=unit(add(n,k))
  const height=len(sub(mid,from)), length=len(sub(end,mid))
  const cut:readonly [number,number,number]=f.cut?(arm?[8,5.3,4]:[12,7,5]):(arm?sleeves:trousers)[d]!
  const scale=Math.min(limbWidth(f,i)/100,height/(cut[0]*2.15),length/(cut[1]*2.1))
  const r=cut[0]*scale,v=cut[1]*scale,z=cut[2]*scale
  const balloon=d===11, short=arm&&(d===3||d===12), rib=d===0||d===13
  const cuff=rib||balloon||arm&&(d===10||d===14||d===1)
  const stop=f.cut?(arm?1:.97):arm?d===10?.71:.96:d===3?.75:d===9?.91:.87
  const upper=(t:number,m:number)=>add(lerp(from,mid,t),mul(n,m*r))
  const lowerAt=(t:number,m:number)=>add(lerp(mid,end,t),mul(k,m*v))
  const up=(t:number,m:number)=>p(upper(t,m))
  const down=(t:number,m:number)=>p(lowerAt(t,m))
  const tip=(m:number)=>down(stop,m*z/v)
  const jointAt=(m:number)=>add(mid,mul(joint,m*v))
  const bend=(m:number)=>p(jointAt(m))
  const base=roots(f)
  const across=unit(sub(base[3]!,base[2]!))
  const crotch=add(f.hip,mul(perp(across),Math.min(27,f.waist*.25)))
  const baseAt=(m:number)=>arm?upper(0,m):m===side?crotch:add(from,mul(across,side*Math.min(r,f.waist*.21)))
  const root=(m:number)=>p(baseAt(m))
  const rise=r/Math.max(height,1)
  // Both halves of a short trouser share a rise. Independent rounded caps
  // would leave an X and a gap below a hand-drawn cropped shirt.
  const waist=lerp(f.neck,f.hip,.53)
  const waistAt=(m:number)=>p(m===side?waist:add(waist,mul(perp(unit(sub(f.neck,f.hip))),side*f.waist*.29)))
  const cap=arm&&(f.cut||d!==2&&d!==9&&d!==11)
    ?`L${up(-.56*rise,-.91)} ${up(-.72*rise,.56)} ${root(1)}`
    :!arm&&f.cut&&f.limbs[2]&&f.limbs[3]?`L${waistAt(-1)} ${waistAt(1)} ${root(1)}`
    :`Q${arm?p(sub(from,mul(a,r*1.42))):p(sub(from,mul(perp(across),Math.min(21,r*.8))))} ${root(1)}`
  const turn=n[0]*b[0]+n[1]*b[1]
  const inside=Math.abs(turn)<.04?side:Math.sign(turn)
  const depth=len(sub(a,b))*.5
  const cloth=d!==2&&d!==9&&(arm?!short:d!==15)
  const lower=cuff?stop-.11:stop
  const cuffRatio=cuff?z*.68/v+.38:z/v
  const edge=(m:number)=>down(lower,m*cuffRatio)
  // Tension on the outer arc, compression inside. Bare forearms and calves
  // swell near the joint and narrow towards the wrist or ankle.
  const rail=(m:number)=>{
    const fold=m===inside?depth:0
    const fullness=balloon?1.63:cloth?1.16:1.34
    const shoulder=upper(.22,m*fullness)
    const elbow=upper(.72,m*(cloth?1.01-.36*fold:.69-.18*fold)*v/r)
    const fore=lowerAt(.24,m*(fullness+.1-.5*fold))
    const taper=lowerAt(lower*.71,m*cuffRatio*(cloth?1.18:.98))
    return {shoulder,elbow,fore,taper}
  }
  const left=rail(1),right=rail(-1)
  const outline=`M${root(1)}C${p(left.shoulder)} ${p(left.elbow)} ${bend(1)}
      C${p(left.fore)} ${p(left.taper)} ${edge(1)}L${edge(-1)}
      C${p(right.taper)} ${p(right.fore)} ${bend(-1)}
      C${p(right.elbow)} ${p(right.shoulder)} ${root(-1)}${cap}Z`
  // Keep the whole brush stroke in one frame, even when the slant of the
  // opening carries one end past the elbow. Only the long seams bend.
  const line=f.cut?.[`cuff${i as 0|1|2|3}`]
  let sleeve=short?`M${root(1)}L${up(.55,1.32)} ${up(.57,-1.21)} ${root(-1)}${cap}Z`:''
  let press='',long=false
  if(line&&line.length>1){
    const middle=Math.floor(line.length/2)
    long=line[middle]![0]>1
    const rim=line.map(([s,d])=>long?lowerAt(s-1,d/v):upper(s,d/r))
    const plus=rim[rim.length-1]!,minus=rim[0]!
    const spread=Math.min(len(sub(plus,minus))*.5,42)
    const jointWidth=v+2+spread*.42
    const sideSeam=(sign:number,tip:Pt)=>{
      const corner=jointAt(sign*jointWidth/v)
      const last=long?corner:baseAt(sign)
      const sweep=add(lerp(last,tip,.6),mul(long?k:n,sign*spread*.13))
      const shoulder=upper(.4,sign*(1.22+spread*.1/r))
      return long?[baseAt(sign),shoulder,corner,sweep,tip]:[baseAt(sign),sweep,tip]
    }
    const left=sideSeam(1,plus),right=sideSeam(-1,minus)
    sleeve=`M${p(left[0]!)}Q${left.slice(1).map(p).join(' ')}L${rim.slice(0,-1).reverse().map(p).join(' ')}
      Q${right.slice(0,-1).reverse().map(p).join(' ')}${cap}Z`
    const dark=darkSide(long?k:n)>0?left:right
    const tip=dark[dark.length-1]!,base=dark[dark.length-3]!
    const fold=lerp(tip,base,.34),pressure=f.weight/100
    press=pen(tip,dark[dark.length-2]!,base,3.2*pressure,true)
      +pen(tip,lerp(fold,rim[middle]!,.44),lerp(base,tip,.33),2*pressure)
    if(long){
      const back=darkSide(n)>0?left:right
      press+=pen(back[2]!,back[1]!,back[0]!,pressure*(2.2+2*depth))
    }
  }
  const wrist=cuff?`M${edge(1.08)}L${edge(-1.07)} ${tip(-1)} ${tip(1)}Z`:''
  return {outline,sleeve,wrist,press,long,r,v,z,lower,stop,n,k,inside,depth,up,down,bend,edge,tip,rib,root,upper,lowerAt,jointAt,rail,cuffRatio,cloth}
}

export function Limb({from,segment,i,f,sample=false}:{from:Pt;segment:Segment;i:number;f:Figure;sample?:boolean}) {
  const {outline,sleeve,wrist,press,long,v,z,lower,n,k,inside,depth,up,down,bend,edge,tip,rib,root,
    upper,lowerAt,jointAt,rail,cuffRatio,cloth}=limbCut(f,i,from,segment)
  const arm=i<2,d=f.dress
  const ink=inkLevel(f)
  const shadow=Math.sign(darkSide(n))||1,under=Math.sign(darkSide(k))||1
  const topLight=Math.abs(darkSide(n)),lowLight=Math.abs(darkSide(k))
  const width=ink*topLight, taper=ink*lowLight
  const tuck=ink*depth*(.64+.25*inside*darkSide(n))
  const bone=2+i*2
  const pressure=f.weight/100, outer=-inside
  const accent=pen(jointAt(outer),rail(outer).elbow,upper(.57,outer*(cloth?1.06:.92)),
    outer*pressure*(1.8+2.5*depth)*Math.min(1,depth*7),cloth&&depth>.25)
  const seam=arm&&cloth&&d!==11?pen(upper(.01,shadow*.93),upper(.11,shadow*.59),upper(.34,shadow*.47),pressure*3,true):''
  const finish=pen(lowerAt(lower,under*cuffRatio),rail(under).taper,lowerAt(lower*.52,under*(.49+.51*cuffRatio)),
    pressure*under*(cloth?2.8:1.7)*Math.min(1,lowLight*6))
  const crease=cloth?pen(jointAt(inside*.88),upper(.88,inside*.42),upper(.76-depth*.06,-inside*.19),
    pressure*(1.7+depth*2.5),depth>.38)
    +pen(lowerAt(lower-.03,.67*z/v),lowerAt(lower-.12,.39*z/v),lowerAt(lower-.24,.16),pressure*2.2)
    :pen(jointAt(inside*.9),lowerAt(.06,inside*.42),lowerAt(.18,-inside*.12),pressure*(.72+depth*1.2))
  const high=rail(shadow),low=rail(under)
  return <g>
    {!sample&&(arm?(!f.cut&&<Hand f={f} i={i} width={4}/>):<Shoe f={f} i={i}/>)}
    {arm&&!f.cut&&<path fill={paper} d={`M${down(1,4/v)}L${down(.51,.68)} ${down(.51,-.68)} ${down(1,-4/v)}`}/>}
    <Cloth f={f} d={outline} bones={cloth?[bone,bone+1]:[]} strokes={f.cut?'':crease}>
      <path opacity={Math.min(1,topLight*6)} d={`M${root(shadow)} C${p(high.shoulder)} ${p(high.elbow)} ${bend(shadow)}
        Q${up(.55,shadow*(.98-.48*width))} ${up(.14,shadow*(1-.94*width))}Z`}/>
      <path opacity={Math.min(1,lowLight*6)} d={`M${bend(under)} C${p(low.fore)} ${p(low.taper)} ${edge(under)}
        L${down(lower*.8,under*cuffRatio)} Q${down(.36,under*(1-1.22*taper))} ${bend(under)}Z`}/>
      {arm&&f.cut&&<path d={`M${bend(under)} Q${down(.14,under*(.75-1.06*taper))} ${down(.47,under*.92)}
        L${down(.21,under*1.4)}Z`}/>}
      {cloth&&depth>.11&&<path d={`M${bend(inside)} Q${up(.89,inside*(.49-tuck))} ${up(.81-depth*.09,-.29*inside)}
        Q${up(.89,.49*inside)} ${bend(inside)} M${bend(inside)} L${down(.1+tuck*.2,inside*.09)} ${down(.08,inside*(.61+tuck))}Z`}/>}
    </Cloth>
    <path fill={black} stroke="none" d={accent+finish+seam}/>
    {!sample&&arm&&f.cut&&<Hand f={f} i={i} width={z}/>}
    {wrist&&<g>
      <Cloth f={f} d={wrist} bones={[bone+1]}/>
      {rib?Array.from({length:9},(_,j)=><path key={j} strokeWidth={j%3===1?2.9:1}
        d={`M${edge(j*.24-.96)}L${tip(j*.23-.92)}`}/>):<path d={`M${edge(-.96)}L${tip(-.96)} ${tip(.7)}`}/>}
      <path fill={black} stroke="none" d={pen(lowerAt(lower,-.91*z/v),lowerAt(lower-.08,-.64*z/v),lowerAt(lower-.16,-.79*z/v),pressure*2.3,true)}/>
    </g>}
    {sleeve&&(f.cut?<Cloth f={f} d={sleeve} bones={long?[bone,bone+1]:[bone]} strokes={press}/>:<g>
      <Cloth f={f} d={sleeve} bones={[bone]}/>
      <path fill={black} d={`M${up(.53,-1.19)}L${up(.56,.81)} ${up(.48,-1.17)}Z`}/>
      {d===3&&<path fill={paper} d={`M${up(.51,-1.16)}L${up(.49,1.29)} ${up(.59,1.32)} ${up(.61,-1.21)}Z`}/>}
    </g>)}
  </g>
}
