import { add, clamp, foot, len, limits, move, mul, perp, rad, roots, sub, unit, type Figure, type Pt, type Segment } from './figure'

// The two circle intersections are mirror poses. Keep the original bend and
// preserve the artist's segment lengths, even when a wrist reaches its limit.
function bend(s:Segment,from:Pt,to:Pt,target:Pt,i:number):Segment {
  const upper=sub(s[0],from), lower=sub(s[1],s[0])
  const a=len(upper), b=len(lower), rest=sub(s[1],from), span=len(rest)
  if(span<.0001)return [add(to,upper),add(to,rest)]
  const sign=Math.sign(upper[0]*lower[1]-upper[1]*lower[0])||(i%2?1:-1)
  let aim=sub(target,to)
  if(i<2){
    // Give the grip some resistance before the elbow reaches full extension.
    const change=sub(aim,rest)
    if(len(change)>span*.62)aim=add(rest,mul(unit(change),span*.62))
  }
  const axis=unit(aim)
  const minimum=Math.min(span,Math.sqrt(a*a+b*b+2*a*b*Math.cos((i<2?143:138)*rad)))
  let reach=clamp(len(aim),minimum,a+b)
  const slack=a+b-span
  if(i<2&&reach>span)reach=span+(reach-span)*slack/(Math.max(1,slack)+reach-span)
  else if(i<2&&slack<2)reach=span-(span-reach)*(a+b-reach)/(span-reach+2)
  const along=(reach*reach+a*a-b*b)/(2*reach)
  const height=Math.sqrt(Math.max(0,a*a-along*along))
  const mid=add(to,add(mul(axis,along),mul(perp(axis),-sign*height)))
  return [mid,add(to,mul(axis,reach))]
}

export function respond(f:Figure,force:Pt,hand?:number,atHand?:Pt):Figure {
  const [x,y]=force
  const [hx,hy]=hand!==undefined&&hand<2&&f.limbs[hand]?atHand??mul(force,-1):[0,0]
  if(!x&&!y&&!hx&&!hy)return f
  const face=f.gaze??f.angle/30
  const lean=8*x+3*y*face+2*hx+(hand===0?-1:1)*1.5*hy
  const axis=sub(f.neck,f.hip)
  const spine=add(mul(axis,Math.cos(lean*rad)),mul(perp(axis),Math.sin(lean*rad)))
  const hip=add(f.hip,[10*x+4*hx,16*y+5*hy+4*Math.abs(x)])
  const next={...f,hip,neck:add(hip,spine),limbs:f.limbs.slice(),
    pelvis:clamp(f.pelvis-.68*lean,-18,18),angle:clamp(f.angle+17*x+9*y*face,...limits.angle),
    gaze:clamp((f.gaze??0)+.65*x,-1,1)}
  const before=roots(f), after=roots(next)
  // A planted leg sets the highest position the pelvis can reach. Keep a
  // little of the original knee bend so the foot never flips at full reach.
  const planted=[2,3].filter(i=>f.limbs[i]&&foot(f,i).bottom>=578.9)
  let rise=-Infinity,sink=Infinity
  for(const i of planted){
    const [knee,ankle]=f.limbs[i]!, root=before[i]!
    const a=len(sub(knee,root)),b=len(sub(ankle,knee)),span=a+b
    const reach=span-Math.min(1,(span-len(sub(ankle,root)))*.2)
    const [dx,dy]=sub(ankle,after[i]!)
    rise=Math.max(rise,dy-Math.sqrt(Math.max(0,reach*reach-dx*dx)))
    // At the ankle's flexion limit the knee can go no farther forward.
    const {sign,lift}=foot(f,i), t=(lift+28)*rad
    const limit=add(ankle,[sign*b*Math.sin(t),-b*Math.cos(t)])
    const [u,v]=sub(limit,after[i]!)
    if(limit[1]>root[1]&&len(sub(limit,root))>=a-.001)
      sink=Math.min(sink,v-Math.sqrt(Math.max(0,a*a-u*u)))
  }
  const drop=clamp(0,rise,sink)
  hip[1]+=drop
  next.neck[1]+=drop
  f.limbs.forEach((s,i)=>{
    if(!s)return
    const root=add(after[i]!,[0,drop]), shift=sub(root,before[i]!)
    // A free hand trails its shoulder. A gripping hand receives its own pull.
    const follow=i===hand?add(mul(shift,.12),[40*hx,40*hy]):mul(shift,.68)
    const target=planted.includes(i)?s[1]:add(s[1],follow)
    if(i<2)target[0]=clamp(target[0],Math.min(54,s[1][0]),Math.max(594,s[1][0]))
    next.limbs[i]=bend(s,before[i]!,root,target,i)
    if(i>=2&&foot(next,i).bottom>579.001)
      next.limbs=move(next,{part:i,at:s[1],tip:true},target).limbs
  })
  return next
}
