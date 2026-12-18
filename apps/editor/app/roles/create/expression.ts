import { add, clamp, headArcs, len, move, mul, rad, ray, roots, sub, type Figure, type Pt, type Segment } from './figure'

// Chest, pelvic counterweight, stride, knee, heel lifts, trailing and leading
// arm headings, slack. A held breath arrests the hand, a cue carries it out.
const poses=[
  [  4,-4,.12,13, 0, 0, 27, -6, 39,-12, 76], // 平静 · 揽住
  [ -9, 5,.17,40, 0, 8, 48,-77, 61,-69, 23], // 紧张 · 绷紧
  [ 14, 5,.07,23, 0, 0, 30,-31, 14,-14,139], // 悲伤 · 垂落
  [ -5, 7,.21,16,17, 0, 64,114, 86,141,108], // 兴奋 · 扬起
  [ 19, 2,.30,48, 0, 0, 53,  8, 84, 53, 18], // 愤怒 · 逼近
  [-14, 4,.11,27, 0,17, 42,-27, 30,163, 55], // 犹豫 · 收回
  [ 14,-3,.20,17,16, 0, 32, -9, 56,119, 90], // 期待 · 探出
  [ 22, 7,.16,53, 0, 0, 15,  2, 11,-23, 99], // 疲惫 · 卸力
] as const

export const tilt=(mood:number,gaze:number)=>Math.round(headArcs[mood]!*gaze)

// Rebuild from absolute headings and the artist's bone lengths. Rounding below
// drawing precision makes a full sweep of the gaze slider exactly reversible.
export function express(f:Figure,mood:number,gaze:number):Figure & {mood:number;gaze:number} {
  mood=clamp(Math.round(mood),0,7)
  gaze=clamp(gaze,-1,1)
  const [look,slope,step,knee,heel,toe,l1,l2,r1,r2]=poses[mood]!
  const lean=look*gaze
  const lead=(back:number,front:number,side=1)=>back+(front-back)*(.5+.5*side*gaze)
  const leftToe=lead(heel,toe,-1),rightToe=lead(heel,toe)
  const distance=(p:Pt,q:Pt)=>Math.round(len(sub(p,q))*1e7)/1e7
  const starts=roots(f)
  const sizes=f.limbs.map((s,i)=>s&&[distance(starts[i]!,s[0]),distance(s[0],s[1])] as const)
  const torso=distance(f.hip,f.neck), spine=mul(ray(lean-90),torso)
  // Reserve room throughout the whole look, including the raised left elbow.
  const elbow=sizes[0]?.[0]??0
  const margin=55+f.shoulder*.46+Math.max(elbow,torso*.17+elbow*.65)
  const hip:Pt=[clamp(f.hip[0],Math.max(194,margin),300),0]
  const pose={...f,mood,gaze,angle:tilt(mood,gaze),hip,neck:add(hip,spine),pelvis:clamp(slope*gaze-lean,-18,18),leftToe,rightToe,
    limbs:f.limbs.slice()}
  const sockets=roots(pose)
  // Plant the shorter reach first. The other knee absorbs the difference,
  // allowing the pelvis to tilt without scaling the legs or sliding the heels.
  const ankles:Pt[]=[]
  let height=84-spine[1]
  for(const i of [2,3]){
    if(!sizes[i])continue
    const [a,b]=sizes[i], side=i===2?-1:1, start=sockets[i]!
    const x=clamp(hip[0]+side*(.31*f.waist+(a+b)*step),83,349)
    const [c,s]=ray(i===2?leftToe:rightToe)
    const y=579-16*c-46*s
    const reach=Math.sqrt(Math.max(0,a*a+b*b+2*a*b*Math.cos(knee*rad)-(x-start[0])**2))
    height=Math.max(height,y-start[1]-reach)
    ankles[i]=[x,y]
  }
  hip[1]=ankles.length?height:Math.max(height,f.hip[1])
  pose.neck=add(hip,spine)
  const base=roots(pose)
  sizes.forEach((pair,i)=>{
    if(!pair)return
    const [a,b]=pair, side=i%2?1:-1, root=base[i]!
    const chain=(upper:number,lower:number):Segment=>{
      const mid=add(root,mul(ray(90-side*upper),a))
      return [mid,add(mid,mul(ray(90-side*lower),b))]
    }
    if(i>=2){
      const seed=chain(24,-14)
      pose.limbs[i]=seed
      pose.limbs=move(pose,{part:i,at:seed[1],tip:true},ankles[i]!).limbs
      return
    }
    // Keep each fist clear of its partner and leave room for the cuff at the edge.
    const room=i?537-root[0]:root[0]-55
    let upper=lead(l1,r1,side)
    let lower=lead(l2,r2,side)
    // Continue the tangent at 70° to avoid an infinite angular velocity
    // when a nearly horizontal forearm meets the paper margin.
    const limit=(v:number)=>(Math.asin(clamp(v,0,.94))+Math.max(0,v-.94)/Math.sqrt(1-.94**2))/rad
    // Reserve lateral reach before raising the forearm. Clipping its angle
    // at the edge would switch branches at horizontal and snap the wrist.
    const reserve=Math.max(0,(b+12)*Math.sin(lower*rad))
    upper=Math.min(upper,limit((room-reserve)/a))
    const inward=limit((f.shoulder*.44+a*Math.sin(upper*rad)-41)/(b+12))
    lower=Math.max(lower,-inward)
    if(Math.abs(lower-upper)<.1)lower=upper-.1
    const arm=chain(upper,clamp(lower,upper-140,upper+140))
    pose.limbs[i]=arm
    if(arm[1][1]>544)pose.limbs=move(pose,{part:i,at:arm[1],tip:true},[arm[1][0],544]).limbs
  })
  return pose
}
