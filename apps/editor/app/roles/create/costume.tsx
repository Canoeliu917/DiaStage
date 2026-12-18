import { angle, clamp, headCenter, len, lerp, point as p, roots, sub, unit, type Figure, type Pt } from './figure'
import { limbCut } from './limb'
import { Cloth, darkSide, inkLevel, pen } from './shade'

const black='#000'
const paper='#fff'
type Cut = {f:Figure;h:number;r:number;w:number;sweep:number}

// A high hand pulls the cuff first. Lifting the elbow takes up the rest of
// the slack at the armhole. Measure both in the actor's own body frame.
function tension(f:Figure){
  const [x,y]=unit(sub(f.hip,f.neck))
  const pull=roots(f).slice(0,2).map((base,i)=>{
    const arm=f.limbs[i]
    if(!arm)return 0
    const [u,v]=unit(sub(arm[0],base)),[a,b]=unit(sub(arm[1],base))
    return clamp((1-x*u-y*v)*.31+(1-x*a-y*b)*.19,0,1)
  })
  const turn=clamp(x+f.pelvis/28+(pull[1]!-pull[0]!)*.45,-1,1)
  return {pull,turn}
}

// The same sleeve silhouette is projected onto every layer it crosses.
// Return to page coordinates first so a rotated body never rotates the light.
function Fabric({f,d,undo,accent}:{f:Figure;d:string;undo?:string;accent?:string}){
  const spine=sub(f.hip,f.neck),[x,y]=unit(spine)
  const bases=roots(f),ink=inkLevel(f),w=f.waist*.45,h=len(spine)
  const shift=ink*13,{pull,turn}=tension(f)
  const [cx,cy]=headCenter(f)
  const chin=clamp((cx-f.neck[0])*y-(cy-f.neck[1])*x,-13,13)
  const weight=f.weight/100,side=turn>0?1:-1
  const seams=accent??(pull.map((lift,i)=>{
    if(!f.limbs[i])return ''
    const edge=f.shoulder*(i?.46:-.46)
    return pen([edge,22],[edge*(.8-lift*.17),h*.29],[edge*(.64-lift*.28),h*(.32+.23*lift)],weight*(2.5+lift*2),i===0)
  }).join('')+pen([w*side,h*.91],[w*.63*side,h*.88],[w*.29*side,h*(.88+.06*turn)],weight*2.6*Math.min(1,5*Math.abs(turn)),true))
  return <Cloth f={f} d={d} bones={[0]} undo={undo} strokes={seams}>
    <g transform={`rotate(${90-angle(spine)}) translate(${-f.neck[0]+shift*.6} ${-f.neck[1]+shift*.8})`}>
      <ellipse cx={cx} cy={cy} rx={f.head*.17*f.headWidth/100} ry={f.head*.33} transform={`rotate(${f.angle} ${cx} ${cy})`}/>
      {bases.slice(0,2).map((a,i)=>{
        const pair=f.limbs[i]
        if(!pair)return null
        const {outline,sleeve,wrist}=limbCut(f,i,a,pair)
        return <g key={i}><path d={outline}/>{sleeve&&<path d={sleeve}/>}{wrist&&<path d={wrist}/>}</g>
      })}
    </g>
    {!accent&&<>
    <path d={`M-10 2 L${10+chin*.24} 3 L${chin*.55+shift*.7} ${6+shift*1.95}Z`}/>
    {pull.map((lift,i)=>{
      if(!f.limbs[i])return null
      const side=i?1:-1,r=f.shoulder*.46
      const deep=(.66+side*darkSide([y,-x])*.32)*ink*(.83+lift*.5)
      return <path key={side} d={`M${r*side} 21 Q${r*side*(.85-deep*.59)} ${h*.32} ${w*side*(.84-lift*.4)} ${h*(.39+.26*lift)}
        Q${r*side*.85} ${h*.32} ${r*side} 21Z`}/>
    })}
    <path transform={`scale(${side} 1)`}
      d={`M${w} ${h*.8} Q${w*.56} ${h*.86-20*ink*Math.abs(turn)} 4 ${h*.92}
        Q${w*.56} ${h*.86} ${w} ${h*.8}Z
        M${w*.92} ${h*.84} Q${w*.76} ${h+7} ${w*(.9+Math.abs(turn)*.8)} ${h+70}
        Q${w*(.76-ink*.49*Math.abs(turn))} ${h+7} ${w*.92} ${h*.84}Z`}/>
    </>}
  </Cloth>
}

// Ease the long strokes, leaving the pencil's changes of direction sharp.
function contour(line:Pt[],start='L'){
  return line.map((pt,i)=>{
    const a=line[i-1],b=line[i+1]
    if(!a)return start?start+p(pt):''
    if(!b||len(sub(unit(sub(pt,a)),unit(sub(b,pt))))>.86)return 'L'+p(pt)
    return 'L'+p(lerp(pt,a,.48))+'Q'+p(pt)+' '+p(lerp(pt,b,.48))
  }).join('')
}

function Sketch({f,h,r,w}:Omit<Cut,'sweep'>){
  const cut=f.cut!,{pull,turn}=tension(f)
  const project=([x,y]:Pt):Pt=>[x*r,y*h]
  const collar=cut.collar?.map(project),hem=cut.hem?.map(project)
  function side(i:0|1){
    const sign=i?1:-1,lift=pull[i]!,swing=turn*23
    const own=i?cut.right:cut.left,other=i?cut.left:cut.right
    const edge=own?.map(project)??other?.map(([x,y]):Pt=>[-x*r+swing*y*.55,y*h])
    const shoulder:Pt=edge?.[0]&&edge[0][1]<h*.16?edge[0]:[sign*(r+3),h*(.115-.042*lift)]
    const tip=edge?.at(-1)
    const end:Pt=hem?.at(i?-1:0)??(tip&&tip[1]>h*.78?tip:
      [sign*(w+35*f.hem/100)+swing,h+49-18*lift+sign*(turn*13-5)])
    const middle:Pt[]=edge?edge.filter(([,y])=>y>shoulder[1]+2&&y<end[1]-3):
      [[sign*w*.79,Math.min(h*.49,end[1]*.48)],[sign*w*.89,Math.min(h*.85,end[1]*.78)]]
    return [shoulder,...middle,end]
  }
  const left=side(0),right=side(1),a=left.at(-1)!,b=right.at(-1)!
  const top=f.lapel!==undefined?'M-15 4L13 1':collar?.length?contour(collar,'M'):'M-15 4L-4 23 13 1'
  const bottom=hem?.length?contour(hem.reverse(),''):
    `Q${p([(a[0]+b[0])*.42,(a[1]+b[1])*.5-28])} ${p(a)}`
  const d=top+contour(right)+bottom+contour(left.reverse(),'')+'Z'
  const accent=`M${-r-5} ${h*.09}Q${-r*.39} ${h*.28} ${w*(-.39+turn*.16)} ${h*(.64+pull[0]!*.23)}
    Q${-r*.77} ${h*.31} ${-r-14} ${h*.23}Z`+
    (collar?.length||f.lapel!==undefined?'':'M-15 4L-4 23 13 1 -6 33Z')
  const depth=Math.max(24,...(collar??[]).map(pt=>pt[1]))
  return <>
    <path fill={black} stroke="none" d={`M-4 -5L5 -3 2 ${depth+3} -5 ${depth+1}Z`}/>
    <Fabric f={f} d={d} accent={accent}/>
  </>
}

export function drape(f:Figure){
  const {pull,turn}=tension(f)
  const [dx,dy]=unit(sub(f.hip,f.neck)),tilt=Math.abs(dx),w=f.waist/2
  const margin=Math.min(f.hip[0]-17,505-f.hip[0])
  let sweep=f.hem/100
  if(f.dress===2)sweep=clamp((margin-tilt*116)/185,.65,sweep)
  if(f.dress===4)sweep=clamp((margin-w)/(129+tilt*64),.65,sweep)
  if(f.dress===5||f.dress===15){
    const length=f.dress===5?148:141
    sweep=clamp((555-f.hip[1]-tilt*(w+9))/(length+tilt*65),.65,sweep)
  }
  const step=f.limbs[2]&&f.limbs[3]?Math.abs(f.limbs[2][1][1]-f.limbs[3][1][1]):0
  const lift=1-clamp((step-32)/385,0,.46)-(f.dress===2?.08*Math.abs(turn):0)
  const knees=f.limbs.slice(2).reduce((total,leg)=>{
    if(!leg)return total
    const [x,y]=sub(leg[0],f.hip)
    return total+x*dy-y*dx
  },0)
  const fall=f.dress===8||f.dress===15?clamp(knees*.16-72*dx+turn*19,-64,64)*sweep:0
  return {sweep,lift,fall,pull,turn}
}

export function Costume({f}:{f:Figure}){
  const d=sub(f.hip,f.neck), h=Math.round(len(d)*100)/100, r=f.shoulder/2, w=f.waist/2
  if(f.cut)return <g transform={`translate(${p(f.neck)}) rotate(${angle(d)-90})`}><Sketch f={f} h={h} r={r} w={w}/></g>
  const {sweep,lift,fall}=drape(f)
  const base=h*.79
  const coat=f.dress===1, skirt=f.dress===2
  if(![1,2,3].includes(f.dress))return <g transform={`translate(${p(f.neck)}) rotate(${angle(d)-90})`}>
    {f.dress<8?<Pattern f={f} h={h} r={r} w={w} sweep={sweep}/>:<Tailored f={f} h={h} r={r} w={w} sweep={sweep} fall={fall}/>}
  </g>
  const hem=coat?h+36*sweep:skirt?h-8:h+17
  const left=coat?w+53*sweep:w+6, right=coat?w+34*sweep:w+9
  return <g transform={`translate(${p(f.neck)}) rotate(${angle(d)-90})`}>
    {skirt && <g transform={`translate(0 ${base}) scale(1 ${lift}) translate(0 ${-base})`}>
      <Fabric f={f} undo={`translate(0 ${base}) scale(1 ${1/lift}) translate(0 ${-base})`} d={`M${-w*.76} ${base} Q${-w*1.4} ${h+32} ${-183*sweep} ${h+102}
        Q${-155*sweep} ${h+84} -25 ${h+132} T${172*sweep} ${h+114}
        Q${70*sweep} ${h+93} ${w*.75} ${base}Z`}/>
      <path fill={black} stroke="none" d={`M${-185*sweep} ${h+104}Q${-150*sweep} ${h+78} -25 ${h+130}
        T${172*sweep} ${h+114} Q${108*sweep} ${h+190} -25 ${h+136} T${-185*sweep} ${h+104}
        M${w*.71} ${base}Q${67*sweep} ${h+91} ${172*sweep} ${h+114} Q${55*sweep} ${h+104} ${w*.71} ${base}`}/>
      <path strokeWidth="1" d={`M-12 ${base+8}Q-20 ${h+63} ${-89*sweep} ${h+95} M18 ${base}Q18 ${h+39} ${60*sweep} ${h+107}`}/>
      <path fill={black} stroke="none" d={pen([-12,base+8],[-15,h+26],[-35*sweep,h+55],f.weight*.035,true)
        +pen([60*sweep,h+107],[45*sweep,h+82],[37*sweep,h+52],f.weight*.043)}/>
    </g>}
    <Fabric f={f} d={`M-13 0L-15 10Q${-r} 9 ${-r-3} 23 Q${-r+4} 49 ${-w*.75} ${base}
      L${-left} ${hem+18} L-9 ${hem-9} L${right} ${hem+3} Q${w*.67} ${h-27} ${w*.79} ${base}
      Q${r-9} 71 ${r+1} 28 Q${r+2} 12 16 10 L12 1Z`}/>
    <path fill={black} stroke="none" d={`M-15 10 Q${-r-8} 7 ${-r-3} 24 L${-r+11} 18Z
      M${-left} ${hem+18} L-9 ${hem-10} ${right} ${hem+4} -9 ${hem-3}Z`}/>
    {coat?<g>
      <path d={`M-14 7L-28 32 -12 37 -21 44 9 ${base+3} -9 ${hem-8} M15 9L28 30 16 33 23 40 6 ${base-4}`}/>
      <path fill={black} d={`M-15 9L6 ${h*.57} 13 12 1 27Z`}/>
      <path fill={black} d="M-2 17L-15 12 -13 25 -1 20 12 27 14 14Z"/>
      <path d="M-10 17L-5 19M4 19L10 22" stroke={paper} strokeWidth="1"/>
      <path strokeWidth=".9" d={`M-22 45L7 ${base} M${-left+11} ${hem+9}L-6 ${base+11} M9 40L15 10`}/>
    </g>:skirt?<path d={`M-14 10Q-6 44 5 27Q14 18 17 11 M${-w*.78} ${base-5}Q0 ${base-12} ${w*.79} ${base-3}`}/>:
      <path d={`M-15 10L-9 30 0 19 13 31 17 9 M0 20L-1 ${hem-12}M${-w*.74} ${base}L${w*.82} ${base+4}`}/>}
  </g>
}

function Pattern({f,h,r,w,sweep}:Cut){
  const hem=h+(f.dress===0?0:f.dress===4?57:f.dress===5?148:f.dress===7?105:8)*sweep
  const x=f.dress===0?(w+18)*sweep:f.dress===4?w+129*sweep:f.dress===6?w+8:w+57*sweep
  const jacket=f.dress===0
  const flare=f.dress===4||f.dress===5
  const side=jacket?r+32*sweep:w*.8
  const bottom=jacket?w+13:x
  return <g>
    <Fabric f={f} d={`M-13 0L-17 8Q${-r} 11 ${-r-7} 25
      Q${-side} ${h*.61} ${-bottom} ${hem} Q-13 ${hem+20} ${bottom} ${hem-7}
      Q${side} ${h*.59} ${r+4} 26Q${r} 12 16 10L12 0Z`}/>
    <path fill={black} stroke="none" d={`M${-bottom} ${hem} Q-13 ${hem+20} ${bottom} ${hem-7}
      Q14 ${hem+11} ${-bottom} ${hem} M${r+4} 26 L${r*.72} 19 16 10 Q${r} 12 ${r+4} 26`}/>
    {jacket&&<g>
      <path fill={paper} d="M-14 1Q-40 7-39 24L-31 43 -18 34 -10 39 0 20 12 40 24 31 35 39 Q47 7 13 1 L0 18Z"/>
      <path d={`M1 20L-2 ${h+9}M6 26Q6 89 0 ${h+7}`} />
      <path fill={black} d="M-14 1L13 1 1 21ZM-31 42L-20 29 -9 36 -18 34Z"/>
      <path fill={paper} d={`M${-bottom-2} ${h-10}Q-9 ${h+7} ${bottom+1} ${h-17}L${bottom-2} ${h-4}Q-6 ${h+19} ${-bottom} ${h+2}Z`}/>
      {Array.from({length:26},(_,i)=>{
        const t=i/25,y=h-9+30*t*(1-t)-7*t
        return <path key={i} strokeWidth={i%4?1.2:3.4} d={`M${(t*2-1)*bottom} ${y}l-2 11`}/>
      })}
      {[-1,1].map(sign=><g key={sign} transform={`scale(${sign} 1) translate(${w*.72} ${h*.59}) rotate(17)`}>
        <path d="M-17-8L16-10 19 33 -14 37ZM-16 5L17 3"/>
        <path fill={black} stroke="none" d="M15-8L20 35 -14 37 15 31ZM-15 4L7 5 -6 8Z"/>
        <circle r="1.9" cy="-2" fill={black}/>
        <path fill={black} stroke="none" d={pen([-17,-8],[-11,-9],[12,-10],f.weight*.034,true)
          +pen([-14,37],[-17,24],[-16,13],f.weight*.03)}/>
      </g>)}
    </g>}
    {f.dress===4&&<g>
      <path fill={paper} d="M-23-1L-18 25 14 26 29-5 5 5Z"/>
      <Fabric f={f} d={`M-19 23Q-73 38 ${-x} ${hem} Q-30 ${hem-38} 9 26Z`}/>
      <path fill={black} d={`M10 27 Q-30 ${hem-39} ${-x} ${hem} Q-43 ${hem} 19 25 M16 25L${x} ${hem-9} 28 70Z`}/>
      <circle r="7" cx="8" cy="26" fill={paper}/>
    </g>}
    {(f.dress===5||f.dress===7)&&<g>
      <path d={`M-19 8L${w*.75} ${h*.7}M-27 9L${w*.56} ${h*.7}M19 10L-3 50
         M${-w*.55} ${h*.64}Q-2 ${hem*.67} ${-x*.48} ${hem+3}`}/>
      <path fill={paper} d={`M${-w-7} ${h*.64}L${w+6} ${h*.66}l2 16L${-w-6} ${h*.76}Z`}/>
      <path fill={black} d={`M-18 9L${w*.66} ${h*.64} -8 61Z M${-w*.52} ${h*.76}L${-x*.45} ${hem+5} ${-w*.24} ${h*.93}Z`}/>
      {!flare&&<g>
        <path fill={paper} d="M-17 9L-39 34 -22 36 -31 44 18 87 23 41 16 35 35 22 19 10 5 41Z"/>
        <path d={`M${w*.84} ${h+2}l-22 29m3 -24l-20 27 M-7 ${h*.68}l17 1 0 12 -16 -2Z`}/>
      </g>}
    </g>}
    {f.dress===6&&<g>
      <path d={`M-21 9Q0 45 21 10 M-34 12L-23 75 24 75 36 14 M-42 15L-34 77 -50 109 M43 16L34 77 49 111 M-19 93L17 93 14 114 -1 120 -17 115Z`}/>
      <path fill={black} d="M-42 15L-34 77 -29 74 -39 14 M31 77L43 16 40 14 25 73Z"/>
      <circle cx="-27" cy="71" r="3"/><circle cx="26" cy="71" r="3"/>
    </g>}
    <path fill={black} stroke="none" d={pen([-r-7,25],[-r-8,h*.29],[-side*.91,h*.41],f.weight*.023)
      +pen([bottom*.87,hem-9],[bottom*.7,hem-11],[bottom*.42,hem-7],f.weight*.028,true)}/>
  </g>
}

// Keep the shoulder seam on the torso, let long hems hang partly with gravity.
function Tailored({f,h,r,w,sweep,fall}:Cut&{fall:number}) {
  const id=f.dress
  const y=h*.74, a=w*.82, hip=w+9
  const neck=`M-12 0L-16 9 Q${-r} 12 ${-r-3} 24`
  const shoulder=`Q${r+6} 13 16 9L12 0Z`
  const hem=h+11+9*sweep
  const underarm=`M${-r-3} 24 L${-r+11} 19 -16 9 Q${-r-5} 12 ${-r-3} 24`
  if(id===8){
    const base=h+120*sweep, x=hip+28*sweep
    return <g>
      <Fabric f={f} d={`${neck} Q${-a} ${y} ${-hip} ${h} L${fall-x} ${base}
        Q${fall+9} ${base+15} ${fall+x} ${base-12} L${hip} ${h} Q${a} ${y} ${r+4} 26 ${shoulder}`}/>
      <path fill={black} stroke="none" d={`${underarm} M${fall-x} ${base} Q${fall+9} ${base+15} ${fall+x} ${base-12}
        L${hip-5} ${h+18} ${fall+x-12} ${base-24} Q${fall+19} ${base+11} ${fall-x} ${base}`}/>
      <path fill={paper} d="M-20-5Q-9-1-2-3L0 6 3-3 19-6 17 11Q0 19-17 10Z"/>
      <path d={`M0 13 Q-4 37 ${r*.66} ${h*.29} L${w*.83} ${y} ${fall+x*.57} ${base-5}`}/>
      {[[1,21],[r*.66,h*.3],[(r*.66+w*.83)/2,h*.52],[w*.83,y]].map(([u,v],i)=>
        <g key={i} transform={`translate(${u} ${v}) rotate(${i===1?-42:-9})`}>
          <path d="M0 0Q-17-3-8 2L9 0Q13-6 0 0" strokeWidth="1.3"/><circle r="2.4" fill={black}/>
        </g>)}
      <path strokeWidth=".87" d={`M${-hip+6} ${h+14}L${fall-x+18} ${base-10} M${hip*.53} ${h+3} L${fall+x*.46} ${base-45} M-18 8Q-4 15 7 11`}/>
    </g>
  }
  if(id===9){
    const edge=hip+102*sweep
    return <g>
      <Fabric f={f} d={`${neck} Q${-a} ${y} ${-hip} ${h+14} Q3 ${h+39} ${hip} ${h+9}
        Q${a} ${y} ${r+4} 24 ${shoulder}`}/>
      <path d={`M${-r*.66} 13L${-r*.78} ${h*.28} M${r*.61} 12L${r*.8} ${h*.28}
        M${-r} ${h*.32}Q${-r*.42} ${h*.19} 0 ${h*.35} Q${r*.51} ${h*.14} ${r} ${h*.32}`} strokeWidth="3.2"/>
      <path fill={black} stroke="none" d={`M${-r} ${h*.32} Q-12 ${y} ${-hip} ${h+14} Q${-a} ${y} ${-r} ${h*.32}
        M${r} ${h*.32}Q${a} ${y} ${hip} ${h} L${a-9} ${y-3}Z`}/>
      <path d={`M${-a*.63} ${h*.36}L-4 ${y}M${a*.63} ${h*.36}L1 ${y}`} strokeWidth=".9"/>
      <g transform={`translate(0 ${h-10}) rotate(${-5+f.pelvis*.61})`}>
        <path fill={black} d={`M${-edge} 32Q-7 2 ${edge} 39L${edge*.43} 48 35 39 -8 53 -41 47 ${-edge*.64} 51Z`}/>
        <Fabric f={f} undo={`rotate(${5-f.pelvis*.61}) translate(0 ${10-h})`} d={`M${-a} -12Q${-edge*.33} 8 ${-edge} 31L${-edge*.57} 28 ${-edge*.66} 39 -51 33 -18 45 32 37 54 43 ${edge*.64} 32 ${edge} 39Q${edge*.51} 14 ${a} -12Z`}/>
        {[-.87,-.56,-.46,-.15,.09,.35,.5,.92].map((t,i)=><path key={i} strokeWidth={i%3===0?2:1}
          d={`M${t*a} -6Q${t*edge*.46} 10 ${t*edge} ${i%2?33:27}`}/>)}
        <path fill={black} d={`M${-a-1} -17Q-7 -22 ${a} -15 L${a+3} -7Q-6 -13 ${-a-3} -8Z`}/>
        <path d={`M${-a} -11q-34-29 -23 -6l23 6q23-21 17-1l-17 1 -14 29m14-29l3 27`}/>
      </g>
    </g>
  }
  const casual=id===10||id===13
  const side=casual?r+28*sweep:id===11?hip+27:a
  const x=casual?hip+15:hip+7
  const body=`${neck} Q${-side} ${h*.49} ${-x} ${hem} Q-5 ${hem+11} ${x} ${hem-6}
    Q${side} ${h*.54} ${r+4} 24 ${shoulder}`
  const top=<g>
    <Fabric f={f} d={body}/>
    <path fill={black} stroke="none" d={`${underarm}
      M${-x} ${hem} Q-5 ${hem+11} ${x} ${hem-6} Q-2 ${hem} ${-x} ${hem}`}/>
    <path fill={black} stroke="none" d={pen([-r-5,25],[-r+2,17],[-r+13,15],f.weight*.034)
      +pen([x-6,hem-26],[x*.72,hem-14],[x*.38,hem-11],f.weight*.026,true)
      +pen([-x,hem],[-x+14,hem+2],[-x+29,hem+4],f.weight*.039)}/>
  </g>
  if(id===10)return <g>
    {top}
    <path fill={black} d={`M${-r-5} 19L-17 6 0 ${h*.34} 17 6 ${r+5} 18 4 ${h*.47} -6 ${h*.49}Z`}/>
    <path stroke={paper} strokeWidth="1.7" d={`M${-r+3} 22L-2 ${h*.44} ${r-3} 21M${-r+7} 20L0 ${h*.41} ${r-7} 19`}/>
    <path fill={paper} d={`M-7 ${h*.41}l15 2 -3 11 -12 1Z M-4 ${h*.41+12}l-19 ${h*.28} 16 -9 7 ${-h*.22} 11 ${h*.24} 12 6 -20 ${-h*.28}Z`}/>
    <path d={`M${-x} ${hem-11}Q-2 ${hem+2} ${x} ${hem-18} M${-x} ${hem-6}Q-2 ${hem+7} ${x} ${hem-13}`}/>
  </g>
  if(id===11){
    const radius=r+25
    return <g>
      {top}
      <path fill={black} stroke="none" d={`M${-r+2} 28 L${-x+12} ${hem-41} -10 ${h*.52}Z
        M${r} 27 L12 ${h*.61} ${x} ${hem-32} ${r*.54} ${h*.56}Z`}/>
      {Array.from({length:13},(_,i)=>{
        const t=(i-6)/6, center=t*radius, end=18+24*(1-t*t)
        return <path key={i} fill={paper} d={`M${t*25-3} 6L${center-radius*.11} ${end} q${radius*.09} ${18+i%2*8} ${radius*.19} -1L${t*25+4} 6Z`}/>
      })}
      <path strokeWidth="3.2" d="M-26 5Q2 16 27 6"/>
      {[.43,.63,.83].map((t,i)=><g key={i} transform={`translate(${i===1?1:-3} ${56+t*(h-45)-(h-45)*.27})`}>
        <path fill={black} d="M-9 0Q-11-9-1-9L1-12 4-8Q11-7 9 4Q1 14-8 6Z"/>
        <path stroke={paper} strokeWidth="1.1" d="M-6-1Q-5-6 0-5"/>
      </g>)}
    </g>
  }
  if(id===12){
    const edge=hip+29*sweep, base=h+79*sweep, pocket=hip*.7
    return <g>
      {top}
      <path d="M-21 10Q0 42 21 10M-22 14Q0 47 22 14"/>
      <path fill={black} d={`M-28 13L-23 ${h*.4} -15 ${h*.4} -23 10Z M29 12L24 ${h*.4} 17 ${h*.4} 22 10Z`}/>
      <Fabric f={f} d={`M-25 ${h*.37}L25 ${h*.37}Q26 ${y} ${hip} ${y} L${edge} ${base-4}
        Q17 ${base+11} ${-edge} ${base} L${-hip} ${y}Q-29 ${y} -25 ${h*.37}Z`}/>
      <path d={`M${-hip} ${y}L${hip} ${y}M${-hip} ${y+9}L${hip} ${y+7}M${-hip} ${y+3}q-39-24-26 0l26 1 -41 39 38-28 -15 32`}/>
      <path fill={black} stroke="none" d={`M${-hip} ${y+9}L${-edge} ${base} ${-hip+12} ${y+9}
        M${-pocket} ${h+15} l-1 37 ${pocket*2+5} -3L${pocket} ${h+12}Z`}/>
      <path fill={paper} d={`M${-pocket} ${h+11}l${pocket*2} -3 -3 36 ${-pocket*2+4} 3Z M6 ${h+11}l6-22 5 1 -4 21Z`}/>
      <path strokeWidth="1" d={`M${-edge+11} ${base-6}L${edge-4} ${base-11} M-5 ${h+13}l-1 32 M-19 ${h*.41}l32-1`}/>
    </g>
  }
  if(id===13)return <g>
    {top}
    <path fill={paper} d={`M-38 32Q${-r-16}-3 -27-19L-15-7 19-8 33-18Q${r+10} -4 38 26L0 49Z`}/>
    <path fill={black} d="M-31-15Q-22 2 0 17Q27 1 33-16Q23 22-1 42L-18 18Z"/>
    <path d="M-31-4Q-19 27 10 40M-37 12L-24 22 M26 8L12 27"/>
    <path strokeWidth="2.7" d={`M-13 32q-6 21 -3 ${h*.28}M13 35l-3 ${h*.32}`}/>
    <Fabric f={f} d={`M${-x*.5} ${h*.66}Q${-x*.59} ${h*.85} ${-x*.87} ${h*.89}L${-x*.86} ${h}
      L${x*.78} ${h-3} ${x*.85} ${h*.86}Q${x*.62} ${h*.84} ${x*.5} ${h*.65}Z`}/>
    <path strokeWidth="4" d={`M${-x*.46} ${h*.69}Q${-x*.58} ${h*.87} ${-x*.81} ${h*.89}
      M${x*.47} ${h*.68}L${x*.8} ${h*.88}`}/>
    <path d={`M${-x} ${hem-9}Q0 ${hem+2} ${x} ${hem-16}`}/>
  </g>
  if(id===14)return <g>
    {top}
    <Fabric f={f} d={`M16 9L${r*.93} 16 26 31 33 34 -18 ${y} -14 ${hem-3} -27 ${hem-8} -25 ${y} 3 ${h*.28}Z`}/>
    <path fill={black} d={`M-17 8L3 ${h*.36} 15 9 1 25Z M-21 ${y}L32 33 21 34Z`}/>
    <Fabric f={f} d={`M-17 8L${-r*.93} 18 -30 31 -34 34 -5 ${h*.49} 1 ${h*.35}Z`}/>
    <path d={`M${-w*.97} ${y}l17 2 1 5 -18-1Z M${w*.96} ${y}l-17 1 -1 6 18-2Z`}/>
    <path fill={paper} d={`M${r*.52} ${h*.42}l-4-8 8 3 6-9 6 11Z`}/>
    <path strokeWidth="3" d={`M${r*.45} ${h*.43}l22-4`}/>
    {[-12,11].map(u=><g key={u}>{[.61,.77,.93].map(t=><circle key={t} r="2.6" fill={black} cx={u} cy={h*t}/>)}</g>)}
  </g>
  const base=h+141*sweep, edge=hip+61*sweep
  return <g>
    {top}
    <path fill={paper} d="M-2 19Q-38-6-36 21L-31 37 -3 24 -16 65 -5 59 0 23 7 48 21 55 6 23Q40 45 36 18Q38-2 2 18Z"/>
    <path fill={black} d="M-1 18L-29 12 -12 23 -30 32 0 22 28 29 13 19 31 13Z"/>
    <Fabric f={f} d={`M${-hip} ${y}L${hip} ${y+3} Q${hip+6} ${h} ${edge+fall} ${base-9}
      Q${fall+8} ${base+18} ${fall-edge} ${base-3} Q${-hip} ${h} ${-hip} ${y}Z`}/>
    {Array.from({length:11},(_,i)=>{
      const t=(i-5)/5.5, u=t*hip, v=t*edge+fall, end=base+6-t*t*12-t*3
      return <g key={i}>
        <path fill={black} stroke="none" d={`M${u} ${y+8} L${v} ${end} ${v+(i%3===1?11:5)} ${end-2}Z`}/>
        <path strokeWidth=".8" d={`M${u-2} ${y+13}L${v-4} ${end-2-i%2*17}`}/>
      </g>
    })}
    <path fill={black} d={`M${-hip} ${y-3} L${hip} ${y}l1 11 ${-hip*2-2}-3Z`}/>
    <path fill={paper} d={`M-10 ${y-2}l19 1 -1 11 -19 -1Z`}/>
  </g>
}
