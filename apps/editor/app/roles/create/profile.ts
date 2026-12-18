import { clamp, type Pt } from './figure'

// A stroke only specifies three proportions of the G20 pattern. It never replaces the material.
const outline:Pt[]=[[0,0],[-13,-18],[-23,-38],[-27,-58],[-24,-78],[-16,-92],[-3,-99],
  [11,-94],[22,-82],[30,-63],[32,-45],[25,-25],[14,-8],[0,0]]
function breadth(line:Pt[],level:number){
  const xs=[]
  for(let j=1;j<=line.length;j++){
    const [x,y]=line[j-1]!,[u,v]=line[j%line.length]!
    if((y>level)!==(v>level))xs.push(x+(u-x)*(level-y)/(v-y))
  }
  return xs.length<2?0:Math.max(...xs)-Math.min(...xs)
}

export function profile(lines:Pt[][]){
  const [contour,...spins]=lines
  let h=1,lower=1,upper=1
  if(contour){
    let height=0
    for(const [,y] of contour)height=Math.max(height,-y)
    if(height>=32){
      h=clamp(height/99,.92,1.08)
      const ratio=(y:number)=>{
        const width=breadth(contour,-height*y)
        return width<5?1:clamp(width/breadth(outline,-99*y),.88,1.12)
      }
      lower=(ratio(.25)+ratio(.38))/2
      upper=(ratio(.62)+ratio(.79))/2
    }
  }
  // The stroke's height selects the coils. Its direction and bow bend only those fibres.
  const turns=spins.map(line=>{
    const [x,y]=line[0]!,[u,v]=line[line.length-1]!,mid=line[Math.floor(line.length/2)]![1]
    return {level:clamp((y+v+2*mid)/4,-92,-8),tilt:clamp((u-x)*.004+(v-y)*.002,-.34,.34),
      bend:clamp((mid-(y+v)/2)*.44,-7,7)}
  })
  function map([x,y]:Pt):Pt {
    const t=clamp(-y/100,0,1)
    const w=lower+(upper-lower)*clamp((t-.32)/.38,0,1)
    const core=Math.sin(t*Math.PI)*Math.max(0,1-x*x/1156)
    let lift=0
    for(const {level,tilt,bend} of turns)lift+=(tilt*x+bend)*Math.exp(-(((y-level)/23)**2))
    return [x*w,y*h+clamp(lift,-10,10)*core]
  }
  return {map,guide:outline.map(map)}
}
export function contour(top:number,base:number):Pt[][]{
  return [outline.map(([x,y])=>[x*(base+(top-base)*clamp((-y-32)/38,0,1)),y])]
}
