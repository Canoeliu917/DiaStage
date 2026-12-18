import { add, clamp, cordPoints, dot, drawCord, extendCord, grasp, headCenter, len, lerp, mul, sub, tension, unit, type Anchor, type Figure, type Pt } from './figure'
import { respond } from './response'

function snap(f:Figure,p:Pt):Anchor|undefined {
  const hands=[0,1].filter(i=>f.limbs[i]).map(i=>({i,d:len(sub(p,grasp(f,i)))})).sort((a,b)=>a.d-b.d)
  if(hands[0]&&hands[0].d<=25)return {kind:'hand',index:hands[0].i}
  let best=15, anchor:Anchor|undefined
  for(const index of f.sceneInk||[]){
    const stroke=f.scene![index]!
    for(let i=1;i<stroke.length;i++){
      const a=stroke[i-1]!,b=stroke[i]!,v=sub(b,a)
      const point=lerp(a,b,clamp(dot(sub(p,a),v)/(dot(v,v)||1),0,1))
      const d=len(sub(p,point))
      if(d<best){best=d;anchor={kind:'prop',index,point}}
    }
  }
  return anchor
}

// Let a caught strand settle under gravity. A nearly vertical strand bows
// clear of the sleeve, and an existing pin supports the first span.
function hang(f:Figure,end:Pt):Figure {
  const path=cordPoints(f)
  const k=f.pin?Math.round(f.pin[0]*(path.length-1)):0
  const line=path.slice(0,k+1), from=line[k]!
  const [dx,dy]=sub(end,from), n=Math.max(10,Math.ceil(Math.hypot(dx,dy)/4))
  const bow=Math.abs(dy)*Math.max(0,.42-Math.abs(dx)/(Math.abs(dy)||1)*.46)
  const sag=Math.min(44,Math.abs(dx)*.17+Math.abs(dy)*.04)
  for(let i=1;i<=n;i++){
    const t=i/n
    line.push(add(lerp(from,end,t),mul([dx<0?-bow:bow,sag],4*t*(1-t))))
  }
  return drawCord(f,line,k)
}

export function lead(before:Figure,points:Pt[],finish:boolean):Figure {
  const p=points.at(-1)!, anchor=snap(before,p)
  const axis=sub(p,headCenter(before))
  const hand=anchor?.kind==='hand'?anchor.index:undefined
  const strength=anchor?(hand===undefined?.54:.36):finish?0:Math.min(.48,len(sub(p,points[0]!))/260)
  const posed=respond(before,mul(unit(axis),strength),hand)
  const f={...posed,anchor}
  if(anchor)return hang(f,anchor.kind==='prop'?anchor.point:grasp(f,anchor.index))
  if(before.anchor)return hang(f,p)
  // While the hand is moving, the first span follows the head. Keep the
  // artist's free curve and exact endpoint when the pull subsides.
  return extendCord(f,points)
}

export function tug(f:Figure,index:number,delta:Pt,action:number) {
  if(action!==0||!len(delta))return tension(f,index,delta,action)
  const path=cordPoints(f), p=add(path[index]!,delta)
  const strength=Math.min(1,len(delta)/96)
  const force=(from:Pt)=>mul(unit(sub(p,from)),strength)
  const hand=f.anchor?.kind==='hand'?f.anchor.index:undefined
  const stay=f.pin?Math.round(f.pin[0]*(path.length-1)):0
  const posed=respond(f,stay&&index>=stay?[0,0]:force(path[0]!),hand,
    index<=stay?[0,0]:force(path.at(-1)!))
  return tension(posed,index,sub(p,cordPoints(posed)[index]!),action)
}
