export type Pt = [number, number]
export type Segment = [Pt, Pt]
export type Anchor = {kind:'hand';index:number}|{kind:'prop';index:number;point:Pt}
export type Cut = Partial<Record<'collar'|'hem'|'left'|'right'|'cuff0'|'cuff1'|'cuff2'|'cuff3',Pt[]>>
export type Stroke = { bone: number; points: Pt[]; brush?: 'seam'|'shadow' }
export type Figure = {
  hip: Pt; neck: Pt; limbs: (Segment|null)[]; ink: Stroke[]
  yarn: Pt[][]; cord: Pt[]; pin: [number,Pt] | null; sag: number; headWidth: number; name: string; shape: number
  dress: number; head: number; angle: number; shoulder: number; waist: number
  breadth: number; weight: number; hem: number
  limbWidths?: (number|null)[]
  cordRoot?: 'head'
  anchor?: Anchor
  cut?: Cut
  hat?:number; lapel?:number; tie?:number
  weave?: number; strandWeight?: number
  mood?: number; gaze?: number; shade?: number; autoFolds?: boolean
  wish?: string; cue?: string
  scene?: Pt[][]; sceneInk?: number[]
  pelvis: number; leftToe: number; rightToe: number
}
export type Joint = { part: number; at: Pt; tip: boolean }

export const add = ([x,y]: Pt, [a,b]: Pt): Pt => [x+a,y+b]
export const sub = ([x,y]: Pt, [a,b]: Pt): Pt => [x-a,y-b]
export const mul = ([x,y]: Pt, m: number): Pt => [x*m,y*m]
export const lerp = (a: Pt, b: Pt, t: number) => add(a,mul(sub(b,a),t))
export const len = (v: Pt) => Math.hypot(...v)
export const unit = (v: Pt) => mul(v,1/(len(v)||1))
export const perp = ([x,y]: Pt): Pt => [-y,x]
export const dot = ([x,y]: Pt, [a,b]: Pt) => x*a+y*b
export const clamp = (n:number,a:number,b:number) => Math.min(b,Math.max(n,a))
export const point = (v: Pt) => v.map(n=>Math.round(n*100)/100).join(' ')
export const rad = Math.PI/180
export const angle = ([x,y]: Pt) => Math.round(Math.atan2(y,x)/rad*10000)/10000
export const ray = (a:number): Pt => [Math.cos(a*rad), Math.sin(a*rad)]

function baseFigure(): Figure {
  return {
    neck:[268,147],hip:[252,309],head:100,angle:9,shoulder:106,waist:83,
    cut:{},dress:0,breadth:100,weight:100,hem:100,ink:[],shape:0,
    yarn:[],cord:[],pin:null,sag:95,headWidth:100,name:'候场的人',
    pelvis:0,leftToe:0,rightToe:0,
    limbs:[[[111,256],[130,351]],[[406,261],[364,334]],[[184,444],[164,563]],[[309,431],[323,563]]],
  }
}
export function initial(): Figure {
  // The waiting player has heard a cue. Keep the raised hand below the lamp.
  return {...baseFigure(),neck:[264.7,153.4],hip:[225,312.5],mood:6,gaze:1,angle:19,
    pelvis:-17,leftToe:16,sag:90,limbs:[[[161.4,242.2],[175.2,329.1]],[[378,221],[448,166]],
      [[127.3,424.5],[147.3,579-sole(16)]],[[295.9,435.2],[302.7,563]]]}
}
export function roots(f: Figure): Pt[] {
  const spine = sub(f.neck,f.hip)
  const side = perp(unit(spine))
  const pelvis = ray(angle(side)+f.pelvis)
  return [0,1,2,3].map(i => add(i<2?lerp(f.neck,f.hip,.115):f.hip,
    mul(i<2?side:pelvis,(i%2===0?-1:1)*(i<2?f.shoulder*.46:f.waist*.31))))
}
export const limits={head:[85,120],headWidth:[86,114],angle:[-38,38]} as const
export const headArcs=[7,17,36,9,28,10,19,34] as const
export function headCenter(f: Figure) {
  return add(f.neck,mul(ray(f.angle-90),.33*f.head))
}

export function joints(f:Figure) {
  const list:Joint[] = [
    {part:4,at:f.hip,tip:false},{part:4,at:f.neck,tip:true},
    {part:5,at:headCenter(f),tip:true},
  ]
  roots(f).forEach((at,i)=>{
    list.push({part:i,at,tip:false})
    const seg = f.limbs[i]
    if (seg) {
      list.push({part:i,at:seg[0],tip:false},{part:i,at:seg[1],tip:true})
      if(i>1) list.push({part:i+4,at:foot(f,i).toe,tip:true})
    }
  })
  return list
}

const floorY=579
const wrap=(degrees:number)=>(degrees+540)%360-180
const turn=([m,e]:Segment,origin:Pt)=>wrap(angle(sub(e,m))-angle(sub(m,origin)))
const toeAngle=(f:Figure,i:number)=>i===2?f.leftToe:f.rightToe

// Sole geometry in the local frame used by the shoe. The long edge contacts the
// floor when flat, then pivots onto the toe (or heel) as the ankle turns.
function sole(a:number) {
  const [c,s]=ray(a)
  return Math.max(16*c+46*s,16*c-10*s,-6*c+6*s,-6*c-10*s)
}
export function foot(f:Figure,i:number,segment=f.limbs[i]!) {
  const [knee,ankle]=segment
  const sign=Math.sign(turn(segment,roots(f)[i]!))||(i===2?-1:1)
  const shin=sub(ankle,knee)
  const neutral=wrap(angle([sign*shin[0],shin[1]])-90)
  const offset=toeAngle(f,i)
  const hang=clamp((floorY-sole(offset)-ankle[1])/72,0,1)
  const lift=clamp(offset+(neutral+26)*hang,neutral-28,neutral+54)
  const [c,s]=ray(lift)
  const toe=add(ankle,[sign*(42*c-11*s),42*s+11*c])
  return {toe,sign,lift,bottom:ankle[1]+sole(lift)}
}

// A planted ankle follows a pelvic tilt by bending the knee. Free arms or legs
// translate with their sockets. Body translations keep the original gesture.
export function reshape(f:Figure,patch:Partial<Figure>) {
  const next = {...f,...patch}, before = roots(f), after = roots(next)
  // A supporting leg cannot stretch when its hip rises. Take up the excess
  // by lowering the body and flexing the other knee.
  if(patch.pelvis!==undefined&&[2,3].some(i=>f.limbs[i]&&foot(f,i).bottom>=floorY-.01)){
    // A tilt moves each socket by this chord. Give that height back when
    // tilting to neutral, even if the slider was moved in many small steps.
    const drop=(v:Figure)=>.62*v.waist*Math.sin(Math.abs(v.pelvis)*rad/2)
    const shift=drop(next)-drop(f)
    next.hip=add(next.hip,[0,shift]);next.neck=add(next.neck,[0,shift])
    after.forEach(pt=>pt[1]+=shift)
  }else if(!patch.hip&&(patch.waist!==undefined||patch.neck)){
    let shift=0
    for(const i of [2,3]){
      const s=f.limbs[i]
      if(!s||foot(f,i).bottom<floorY-.01)continue
      const a=len(sub(s[0],before[i]!)),b=len(sub(s[1],s[0]))
      const [dx,dy]=sub(s[1],after[i]!)
      const reach=Math.sqrt(Math.max(0,a*a+b*b+2*a*b*Math.cos(rad)-dx*dx))
      if(reach>0)shift=Math.max(shift,dy-reach)
    }
    if(shift>.001){
      next.hip=add(next.hip,[0,shift]);next.neck=add(next.neck,[0,shift])
      after.forEach(pt=>pt[1]+=shift)
    }
  }
  next.limbs = f.limbs.map((s,i)=>{
    if(!s)return null
    const delta = sub(after[i]!,before[i]!)
    const sameToe=toeAngle(f,i)===toeAngle(next,i)
    if(len(delta)<.0001&&(i<2||sameToe))return s
    const moved:Segment=[add(s[0],delta),add(s[1],delta)]
    if(i<2)return moved
    const planted=foot(f,i).bottom>=floorY-.01
    if(planted&&(!sameToe||patch.pelvis!==undefined||patch.waist!==undefined||!patch.hip))
      return solve(next,i,moved,[s[1][0],floorY-sole(toeAngle(next,i))])
    if(!sameToe&&floorY-sole(toeAngle(f,i))-s[1][1]<49)
      return solve(next,i,moved,[s[1][0],s[1][1]+sole(toeAngle(f,i))-sole(toeAngle(next,i))])
    return foot(next,i,moved).bottom>floorY ? solve(next,i,moved,moved[1]) : moved
  })
  return next
}

export function stretch(f:Figure,arms:boolean,factor:number) {
  const starts = roots(f)
  const scaled={...f,limbs:f.limbs.map((s,i):Segment|null=>s && (i<2)===arms ?
    [lerp(starts[i]!,s[0],factor),lerp(starts[i]!,s[1],factor)] : s)}
  if(arms||!f.limbs.slice(2).some(Boolean))return scaled
  const lowest=(x:Figure)=>Math.max(...[2,3].map(i=>x.limbs[i]?foot(x,i).bottom:-Infinity))
  const shift:Pt=[0,Math.min(floorY,lowest(f))-lowest(scaled)]
  return reshape(scaled,{hip:add(f.hip,shift),neck:add(f.neck,shift)})
}

export function limbWidth(f:Figure,i:number):number {
  return f.limbWidths?.[i]??f.breadth
}

export function resizeLimb(f:Figure,i:number,width:number,scale:number):Figure {
  const s=f.limbs[i]
  if(!s)return f
  const arm=i<2,root=roots(f)[i]!
  const length=len(sub(s[0],root))+len(sub(s[1],s[0]))
  let factor=clamp(scale,Math.min(1,(arm?95:145)/length),Math.max(1,(arm?275:345)/length))
  // Reserve space for the cuff, fingers or shoe as a limb grows outwards.
  s.forEach((pt,j)=>{
    const [x,y]=sub(pt,root),inset=!arm&&j===1?80:54
    if(x)factor=Math.min(factor,Math.max(1,((x<0?inset:650-inset)-root[0])/x))
    if(y<0)factor=Math.min(factor,Math.max(1,(-24-root[1])/y))
  })
  const w=clamp(width,58,145)
  let next=f
  if(w!==limbWidth(f,i)){
    const limbWidths=f.limbWidths?.slice()??[null,null,null,null]
    limbWidths[i]=w===f.breadth?null:w
    next={...f,limbWidths}
  }
  if(factor===1)return next
  const scaled:Segment=[lerp(root,s[0],factor),lerp(root,s[1],factor)]
  const limbs=f.limbs.slice()
  limbs[i]=scaled
  next={...next,limbs}
  if(arm)return next
  // Take up extra length at a supporting knee. A free leg can swing until
  // the shoe touches the floor. Keep the other limb's bone lengths intact.
  const planted=foot(f,i).bottom>=floorY-1
  if(planted||foot(next,i).bottom>floorY)limbs[i]=solve(next,i,scaled,planted?s[1]:scaled[1])
  const other=i===2?3:2
  // The sole changes its angle as it approaches the floor.
  for(let n=0;planted&&n<12;n++){
    const support=Math.max(foot(next,i).bottom,limbs[other]?foot(next,other).bottom:-Infinity)
    if(support>=floorY-.001)break
    const shift:Pt=[0,floorY-support]
    next=reshape(next,{hip:add(next.hip,shift),neck:add(next.neck,shift)})
  }
  return next
}

function limited(v:Pt,min:number,max:number):Pt {
  return mul(len(v)<.001 ? [0,1] : unit(v),clamp(len(v),min,max))
}

// Limit the target to a continuous sector around the socket. Blending to
// the previous angle near its centre keeps a crossing from flipping the arm.
function bearing(v:Pt,rest:Pt,base:number,i:number,zone:number) {
  const side=i%2?1:-1,front=ray(base),down=dot(v,front),out=-side*dot(v,perp(front))
  const min=i<2?-57:-28, span=i<2?222:144
  const a=(Math.atan2(out,down)/rad-min+360)%360
  // Traverse the same arc in reverse for targets behind the shoulder/hip.
  const direction=min+(a<=span?a:(360-a)*span/(360-span))
  const start=side*wrap(base-angle(rest))
  const blend=Math.min(1,len(v)/zone)
  return base-side*(start+(direction-start)*blend)
}

// Two-link inverse kinematics. Preserve the signed bend even at full reach.
function solve(f:Figure,i:number,s:Segment,p:Pt):Segment {
  const arm=i<2,root=roots(f)[i]!,a=len(sub(s[0],root)),b=len(sub(s[1],s[0]))
  const side=i%2?1:-1,sign=Math.sign(turn(s,root))||side
  const x=side<0?clamp(p[0],80,f.hip[0]-18):clamp(p[0],f.hip[0]+18,565)
  const end:Pt=arm?p:[x,Math.min(p[1],floorY-sole(toeAngle(f,i)))]
  const v=sub(end,root),radius=len(v)
  const flex=sign*clamp(Math.acos(clamp((radius*radius-a*a-b*b)/(2*a*b),-1,1))/rad,1,arm?143:138)
  const base=arm?angle(sub(f.hip,f.neck)):90
  const aim=bearing(v,sub(s[1],root),base,i,(a+b)*.3)
  const upper=aim-Math.atan2(b*Math.sin(flex*rad),a+b*Math.cos(flex*rad))/rad
  const inward=arm?-7:-Math.asin(Math.min(1,.14*f.waist/a))/rad
  const heading=base-side*clamp(side*(base-upper),inward,arm?167:116)
  const mid=add(root,mul(ray(heading),a))
  const leg=(bend:number):Segment=>[mid,add(mid,mul(ray(heading+bend),b))]
  const result=leg(flex)
  if(arm||foot(f,i,result).bottom<=floorY+.0001)return result
  // When the heel lifts, the toe can hit the floor before the ankle does.
  // Stop at the first supported angle without crossing to the other knee bend.
  let low=flex,high=sign*138
  for(let j=0;j<18;j++){
    const pivot=(low+high)/2
    if(foot(f,i,leg(pivot)).bottom>floorY)low=pivot
    else high=pivot
  }
  return leg(high)
}

// Turn the shoulders a fraction of the head turn. Counter-rotate the pelvis so
// hand-drawn legs and their contacts stay put. No pose preset is reapplied.
export function lookAt(f:Figure,degrees:number):Figure {
  const angle=clamp(degrees,...limits.angle)
  const swing=clamp((angle-f.angle)*.21,f.pelvis-18,f.pelvis+18)
  const spine=sub(f.neck,f.hip)
  const neck=add(f.hip,add(mul(spine,Math.cos(swing*rad)),mul(perp(spine),Math.sin(swing*rad))))
  const arc=f.mood===undefined?18:headArcs[f.mood]!
  const next={...f,angle,neck,pelvis:f.pelvis-swing,gaze:clamp(angle/arc,-1,1)}
  const from=roots(f), to=roots(next)
  next.limbs=f.limbs.map((s,i):Segment|null=>{
    if(!s||i>=2)return s
    const shift=sub(to[i]!,from[i]!)
    return [add(s[0],shift),add(s[1],shift)]
  })
  return next
}

export function move(f:Figure,j:Joint,p:Pt):Figure {
  const {part,at,tip}=j
  if(part>5) {
    const i=part-4,{sign}=foot(f,i),ankle=f.limbs[i]![1]
    const direction=([x,y]:Pt)=>angle([sign*(x-ankle[0]),y-ankle[1]])
    const n=Math.round(clamp(toeAngle(f,i)+wrap(direction(p)-direction(at)),-20,38))
    return reshape(f,i===2?{leftToe:n}:{rightToe:n})
  }
  if(part===5) return lookAt(f,wrap(angle(sub(p,f.neck))+90))
  if(part===4) {
    if(!tip) {
      const xs=joints(f).map(j=>j.at[0])
      const dx=clamp(p[0]-f.hip[0],Math.min(0,36-Math.min(...xs)),Math.max(0,612-Math.max(...xs)))
      const shift=(dy:number)=>reshape(f,{hip:add(f.hip,[dx,dy]),neck:add(f.neck,[dx,dy])})
      const valid=(pose:Figure)=>[2,3].every(i=>!pose.limbs[i]||foot(pose,i).bottom<=floorY+.001)
      let low=0,high=clamp(p[1]-f.hip[1],Math.min(0,40-f.neck[1]),Math.max(0,463-f.hip[1]))
      const moved=shift(high)
      if(valid(moved))return moved
      // Stop a deep crouch where the supporting knee reaches maximum flexion.
      for(let n=0;n<12;n++){
        const step=(low+high)/2
        if(valid(shift(step)))low=step
        else high=step
      }
      return shift(low)
    }
    const v=sub(p,f.hip)
    const axis=ray(-90+clamp(wrap(angle(v)+90),-64,64))
    return reshape(f,{neck:add(f.hip,mul(axis,clamp(len(v),90,235)))})
  }
  const start=roots(f)[part]!
  if(at[0]===start[0]&&at[1]===start[1]){
    const arms=part<2
    const center=arms?lerp(f.neck,f.hip,.115):f.hip
    const width=Math.round(len(sub(p,center))/(arms?.46:.31))
    return reshape(f,arms?{shoulder:clamp(width,54,148)}:{waist:clamp(width,46,122)})
  }
  const s=f.limbs[part]!
  const limbs=f.limbs.slice()
  if(tip) limbs[part]=solve(f,part,s,p)
  else {
    const axis=part<2?angle(sub(f.hip,f.neck)):90,rest=sub(s[0],start)
    const rotation=bearing(sub(p,start),rest,axis,part,34)-angle(rest)
    const v=sub(s[1],start)
    limbs[part]=solve(f,part,s,add(start,mul(ray(angle(v)+rotation),len(v))))
  }
  return {...f,limbs}
}

// Sample by distance, not event count. A deliberate corner sets the joint.
export function drawLimb(f:Figure,part:number,points:Pt[]):Figure {
  const start=roots(f)[part]!, end=points[points.length-1]!
  const samples=[start,...points.slice(1)]
  let length=0
  const distances=samples.map((p,i)=>length+=i?len(sub(p,samples[i-1]!)):0)
  if(length<24) return f
  let bend=lerp(start,end,.49), score=-Infinity
  samples.forEach((p,i)=>{
    const t=distances[i]!/length
    if(t<.32 || t>.68) return
    const value=len(sub(p,lerp(start,end,t)))-Math.abs(t-.5)*length*.4
    if(value>score){bend=p;score=value}
  })
  const min=part<2?28:42,max=part<2?152:189
  const q=add(start,limited(sub(bend,start),min,max))
  const limbs=f.limbs.slice()
  const upper=len(sub(q,start))
  const tail=add(q,limited(sub(end,q),Math.max(min,.59*upper),Math.min(max,1.24*upper)))
  limbs[part]=solve(f,part,[q,tail],tail)
  return {...f,limbs}
}

// Store additional ink in coordinates of the nearest bone, including after a pose change.
export function bones(f:Figure) {
  const out:Segment[]=[[f.hip,f.neck],[f.neck,headCenter(f)]]
  roots(f).forEach((root,i)=>{
    const segment=f.limbs[i]
    out.push(segment?[root,segment[0]]:[root,root],segment||[root,root])
  })
  return out
}
export function trace(f: Figure, line: Pt[], bone?:number, allowed?:number[]): Stroke {
  const parts = bones(f)
  const pos=line[Math.floor(line.length/2)]!
  const target=bone===undefined?undefined:parts[bone]
  let chosen=bone??0, best=Infinity
  if(!target||len(sub(target[1],target[0]))<1)parts.forEach(([a,b],i)=>{
    const ab=sub(b,a)
    if(len(ab)<1||allowed&&!allowed.includes(i)) return
    const gap=len(sub(pos,lerp(a,b,clamp(dot(sub(pos,a),ab)/dot(ab,ab),0,1))))
    if(gap<best){chosen=i;best=gap}
  })
  const [a,b]=parts[chosen]!, v=sub(b,a)
  return {bone:chosen,points:line.map(p=>[dot(sub(p,a),v)/dot(v,v),dot(sub(p,a),perp(unit(v)))])}
}

// Each cut has its own pattern. Changing clothes leaves a drawn gesture intact.
export const wardrobe = [
  ['飞行夹克','羊羔绒领','收口阔裤','双贴袋'],
  ['燕尾服','尖驳领','直筒长裤','黑领结'],
  ['舞裙','弧形领','斜裁长裙','束腰'],
  ['短衫','翻领','九分裤','挽袖'],
  ['披风','立领','窄脚裤','搭扣'],
  ['水袖','交领','长袍','腰封'],
  ['背带裤','圆领','高腰裤','双肩带'],
  ['风衣','宽驳领','长外套','腰带'],
  ['立领长衫','立领','开衩长衫','盘扣'],
  ['芭蕾短裙','心形领','纱裙','缎带'],
  ['水手衫','方领','阔腿裤','领巾'],
  ['小丑戏服','褶领','灯笼裤','绒球'],
  ['围裙','圆领','工作裤','插袋'],
  ['连帽衫','风帽','束脚裤','兜袋'],
  ['双排扣西装','戗驳领','西装裤','方巾'],
  ['百褶长裙','系带领','百褶裙','蝴蝶结'],
] as const

export const forms = ['匀称','修长','敦实','轻巧']
export function form(shape:number):Figure {
  const f=baseFigure()
  if(shape===1) return {...f,shape,neck:[290,112],hip:[249,284],angle:24,head:88,waist:65,shoulder:84,breadth:84,
    limbs:[[[170,209],[93,169]],[[400,144],[477,93]],[[150,431],[100,549]],[[333,425],[314,563]]]}
  if(shape===2) return {...f,shape,neck:[216,192],hip:[251,349],angle:-17,head:113,waist:118,shoulder:144,breadth:136,
    limbs:[[[98,320],[145,375]],[[356,263],[393,187]],[[141,452],[105,563]],[[336,448],[320,563]]]}
  if(shape===3) return {...f,shape,neck:[290,218],hip:[241,337],head:118,angle:31,shoulder:71,waist:67,breadth:80,
    limbs:[[[181,254],[114,202]],[[402,258],[408,192]],[[149,432],[96,364]],[[297,436],[311,563]]]}
  return f
}
export function grasp(f:Figure,i:number) {
  const s=f.limbs[i]!
  return lerp(s[0],s[1],1+10/Math.max(1,len(sub(s[1],s[0]))))
}
// The loose end leaves the felt at a tangent and falls clear of the shoulder.
function looseEnd(f:Figure,root:Pt):Pt[] {
  const reach=63+.19*f.head*f.headWidth/100
  const side=root[0]-reach<46?1:-1
  const shoulder=roots(f)[side<0?0:1]!
  const drop=Math.min(9,shoulder[1]-root[1]-39)+(f.sag-190)*.05
  const arch=52+(90-f.sag)*.12
  return Array.from({length:17},(_,i)=>{
    const t=i/16, u=1-t
    const x=side*reach*t*(1.04*u*u+2.83*u*t+t*t)
    return add(root,[x,-arch*u*t+drop*t*t*t])
  })
}

export function cordPoints(f:Figure):Pt[] {
  const root=headCenter(f)
  const rest=f.cordRoot==='head'&&f.cord.length ? f.cord.map(([x,y],i)=>{
    const t=i/(f.cord.length-1)
    return i?add(root,[x,y+(f.sag-100)*t*(.76-.54*t)]):root
  }) : looseEnd(f,root)
  const last=rest.length-1, {anchor,pin}=f
  const end=anchor?.kind==='prop'?anchor.point:anchor&&f.limbs[anchor.index]?grasp(f,anchor.index):null
  if(!pin&&!end)return rest
  const id=pin?clamp(Math.round(pin[0]*last),1,end?last-1:last):0
  const shift:Pt=pin?sub(pin[1],rest[id]!):[0,0]
  const tip=end?sub(end,rest[last]!):shift
  return rest.map((p,i)=>add(p,i<id?mul(shift,i/id):lerp(shift,tip,(i-id)/(last-id||1))))
}

function distances(points:Pt[]) {
  const d=[0]
  for(let i=1;i<points.length;i++)d.push(d[i-1]!+len(sub(points[i]!,points[i-1]!)))
  return d
}

function storeCord(f:Figure,points:Pt[],stay=0):Figure {
  const root=headCenter(f), cord:Pt[]=[[0,0]]
  let id=0,previous=0
  // Thin by distance, so repeatedly extending the tip preserves the older arc.
  const d=points.length>481?distances(points):null
  for(let i=1;i<points.length;i++){
    if(i===stay)id=cord.length
    else if(d&&i<points.length-1&&d[i]!-d[previous]!<=d[d.length-1]!/420)continue
    previous=i
    cord.push(sub(points[i]!,root))
  }
  return {...f,cordRoot:'head',cord,sag:100,pin:id&&f.pin?[id/(cord.length-1),f.pin[1]]:null}
}

export function drawCord(f:Figure,line:Pt[],stay=0):Figure {
  return line.length<2?f:storeCord(f,line,stay)
}

export function extendCord(f:Figure,points:Pt[]):Figure {
  if(points.length<2)return f
  const line=cordPoints(f)
  const stay=f.cordRoot==='head'&&f.pin?Math.round(f.pin[0]*(line.length-1)):0
  for(let i=1;i<points.length;i++){
    const from=line[line.length-1]!, to=points[i]!, d=len(sub(to,from))
    if(d<.01||d<3&&i<points.length-1)continue
    // Keep slow strokes sparse and interpolate across fast pointer events.
    if(d<3&&line.length-1>stay&&len(sub(from,line[line.length-2]!))<3)line.pop()
    const n=Math.ceil(d/6)
    for(let j=1;j<=n;j++)line.push(lerp(from,to,j/n))
  }
  return storeCord(f,line,stay)
}

export function decode(text:string,draft=false):Figure|null {
  try{
    const meta=draft?text:new DOMParser().parseFromString(text,'image/svg+xml').querySelector('metadata#diastage-figure')?.textContent
    if(!meta) return null
    const f=JSON.parse(meta)
    const number=(x:unknown)=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<5000
    const pt=(p:unknown)=>Array.isArray(p)&&p.length===2&&p.every(number)
    const line=(ps:unknown)=>Array.isArray(ps)&&ps.length>=2&&ps.every(pt)
      const scenery=(ps:Pt[])=>line(ps)&&ps.every(([x,y])=>x>=33&&x<=620&&y>=-51&&y<=680)
    if([f.hat,f.lapel,f.tie].some(v=>v!==undefined&&(!Number.isInteger(v)||v<0||v>=8)))return null
    if(f.cut!==undefined&&(!f.cut||typeof f.cut!=='object'||Array.isArray(f.cut)||
      Object.entries(f.cut).some(([k,v])=>!/^(collar|hem|left|right|cuff[0-3])$/.test(k)||!line(v))))return null
    if(f.anchor!==undefined){
      const a=f.anchor
      if(!a||!Number.isInteger(a.index)||a.index<0||f.cordRoot!=='head'||!line(f.cord))return null
      if(a.kind==='hand'?a.index>1||!f.limbs[a.index]:a.kind!=='prop'||!pt(a.point)||!f.scene?.[a.index])return null
    }
    if(!pt(f.hip)||!pt(f.neck)||!Array.isArray(f.limbs)||f.limbs.length!==4||
        [f.wish,f.cue].some(v=>v!==undefined&&(typeof v!=='string'||[...v].length>22))||
        f.scene!==undefined&&(!Array.isArray(f.scene)||f.scene.length>160||!f.scene.every(scenery))||
        f.sceneInk!==undefined&&(!Array.isArray(f.sceneInk)||f.sceneInk.length>(f.scene?.length??0)||
          !f.sceneInk.every((i:number)=>Number.isInteger(i)&&i>=0&&i<f.scene.length))||
        f.autoFolds!==undefined&&typeof f.autoFolds!=='boolean'||
        f.mood!==undefined&&(!Number.isInteger(f.mood)||f.mood<0||f.mood>7)||
        f.gaze!==undefined&&(!number(f.gaze)||Math.abs(f.gaze)>1)||
        f.shade!==undefined&&(!number(f.shade)||f.shade<0||f.shade>100)||
        f.weave!==undefined&&(!Number.isInteger(f.weave)||f.weave<0||f.weave>3)||
        f.strandWeight!==undefined&&(!number(f.strandWeight)||f.strandWeight<72||f.strandWeight>128)||
        f.limbWidths!==undefined&&(!Array.isArray(f.limbWidths)||f.limbWidths.length!==4||
          !f.limbWidths.every((v:unknown)=>v===null||typeof v==='number'&&v>=58&&v<=145))||
      !f.limbs.every((s:Segment|null)=>s===null||line(s)&&s.length===2)||
      !Array.isArray(f.ink)||!f.ink.every((s:Stroke)=>Number.isInteger(s.bone)&&s.bone>=0&&s.bone<10&&(!s.brush||['seam','shadow'].includes(s.brush))&&line(s.points))||
      !Array.isArray(f.yarn)||!f.yarn.every(line)||!Array.isArray(f.cord)||f.cord.length&&!line(f.cord)||
      f.pin!==null&&(!Array.isArray(f.pin)||!number(f.pin[0])||!pt(f.pin[1]))||
      typeof f.name!=='string'||f.name.length>24||!Number.isInteger(f.dress)||!wardrobe[f.dress]||
      !Number.isInteger(f.shape)||!forms[f.shape]) return null
    for(const key of ['pelvis','leftToe','rightToe'])if(!(key in f))f[key]=0
    if(!Object.entries(baseFigure()).every(([key,value])=>typeof value!=='number'||number(f[key]))) return null
    for(const key of ['head','headWidth','angle'] as const)f[key]=clamp(f[key],limits[key][0],limits[key][1])
    if(Math.abs(f.pelvis)>18||f.leftToe< -20||f.leftToe>38||f.rightToe< -20||f.rightToe>38)return null
    // Older offsets were measured from a span between two hands.
    if(f.cordRoot!=='head'){
      f.cord=[];f.pin=null
      if(f.cordRoot!==undefined)return null
    }
    return f
  }catch{return null}
}

export function gripIndex(points:Pt[],p:Pt) {
  let best=Infinity,id=0
  points.forEach((q,i)=>{
    const gap=len(sub(p,q))
    if(gap<best){id=i;best=gap}
  })
  return clamp(id,1,points.length-1)
}

// The head and a possible pin anchor the fibre. Beyond the pull, any
// unsupported length follows the motion instead of snapping to a second end.
export function tension(f:Figure,index:number,delta:Pt,action:number):Figure {
  const line=cordPoints(f), last=line.length-1
  index=clamp(index,1,last)
  const center=line[index]!
  const stay=f.cordRoot==='head'&&f.pin?Math.round(f.pin[0]*last):0
  if(f.anchor&&index===last)return f
  if(action===2)return {...f,cordRoot:'head',pin:[index/last,add(center,delta)]}
  if(index===stay||!len(delta))return f
  const left=stay<index?stay:0, right=stay>index?stay:f.anchor?last:0
  const pull=mul(delta,1/(1+len(delta)/360))
  const twist=clamp((delta[0]-delta[1])*.019,-2.18,2.18)
  const distance=distances(line)
  const moved=line.map((p,i)=>{
    if(i<=left||right&&i>=right)return p
    const u=i<index?(distance[i]!-distance[left]!)/(distance[index]!-distance[left]!||1):
      right?(distance[right]!-distance[i]!)/(distance[right]!-distance[index]!||1):1
    const r=twist*u*u, v=sub(p,center)
    const q=action===1?add(center,add(mul(v,Math.cos(r)),mul(perp(v),Math.sin(r)))):
      add(p,mul(pull,Math.sin(u*Math.PI/2)))
    return [clamp(q[0],Math.min(42,p[0]),Math.max(608,p[0])),
      clamp(q[1],Math.min(-38,p[1]),Math.max(578,p[1]))] as Pt
  })
  return storeCord(f,moved,stay)
}

