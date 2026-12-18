import { bones, clamp, dot, len, lerp, perp, sub, unit, type Cut, type Figure, type Pt } from './figure'

// The artist draws across or alongside a moving body. Only the attachment
// frame is inferred. Keep the stroke's slant, bow and uneven ends.
export function design(f:Figure,line:Pt[]):Figure|null {
  const spine=sub(f.hip,f.neck), down=unit(spine), right:Pt=[down[1],-down[0]]
  const local:Pt[]=line.map(p=>{
    const v=sub(p,f.neck)
    return [2*dot(v,right)/f.shoulder,dot(v,down)/len(spine)]
  })
  const [x,y]=local[0]!, [u,v]=local.at(-1)!
  const span=Math.abs(x-u), height=Math.abs(y-v), level=(y+v)/2
  function keepStroke(key:keyof Cut,stroke:Pt[],reverse:boolean) {
    return {...f,lapel:key==='collar'?undefined:f.lapel,cut:{...f.cut,[key]:reverse?stroke.reverse():stroke}}
  }
  if(Math.min(x,u)<.14&&Math.max(x,u)>-.14&&span>.34&&height<span*.56){
    if(level>-.21&&level<.34&&span<2.4)return keepStroke('collar',local,x>u)
    if(level>.57&&level<2.55&&span>.88)return keepStroke('hem',local,x>u)
  }

  const start=line[0]!,end=line.at(-1)!,dir=unit(sub(end,start)),mid=lerp(start,end,.5)
  let nearest=Infinity, cuff:Figure|null=null
  bones(f).forEach(([a,b],i)=>{
    if(i<2)return
    const bone=sub(b,a), axis=unit(bone), normal=perp(axis), length=len(bone)
    if(length<2||Math.abs(dot(dir,axis))>.77)return
    const t=dot(sub(mid,a),axis)/length, d=dot(sub(mid,a),normal)
    const j=Math.floor((i-2)/2), w=j<2?8:12
    if(t<-.09||t>1.12||Math.abs(d)>Math.min(34,w+len(sub(end,start))*.31))return
    const gap=len(sub(mid,lerp(a,b,clamp(t,0,1))))
    const l=dot(sub(start,a),normal), r=dot(sub(end,a),normal)
    if(gap>=nearest||Math.min(l,r)>2||Math.max(l,r)<-2||Math.abs(r-l)<w)return
    nearest=gap
    const scale=Math.max(1,2*w/Math.abs(r-l))
    const edge:Pt[]=line.map(p=>[i%2+dot(sub(p,a),axis)/length,dot(sub(p,a),normal)*scale])
    cuff=keepStroke(('cuff'+j) as keyof Cut,edge,l>r)
  })
  if(x*u>0&&Math.abs((x+u)/2)>.45&&Math.abs((x+u)/2)<3&&height>.32&&
      Math.min(y,v)<1.16&&Math.max(y,v)>.35&&height*3>span&&(!cuff||height>.62)){
    return keepStroke(x<0?'left':'right',local,y>v)
  }
  return cuff
}
