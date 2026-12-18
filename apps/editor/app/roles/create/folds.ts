import { add, clamp, len, lerp, mul, perp, roots, sub, unit, type Figure, type Pt } from './figure'
import { limbCut } from './limb'
import { drape } from './costume'

type Fold={label:string;line:Pt[];bone:number}
const dot=([x,y]:Pt,[u,v]:Pt)=>x*u+y*v

// A panel is a tapered strip along a bone. Work in its own coordinates so a
// raised arm, narrower sleeve or tilted pelvis changes the guide itself.
function pattern(f:Figure){
  const guides:Fold[]=[]
  const panels:{bone:number;contains:(p:Pt)=>boolean}[]=[]
  function panel(bone:number,a:Pt,b:Pt,r:number,s:number){
    const v=sub(b,a), n=perp(unit(v)), length=len(v)
    panels.push({bone,contains:p=>{
      const q=sub(p,a),t=dot(q,v)/(length*length)
      return t>=0&&t<=1&&Math.abs(dot(q,n))<=r+t*(s-r)
    }})
    const at=([t,u]:Pt)=>add(lerp(a,b,t),mul(n,u*(r+t*(s-r))))
    return (label:string,start:Pt,control:Pt,end:Pt)=>{
      const x=at(start),y=at(control),z=at(end)
      const line=Array.from({length:9},(_,i)=>lerp(lerp(x,y,i/8),lerp(y,z,i/8),i/8))
      guides.push({bone,label,line})
    }
  }
  const d=f.dress,bases=roots(f)
  function limb(i:number){
    const pair=f.limbs[i], arm=i<2
    if(!pair||!arm&&[2,9,15].includes(d))return
    const a=bases[i]!,[b,c]=pair
    const {r,v,z,inside,depth,stop,sleeve}=limbCut(f,i,a,pair)
    const side=i%2?'右':'左'
    // Bare arms and palms obscure the shirt without accepting a fold.
    if(arm)panel(-1,lerp(b,c,stop-.03),lerp(b,c,1.16),7,9)
    if(sleeve||d===2||d===9){
      panel(-1,a,b,r,v)
      panel(-1,b,c,v,z)
      if(sleeve)panel(2+i*2,a,lerp(a,b,.55),r,r*1.2)(side+'短袖',[.86,.65],[.74,.11],[.52,-.4])
      return
    }
    const lower=panel(3+i*2,b,lerp(b,c,stop),v,z)
    const upper=panel(2+i*2,a,b,r,v)
    // Half-angle compression increases through a deep bend, past 90 degrees.
    upper(side+(arm?'肘弯':'膝弯'),[.92-.12*depth,.66*inside],[.86-depth*.16,.04*inside],[.61+.14*depth,-.43*inside])
    lower(side+(arm?'袖口':'裤脚'),[.78,-.58*inside],[.69,.08*inside],[.45+.11*depth,.44*inside])
  }
  // Back to front, in the same order as Ink. A skirt can cover a bent knee.
  limb(2);limb(3)
  const spine=sub(f.hip,f.neck),dir=unit(spine),w=f.waist*.4
  const wide=[0,10,11,13].includes(d)
  const {sweep:size,fall,lift,pull,turn:tilt}=drape(f)
  const torso=panel(0,lerp(f.neck,f.hip,.1),f.hip,f.shoulder*.41,w+(wide?12:0))
  for(const side of [-1,1]){
    const i=side===1?0:1
    if(!f.limbs[i])continue
    const drop=1-2*pull[i]!
    torso(side===1?'左腋下':'右腋下',[.28+.08*drop,.79*side],[.37,.6*side],[.51-.1*drop,.37*side])
  }
  const side=tilt>0?-1:1
  // Keep the jacket pockets and the wrapped sash clear.
  if([0,5,7].includes(d))torso('腰胯',[.89,.67*side],[.93-.04*Math.abs(tilt),.55*side],[.93,.12*side])
  else torso('腰胯',[.68,.81*side],[.73+.09*Math.abs(tilt),.55*side],[.77,.09*side])
  const reach=[8,27,74,12,39,118,10,82,92,21,13,15,60,15,14,109][d]!
  const height=d===2?(reach+len(spine)*.21)*lift-len(spine)*.21:d===9?reach:reach*size
  const width=w+([2,4,9].includes(d)?72:reach>30?23:3)*size
  const hem=panel(0,f.hip,add(add(f.hip,mul(dir,height)),mul(perp(dir),-fall*.75)),w,width)
  if(reach>20)for(const sign of [-1,1]){
    const drift=clamp(dir[0]*.5,-.23,.23)
    const rise=clamp(45/height,.32,.74)
    hem(d===2||d===9||d===15?'裙摆':'下摆',[.9-rise,.38*sign],[.9-rise*.5,.42*sign+drift*.5],[.9,.52*sign+drift])
  }
  limb(0);limb(1)
  panels.reverse()
  const hit=(p:Pt)=>{
    const bone=panels.find(item=>item.contains(p))?.bone
    return bone===-1?undefined:bone
  }
  return {hit,guides:guides.filter(g=>g.line.every(p=>hit(p)===g.bone))}
}

export function folds(f:Figure):Fold[]{return pattern(f).guides}

export function assist(f:Figure,line:Pt[]):Fold|null{
  if(!line.length)return null
  const {hit,guides}=pattern(f)
  const start=line[0]!,end=line[line.length-1]!,v=sub(end,start)
  const middle=line[Math.floor(line.length/2)]!,bone=hit(middle)
  if(bone===undefined||line.some(p=>hit(p)===undefined))return null
  const click=line.every(p=>len(sub(p,start))<5)
  let best:Fold|null=null,score=Infinity
  for(const g of guides){
    if(g.bone!==bone)continue
    const direction=unit(sub(g.line[8]!,g.line[0]!))
    const alignment=dot(direction,unit(v))
    const gap=Math.min(...g.line.map(p=>len(sub(p,middle))))
    const cost=gap+(click?0:12*(1-Math.abs(alignment)))
    if(cost>=score)continue
    score=cost
    best=alignment<0?{...g,line:g.line.slice().reverse()}:g
  }
  if(!best||click)return score<=22?best:null
  // Preserve direction, corner timing and the user's marks. A near miss is
  // corrected gently, a long expressive stroke keeps its original gesture.
  const target=best.line
  const amount=.43*clamp(1-score/40,0,1)*clamp(55/(len(v)||1),0,1)
  return {...best,line:line.map((p,i)=>{
    const t=8*i/(line.length-1),j=Math.min(7,Math.floor(t))
    return lerp(p,lerp(target[j]!,target[j+1]!,t-j),amount)
  })}
}
