// All coordinates live in the original scene, before shot scaling and mirroring.
const NS = 'http://www.w3.org/2000/svg'
const rad = Math.PI / 180
const add = ([x,y],[u,v]) => [x+u,y+v]
const sub = ([x,y],[u,v]) => [x-u,y-v]
const scale = ([x,y],a) => [x*a,y*a]
const dot = ([x,y],[u,v]) => x*u+y*v
const dist = (a,b) => Math.hypot(...sub(a,b))
const unit = a => scale(a, 1/(Math.hypot(...a)||1))
const normal = ([x,y]) => [-y,x]
const clamp = n => Math.max(0,Math.min(1,n))
const dec = n => Math.round(n*100)/100
const xy = a => a.map(dec).join(' ')
const mix = (a,b,t) => add(a,scale(sub(b,a),t))
const rot = ([x,y],a) => [x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]
const angle = ([x,y]) => Math.atan2(y,x)
const shift = v => 'translate('+xy(v)+')'
const turn = (deg,centre) => 'rotate('+dec(deg)+' '+xy(centre)+')'

function set(el,attrs) {
  for(const key in attrs) el.setAttribute(key,attrs[key])
  return el
}
function node(parent,tag,attrs) {
  const el = document.createElementNS(NS,tag)
  parent.appendChild(el)
  return set(el,attrs)
}
function stroke(parent,col,w,attrs={}) {
  return node(parent,'path',{stroke:col,'stroke-width':w,fill:'none',...attrs})
}
function movement([x,y,deg=0,cx=0,cy=0,arc=0],t) {
  const v=[x*t,y*t-arc*4*t*(1-t)],c=[cx,cy]
  return {
    transform:shift(v)+turn(deg*t,c),
    map:p => add(add(c,v),rot(sub(p,c),deg*t*rad))
  }
}

// The pen strokes of each sleeve stay on their own bone. The second contour
// crosses the joint, so its control points share the elbow's motion.
function bone(p,q,a,b) {
  const theta=angle(sub(b,a))-angle(sub(q,p))
  const ratio=dist(a,b)/dist(p,q)
  return {
    transform:shift(a)+turn(theta/rad,[0,0])+'scale('+ratio+')'+shift(scale(p,-1)),
    map:v=>add(a,scale(rot(sub(v,p),theta),ratio))
  }
}
// Draw nib pressure in local coordinates once. The ink travels with the
// original drawing, even where the wrist or a seam bends on each frame.
function press(el,back=false) {
  const ink=el.getAttribute('stroke'),w=Number(el.getAttribute('stroke-width'))
  if(ink!=='#12100f'||w<.45||Object.keys(el.dataset).length||el.hasAttribute('transform'))return
  const src=el.getAttribute('d')
  if(!src||/[a-zAST]/.test(src))return
  let p,start,marks='',count=0
  const loose=back&&el.getAttribute('fill')==='none'
  const d=src.replace(/([MLQCHVZ])([^MLQCHVZ]*)/g,(raw,cmd,args)=>{
    const a=p
    if(cmd==='Z'){p=start;return loose?'L'+xy(start):raw}
    const v=(args.match(/-?\d*\.?\d+/g)||[]).map(Number)
    p=cmd==='V'?[a[0],v[0]]:cmd==='H'?[v[0],a[1]]:v.slice(-2)
    if(cmd==='M'){start=p;return raw}
    const curve=cmd==='Q'||cmd==='C'
    if(v.length>(curve?(cmd==='Q'?4:6):2))return raw
    const len=dist(a,p)
    if(len<(back?21:10))return raw
    // Settle into a low corner and lift along the tangent. An occasional
    // second pass leaves a sliver of paper between the two edges.
    const low=p[1]>a[1],foot=low?p:a
    const guide=curve?(low?v.slice(-4,-2):v.slice(0,2)):(low?a:p)
    const r=dist(foot,guide)
    if(r<2)return raw
    const along=unit(sub(guide,foot)),side=normal(along)
    const at=(t,s)=>xy(add(add(foot,scale(along,t)),scale(side,s)))
    const seed=Math.abs(Math.round(a[0]+a[1]*3+p[0]*5+p[1]))
    const width=w*(1.25+.19*(seed%4)),reach=Math.min(back?35:18,r*(curve?.4:.64))
    if(count++<(back?6:4)) {
      marks+='M'+at(-.4,-.45*w)+'Q'+at(.18*reach,-width)+' '+at(reach,0)+'Q'+at(.15*reach,width*1.5)+' '+at(-.4,.65*w)+'Z'
      if(!curve&&len>28&&seed%3===0)
        marks+='M'+at(-1.6,1.6*w)+'Q'+at(reach*.4,2.6*w)+' '+at(reach*1.32,.38*w)+'L'+at(reach*.21,1.16*w)+'Z'
    }
    if(!loose||curve)return raw
    // Break only the long rear construction strokes, retaining endpoints.
    const drift=(seed%2?1:-1)*Math.min(2.1,len*.031)
    const line=(t,s)=>xy(add(mix(a,p,t),scale(side,s*drift)))
    if(len>38&&seed%3!==1) {
      const t=.37+(seed%7)*.055
      return 'Q'+line(t*.48,1)+' '+line(t,.48)+'M'+line(t+.07,.26)+'Q'+line(.87,-.46)+' '+xy(p)
    }
    return 'Q'+line(.46,1)+' '+xy(p)
  })
  set(el,{'data-pen':'','stroke-width':dec(w*(back?1.12:1.27))})
  if(loose)set(el,{d})
  if(!marks)return
  const nib=set(document.createElementNS(NS,'path'),{d:marks,stroke:'none',fill:ink,'pointer-events':'none','data-nib':''})
  el.after(nib)
  return nib
}
function penScene(root) {
  for(const el of root.querySelectorAll('path[stroke="#12100f"]:not([data-pen])')) {
    if(el.closest('[data-thread],[data-head],[data-nod],[data-stage="S14"] [data-piece]'))continue
    press(el,!!el.closest('[data-space]'))
  }
}
function controlPath(el) {
  const mark=press(el),sweep=mark&&controlPath(mark)
  const src=el.getAttribute('d')
  const points=[]
  let lastY=0
  const expanded=src.replace(/([MLQCHZ])([^MLQCHZ]*)/g,(_,cmd,s)=>{
    const vs=(s.match(/-?\d*\.?\d+/g)||[]).map(Number)
    if(cmd==='H') { vs.push(lastY); cmd='L' }
    if(vs.length) lastY=vs[vs.length-1]
    return cmd+vs.join(' ')
  })
  const pattern=expanded.replace(/(-?\d*\.?\d+) (-?\d*\.?\d+)/g,(_,x,y)=>{
    points.push([Number(x),Number(y)]); return '@'
  })
  return fn=>{
    let i=0
    el.setAttribute('d',fn ? pattern.replace(/@/g,()=>xy(fn(points[i++]))) : src)
    if(sweep)sweep(fn)
  }
}
// Solve each pair of bones on the side of the original drawn joint.
// Both the upper and lower strokes share exactly the same elbow or knee.
function hinge(start,joint,end) {
  const a=dist(start,joint), b=dist(joint,end)
  const side=Math.sign(dot(normal(sub(end,start)),sub(joint,start)))||1
  return {
    start,end,reach:a+b,fold:Math.abs(a-b),
    solve(p,q) {
      const v=unit(sub(q,p)),r=Math.max(.001,dist(p,q))
      const along=Math.min(a,Math.max(-a,(a*a-b*b+r*r)/(2*r)))
      const height=side*Math.sqrt(Math.max(0,a*a-along*along))
      const mid=add(p,add(scale(v,along),scale(normal(v),height)))
      const first=bone(start,joint,p,mid),second=bone(joint,end,mid,q)
      const axis=unit(sub(end,start))
      return {first,second,mid,map:x=>{
        const w=clamp(.5+dot(sub(x,joint),axis)/10)
        return w===0?first.map(x):w===1?second.map(x):mix(first.map(x),second.map(x),w)
      }}
    }
  }
}
function armRig(g,cfg,upper) {
  const key=upper.dataset.upper,hand=cfg.hands[key.charCodeAt(0)-97]
  const [sx,sy,ex,ey,x,y,z]=cfg.arms[key]
  const local=p=>scale(sub(p,[x,y]),1/z)
  const limb=hinge([sx,sy],[ex,ey],local(hand))
  const lower=g.querySelector('[data-lower="'+key+'"]')
  const palm=g.querySelector('[data-hand="'+key+'"]')
  const seam=Array.from(g.querySelectorAll('[data-seam="'+key+'"] path'),controlPath)
  return {
    ...limb,key,local,
    draw(start,end,target,t) {
      const joint=limb.solve(start,end)
      set(upper,{transform:joint.first.transform})
      set(lower,{transform:joint.second.transform})
      const palmAngle=angle(sub(end,joint.mid))-angle(sub(limb.end,[ex,ey]))
      set(palm,{transform:shift(target)+turn(palmAngle/rad,[0,0])+shift(scale(hand,-1))})
      for(const draw of seam)draw(t?joint.map:null)
    }
  }
}
function ramp(t,start,end) {
  const x=clamp((t-start)/(end-start))
  return x*x*(3-2*x)
}
// Gaze, spine, knee flexion. The partner can react before the line arrives,
// while all hand constraints and planted feet are solved afterwards.
function acting(cfg,key,t) {
  const other=key>='c'||key==='b'&&!Object.keys(cfg.arms).length
  const intent=cfg.acting?.[other?1:0]
  const see=ramp(t,0,.22),step=ramp(t,.11,.5),late=ramp(t,.48,.89),settle=ramp(t,.75,1)
  switch(intent) {
    case '避': return [-18*see+22*late,-9*step+7*late,3*step-3*settle]
    case '逃': return [6*see-24*step,-11*ramp(t,.18,.66),-2*step+4*late]
    case '藏': return [16*see-28*late,5*step-9*late,6*step-4*settle]
    case '盼': return [-12*see+16*late,6*step-3*settle,-3*step+2*late]
    case '迷': return [11*see-6*late,8*ramp(t,.17,.8),-1.8*late]
    case '抗': return [8*step-11*settle,-6*step,3.4*step]
    case '让': return [6*step-12*late,-5*late,1.2*step+2*late]
    case '停': return [7*see-12*step,4*step-6*late,1.8*step-1.5*settle]
    case '探': return [10*see-7*late,5*step-2*settle,1.5*step]
    case '应': return [9*ramp(t,.24,.53)-12*settle,4.5*late,2*(step-late)]
    case '领': return [-7*see+9*step,3*step-7*late,2*(see-step)]
    case '托': return [5*step-7*late,3*step-5*late,2.8*step-3*late]
    default: return [0,0,0]
  }
}
function stance(g,cfg,body) {
  const [hip,k1,f1,k2,f2]=JSON.parse(body.dataset.stance)
  const children=Array.from(body.children)
  const feet=children.filter(e=>e.tagName==='g'&&e.hasAttribute('transform'))
  const arms=Array.from(body.querySelectorAll('[data-upper]'),el=>armRig(g,cfg,el))
  const legs=feet.map((foot,i)=>{
    const lines=children.slice(i?children.indexOf(feet[0])+1:0,children.indexOf(foot)).filter(e=>e.tagName==='path')
    const joint=i?k2:k1,sole=i?f2:f1
    const origin=lines[0]?.getPointAtLength(0)
    const start=origin?[origin.x,origin.y]:hip
    return {...hinge(start,joint,sole),foot,origin:foot.getAttribute('transform'),lines:lines.map(controlPath)}
  })
  const coat=children.slice(children.indexOf(feet[1])+1).filter(e=>e.tagName==='path').map(controlPath)
  const head=body.querySelector('[data-nod]')
  const neck=head?.dataset.nod.split(' ').map(Number)
  const toward=Math.sign(arms[0].end[0]+arms[1].end[0]-hip[0]*2)||1
  const seated=Math.abs(hip[1]-Math.min(k1[1],k2[1]))<17
  const grain=unit(sub(hip,neck)),across=normal(grain)
  return (hands,t,beat)=>{
    if(g.dataset.stage==='P07'){
      const step=ramp(t,.41,.84),lift=Math.sin(Math.PI*ramp(t,.03,.6))
      const delta=[8*step+2*lift,20*step-3*lift]
      legs[1].target=add(f2,delta)
      set(legs[1].foot,{transform:shift(delta)+legs[1].origin})
      const spread=ramp(t,.74,1)
      set(g.querySelector('[data-ripple]'),{opacity:spread,d:'M210 175c'+[-24*spread,-3,-27*spread,5,1,5]+'s'+[30*spread,-6,2,-5]})
    }
    const goals=arms.map(a=>a.local(hands[a.key]))
    const pulls=arms.map((a,i)=>sub(goals[i],a.end))
    const force=add(pulls[0],pulls[1]),effort=clamp(Math.hypot(...force)/12)
    const response=clamp(t*1.2)*t,press=Math.sin(Math.PI*t)
    const support=seated?.25:1
    // Settle into the planted leg before taking up the load. A hand on a
    // fixed prop stays there, so the elbow must compensate for the turn.
    let offset=[support*(force[0]*.18+toward*(press*.92+response*.56)),
      support*((1.25+effort)*press+response*.9+.2*force[1])]
    let lean=(force[0]*.34+toward*(1.85*response+1.7*press)+beat*.33)*rad
    const [gaze,turnIn,lower]=acting(cfg,arms[0].key,t)
    lean+=toward*turnIn*rad
    offset[1]+=lower*support
    const shoulder=p=>add(add(hip,offset),rot(sub(p,hip),lean))
    // Project the pelvis and shoulder girdle back into all four reach
    // limits. Lean first, then transfer weight. The soles never translate.
    for(let pass=0;pass<55;pass++){
      let err=0
      for(let i=0;i<arms.length;i++){
        const arm=arms[i],s=shoulder(arm.start),dir=unit(sub(goals[i],s))
        const d=dist(s,goals[i]),extra=d-Math.min(arm.reach,Math.max(arm.fold,d))
        if(Math.abs(extra)<=.001)continue
        const moment=dot(normal(sub(s,add(hip,offset))),dir)
        const delta=extra/(1+moment*moment/430)
        lean+=moment*delta/430
        offset=add(offset,scale(dir,delta))
        err+=Math.abs(extra)
      }
      for(const leg of legs){
        const p=add(leg.start,offset),excess=dist(p,leg.target||leg.end)-leg.reach
        if(excess<=.001)continue
        offset=add(offset,scale(unit(sub(leg.target||leg.end,p)),excess))
        err+=excess
      }
      if(err<.01)break
    }
    for(const leg of legs) {
      const chain=leg.solve(add(leg.start,offset),leg.target||leg.end)
      for(const draw of leg.lines)draw(t?chain.map:null)
    }
    const spine=shift(offset)+turn(lean/rad,hip)
    // Keep the collar on the shoulders. Only the loose ends of the cloth
    // trail the shift of weight, then overshoot as the actor comes to rest.
    const drift=(.8+effort)*Math.sin(t*Math.PI*2)*press*(seated?.32:1)
    const cloth=p=>{
      const edge=dot(sub(p,hip),across)
      const loose=clamp(1+dot(sub(p,hip),grain)/34)**2*clamp(Math.abs(edge)/14)
      const billow=(toward*1.55+.08*force[0])*drift+.085*press*edge
      return shoulder(add(p,scale(sub(scale(across,billow),scale(grain,.75*Math.abs(drift))),loose)))
    }
    for(const draw of coat)draw(t?cloth:null)
    if(head)set(head,{transform:spine+turn(toward*(gaze+1.9*press-2.3*response)+.22*force[1]-lean/rad*.3,neck)})
    arms.forEach((arm,i)=>arm.draw(shoulder(arm.start),goals[i],hands[arm.key],t))
  }
}
// Hand-drawn plates share a single ink stroke across several joints.
// Bind the original points to a weighted spine and a local wrist, with a
// smooth transition at the elbow. Never move a shoe or the floor plane.
function continuousFigure(group,keys,cfg,head,sole,draws) {
  const neck=head.dataset.nod.split(' ').map(Number)
  const support=[neck[0]+(neck[0]<170?-9:10),neck[1]+(sole-neck[1])*.49]
  const rest=keys.map(k=>cfg.hands[k.charCodeAt(0)-97])
  const side=neck[0]<170?1:-1
  const sit=group.dataset.stage==='S10'
  return (hands,t,beat)=>{
    const pulls=keys.map((k,i)=>sub(hands[k],rest[i]))
    const force=scale(pulls.reduce(add,[0,0]),1/keys.length)
    const turnIn=side*Math.sin(t*Math.PI)
    const [gaze,sway,lower]=acting(cfg,keys[0],t)
    const torsion=(side*sway+.32*force[0]+1.8*turnIn+beat*.35)*rad
    const lean=p=>{
      const f=clamp((sole-7-p[1])/(sole-7-support[1]))
      const s=clamp((support[1]+5-p[1])/23)
      const q=add(support,rot(sub(p,support),s*torsion))
      return add(q,scale([force[0]*(sit?.08:.26)+.5*turnIn,force[1]*.18+Math.abs(turnIn)*1.6+(sit?.2:1)*lower],f))
    }
    const correct=keys.map((k,i)=>sub(hands[k],lean(rest[i])))
    const pose=p=>{
      let sum=0,delta=[0,0]
      for(let i=0;i<keys.length;i++){
        const d=dist(p,rest[i]),w=clamp((dist(neck,rest[i])*.85+8-d)/Math.max(1,dist(neck,rest[i])*.85))
        const share=w*w*(3-2*w)/(d*d+.01)
        sum+=share;delta=add(delta,scale(correct[i],share))
      }
      const reach=Math.min(...rest.map(h=>dist(h,p)))
      const fall=clamp((52-reach)/43)
      const seam=clamp(1-Math.abs(p[1]-support[1])/21)*clamp((reach-12)/24)*clamp(Math.abs(p[0]-support[0])/18)
      const hem=seam*turnIn*Math.sin(t*2*Math.PI)*(sit?.7:2.2)
      return add(add(lean(p),[-hem,-Math.abs(hem)*.45]),scale(delta,fall*fall*(3-2*fall)/(sum||1)))
    }
    for(const draw of draws)draw(t?pose:null)
    set(head,{transform:shift(sub(pose(neck),neck))+turn(side*gaze+torsion/rad*.68+turnIn*3+force[1]*.36,neck)})
  }
}
function bodyMotion(g,cfg) {
  const rigs=Array.from(g.querySelectorAll('[data-stance]'),el=>stance(g,cfg,el))
  const figures=Array.from(g.querySelectorAll(':scope > [data-role][data-bend]'))
  figures.forEach((el,i)=>{
    const feet=el.getAttribute('data-feet')?.split(' ').map(Number)
    rigs.push(continuousFigure(g,figures.length===1?['a','b']:i&&g.dataset.stage==='E05'?['b','c']:['ab'[i]],cfg,el.querySelector('[data-nod]'),
      feet?Math.min(feet[1],feet[3]):174,Array.from(el.querySelectorAll(':scope > path'),controlPath)))
  })
  if(g.dataset.stage==='E18')rigs.push(continuousFigure(g,['c'],cfg,g.querySelector(':scope > [data-nod]'),
    177,Array.from(g.querySelectorAll(':scope > path:not([data-tether])'),controlPath)))
  if(g.dataset.stage==='G17')rigs.push(continuousFigure(g,['c','d'],cfg,g.querySelector(':scope > [data-nod]'),
    179,Array.from(g.querySelectorAll(':scope > path'),controlPath)))
  return (hands,t,beat)=>rigs.forEach(draw=>draw(hands,t,beat))
}

// Suspended, travelling and taut sections share the same wool, not the same tension.
function span(a,b,drop,style,t,beat) {
  const d=dist(a,b),u=unit(sub(b,a)),n=normal(u)
  const height=Math.min(Math.abs(drop),d*.78)*Math.sign(drop)*(1-.8*t)
  const slack=[0,height*1.33]
  let p=add(mix(a,b,.26),slack),q=add(mix(a,b,.74),slack)
  const blend=1-ramp(Math.abs(u[0]),.25,.56)
  if(blend>0) {
    const bow=scale(n,Math.min(6,Math.abs(height)*.68))
    p=mix(p,add(mix(a,b,.32),bow),blend)
    q=mix(q,add(mix(a,b,.7),scale(bow,.74)),blend)
  }
  if(style==='^') {
    const air=scale(n,Math.min(17,d*.23)*(1-.58*t))
    p=add(p,air)
    q=sub(q,air)
  }
  const tremor=scale(n,beat*Math.min(3.8,d*.05,Math.abs(drop)*.5))
  return 'C'+xy(add(p,tremor))+' '+xy(sub(q,tremor))+' '+xy(b)
}
function drawRoute(route,pts,props,t,beat) {
  let d=''
  for(const line of route) {
    let last,drop,style
    for(const token of line) {
      if(!token)continue
      const key=token[0]
      if(!token.includes(',')&&!pts[key]) {
        drop=parseFloat(token);style=token.slice(-1);continue
      }
      const pos=pts[key]||(props[key] ? props[key].map(token.slice(1).split(',').map(Number)) : token.split(',').map(Number))
      d+=last?span(last,pos,drop,style,t,beat):'M'+xy(pos)
      last=pos
    }
  }
  return {d}
}
function pile(path,w,home) {
  // Tapered fibres. Their direction follows the yarn's local tangent.
  let hairs='',twists=''
  const length=path.getTotalLength()
  const point=s=>{const v=path.getPointAtLength(s);return [v.x,v.y]}
  for(let i=1,step=0;i<length-.8;i+=home?4:1.76,step++) {
    const p=point(i),v=unit(sub(point(i+.65),point(i-.65))),n=normal(v)
    const sign=step%2?-1:1
    const n1=scale(n,w*sign)
    const base=add(p,scale(n1,.28))
    const h=.34+.56*(.5+.5*Math.sin(13.68*step))
    const tip=add(add(base,scale(n1,h)),scale(v,-.7-.46*Math.sin(step*3.34)))
    hairs+='M'+xy(base)+'Q'+xy(add(p,scale(n1,h+.2)))+' '+xy(tip)
    twists+='M'+xy(add(p,scale(n,w*.38)))+'l'+xy(sub(scale(v,1.18),scale(n,w*.76)))
  }
  return [hairs,twists]
}
function textile(layer,cfg,live,w=1.76) {
  const base=stroke(layer,'#99080e',w)
  const nap=stroke(layer,'#b70b0e',.19,{opacity:'.73'})
  const core=stroke(layer,'#b70b0e',w*.78)
  const silk=stroke(layer,'#ff9882',.31,{opacity:.57})
  const accent=stroke(layer,'#ee3c37',w*.17,{opacity:.6})
  const hit=live?stroke(layer,'transparent',32,{'vector-effect':'non-scaling-stroke','data-pull':'','pointer-events':'stroke',style:'touch-action:none;cursor:grab;outline:none;stroke:transparent'}):null
  const home=cfg.kind==='双人舞'
  return ({d,extra=''})=>{
    set(base,{d});set(core,{d});set(accent,{d})
    const [hairs,twists]=pile(base,w,home)
    set(silk,{d:twists});set(nap,{d:hairs})
    if(hit)set(hit,{d:d+extra})
  }
}

function curtain(g,layer) {
  const cloth=g.querySelector('[data-piece="C"]')
  const outer=stroke(cloth,'#161311',1.1,{fill:'white'})
  const pleats=stroke(cloth,'#252222',.6)
  const lining=stroke(cloth,'none',0,{fill:'#171413'})
  const wheel=node(layer,'g',{'data-wheel':''})
  node(wheel,'circle',{cx:208,cy:46,r:4.6,stroke:'#141110',fill:'white','stroke-width':1.2})
  stroke(wheel,'#201e1b',1,{d:'M204 46h8M208 42v8'})
  return (h,t,beat)=>{
    const x=208-8*t,y=128-21*t,corner=[x,y],middle=[168-5*t,122-11*t]
    const hem='C'+xy([145,131-6*t])+' '+xy(middle)+' '+xy(corner)
    set(outer,{d:'M'+xy(h.b)+hem+'Q'+xy([191-3*t,89-8*t])+' 204 49L130 53Q143 104 '+xy(h.b)+'Z'})
    let seams=''
    for(let i=0;i<7;++i){
      const u=(i+1)/8,tx=130+74*u,ty=53-4*u
      const length=14+Math.sin(i*8.2)*7
      seams+='M'+xy([tx,ty+2])+'q'+xy([1+4*Math.sin(i),length*.4])+' '+xy([2-u*4-t*4,length+t*12])
      const bottom=[130+(x-130)*u, h.b[1]+(y-h.b[1])*u-7*Math.sin(u*Math.PI)]
      if(i%2===0)seams+='M'+xy(bottom)+'q'+xy([2+6*u,-5-t*6])+' '+xy([3+3*u,-14-t*12])
    }
    set(pleats,{d:seams})
    set(lining,{d:'M195 51L203 50Q'+xy([191-4*t,82])+' '+xy([x-4,y-5])+'Q'+xy([x-16,y-28])+' 195 51M'+xy(h.b)+'l14 -11 -7 7Z'})
    set(wheel,{transform:turn(280*t,[208,46])})
    const d='M'+xy(h.b)+hem+'Q'+xy([x-1+beat,81-7*t])+' 204 46A4 4 0 0 1 212 46Q'+xy([215+5*t,49+8*t])+' '+xy(h.c)
    return {d}
  }
}
// Keep the mouthpiece and the grip on the same rigid horn as the speaker leans.
function alignHorn(g,act,hands,motion,t,beat) {
  const sea=g.dataset.stage==='P18'
  const neck=g.querySelector(sea?'[data-part="P18a"] [data-nod]':'[data-part="E11b"] [data-nod]')
  const mouth=sea?[135,63]:[231,43]
  const offset=sea?[0,0]:[33.4,7],size=sea?1:.84
  const local=scale(sub(mouth,offset),1/size)
  const rest=motion.map(mouth),handle=motion.map(sea?[145,84]:[179,66])
  let delta=[0,0]
  for(let i=0;i<4;i++){
    hands[sea?'b':'d']=add(handle,delta)
    act(hands,sea&&!t?.00001:t,beat)
    const m=neck.transform.baseVal.consolidate().matrix
    const point=new DOMPoint(...local).matrixTransform(m)
    delta=sub(add(offset,scale([point.x,point.y],size)),rest)
  }
  return {map:p=>add(motion.map(p),delta),transform:shift(delta)+motion.transform}
}
function broadcast(layer) {
  const wave=stroke(layer,'#c60714',1.55)
  const trace=stroke(layer,'#ed3c38',.6)
  const accents=stroke(layer,'#b70b0e',1.12)
  return (h,props,t,beat)=>{
    const lip=props.A.map([143,42]),ear=h.b
    const dx=dist(ear,lip),u=unit(sub(ear,lip)),n=normal(u)
    const at=(x,y)=>xy(add(lip,add(scale(u,x*dx),scale(n,y))))
    const amp=6+beat*5+t*2.5
    const voice=(f,a)=>'M'+at(0,0)+'C'+at(.1,a*.2)+' '+at(.21,-a*1.5)+' '+at(.42+f,0)+
      'S'+at(.67+f,a*1.68)+' '+at(.8+f,0)+'Q'+at(.94,-a*.55)+' '+at(1,0)
    const d=voice(-.075+Math.sin(t*9)*.08,amp)
    set(wave,{d,opacity:.6+.35*t})
    set(trace,{d:voice(-.04+Math.sin(t*9-.8)*.1,amp*.72),opacity:.72})
    let rings=''
    for(let i=0;i<3;i++){
      const f=(t*1.85+i/3)%1,a=(3+7*f)*(.6+beat*.7)
      rings+='M'+at(f*.74+.05,-a)+'Q'+at(f*.74+.23,0)+' '+at(f*.74+.06,a)
    }
    set(accents,{d:rings,opacity:.32+.6*beat+.42*t})
    const cable='M'+xy(h.d)+'C'+xy(props.A.map([173,57]))+' '+xy(props.A.map([156,57]))+' '+xy(lip)
    return {d:cable+d,extra:rings}
  }
}
function frame(g,layer) {
  const eye=node(layer,'g',{})
  node(eye,'circle',{cx:205,cy:88,r:3.6,stroke:'#100e0f',fill:'white','stroke-width':1.35})
  return (h,props,t,beat)=>{
    const point=props.A.map([205,88])
    set(eye,{transform:props.A.transform})
    const d='M'+xy(h.b)+span(h.b,point,10,'',t,beat)+span(point,h.c,3,'',t,beat)+span(h.c,h.d,2,'',t,beat)
    return {d}
  }
}


// G20. Both the plate and the front page use these original ink contours.
// The wrist leads. The shoulder follows, the supporting foot changes last.
function dancers(g) {
  const skirt=g.querySelector('[data-role="c"]')
  const coat=g.querySelector('[data-role="e"]')
  // The paper original shows both pointe shoes on a single contour.
  // Keep the ink above the hem, and give each foot its own support phase.
  function contours(body,omit,neck) {
    const paths=Array.from(body.querySelectorAll(':scope > path'),(el,i)=>{
      const d=el.getAttribute('d').split('M').slice(1)
      if(body===skirt&&i===0)d[1]=d[1].replace(/C110 102.*155 87/,'M155 87')
      if(omit[i])set(el,{d:d.filter((_,n)=>!omit[i].includes(n)).map(p=>'M'+p).join('')})
      return controlPath(el)
    })
    const head=body.querySelector('[data-head]')
    return (fn,nod)=>{
      paths.forEach(draw=>draw(fn))
      set(head,{transform:shift(sub(fn(neck),neck))+turn(nod,neck)})
    }
  }
  const her=contours(skirt,[[4,5],[5,6,7,8,9,10],[0,1,2]],[131,47])
  const him=contours(coat,[],[267,48])
  const legs=node(skirt,'g',{'data-step':''})
  skirt.prepend(legs)
  const shoes=[0,1].map(i=>{
    const line=stroke(legs,'#12100f',i?1.31:1)
    const ink=stroke(legs,'none',0,{fill:'#12100f'})
    const limb=hinge([0,0],[36,0],[36,37])
    return (hip,toe,rise)=>{
      const ankle=add(toe,[-2-rise*3,-10+rise*3])
      const {mid:knee}=limb.solve(hip,ankle)
      const normalCalf=normal(unit(sub(ankle,knee)))
      const h=add(knee,scale(normalCalf,-2)),l=add(knee,scale(normalCalf,2))
      const heel=add(ankle,[-.7,-.4]),instep=add(toe,[2.6,-3.5])
      set(line,{d:'M'+xy(hip)+'L'+xy(h)+'Q'+xy(add(h,[1,6]))+' '+xy(ankle)+'L'+xy(toe)+
        'Q'+xy(instep)+' '+xy(add(ankle,[.8,0]))+'M'+xy(heel)+'L'+xy(l)+'L'+xy(add(hip,[-7,0]))})
      set(ink,{d:'M'+xy(l)+'L'+xy(heel)+'L'+xy(toe)+'L'+xy(ankle)+'Q'+xy(mix(ankle,h,.55))+' '+xy(l)+'M'+xy(h)+'l-4 -1 3 2Z'})
    }
  })
  // The lining is behind the skirt. A planted pivot sweeps the outer
  // fold first, then the front pleat catches up and settles past centre.
  const petticoat=node(skirt,'g',{'data-flounce':''})
  legs.after(petticoat)
  const inside=stroke(petticoat,'#12100f',.92,{fill:'white'})
  const dress=stroke(petticoat,'#12100f',1.38,{fill:'white'})
  const facing=stroke(petticoat,'none',0,{fill:'#12100f'})
  const pleats=stroke(petticoat,'#12100f',.78)
  const shadow=stroke(petticoat,'none',0,{fill:'#0128ee','data-turn-ink':''})
  function whirl(t,body,card) {
    const pulse=(start,end)=>Math.sin(Math.PI*smooth((t-start)/(end-start)))
    const fly=pulse(.21,.78),carry=pulse(.41,.91),returning=pulse(.71,.99)
    const air=pulse(.16,.94),kick=fly*.95+.23*returning
    const origin=body([149,88])
    const point=(x,y)=>add(origin,[x-149,y-88])
    const l=point(58-8*kick+36*carry,138-50*kick-8*carry)
    const r=point(198-15*fly+(card?9:21)*carry-7*returning,142-5*fly-39*carry+4*returning)
    const l1=point(110-2*fly+18*carry,102+4*fly-7*carry)
    const l2=add(l,[-14+12*carry,-20+12*kick])
    const r1=add(r,[-33+24*carry,-8+5*carry])
    const r2=point(155+15*carry,107-9*fly-9*carry)
    const a=body([143,88]),b=body([155,87])
    const p=add(l,[13+21*fly,-23+59*kick])
    const q=add(r,[-50-11*carry,16+27*carry-4*fly])
    const bez=(u,v,w)=>'C'+xy(u)+' '+xy(v)+' '+xy(w)
    const left='M'+xy(a)+bez(l1,l2,l)
    const hem=bez(p,q,r)
    const right=bez(r1,r2,b)
    set(inside,{d:'M'+xy(l)+bez(add(p,[3,16*air]),add(q,[12,-13*air]),r)+
      bez(add(q,[-6,-10*air]),add(p,[0,-11*air]),l),opacity:air})
    set(dress,{d:left+hem+right+'Q'+xy(point(152,84))+' '+xy(a)+'Z'})
    const edge='M'+xy(l)+hem+bez(add(q,[4,6+6*fly]),add(p,[-1,1+3*carry]),l)
    const sweep=left+bez(add(l2,[-5,1]),add(l1,[-4,0]),a)
    const fold='M'+xy(r)+right+
      bez(add(r2,[2,-1]),add(r1,[2,-4]),r)
    set(facing,{d:edge+sweep+fold})
    set(shadow,{d:edge+sweep})
    const seam=(f,u,v,z)=>{
      const end=mix(mix(mix(l,p,f),mix(p,q,f),f),mix(mix(p,q,f),mix(q,r,f),f),f)
      return 'M'+xy(mix(a,b,z))+'Q'+xy(point(144+u,101+v))+' '+xy(mix(origin,end,.83))
    }
    set(pleats,{d:seam(.19+.27*carry,-27*fly+17*carry,-9*fly,.15)+
      seam(.72+.18*carry-.26*fly,15*carry-12*fly,5*fly,.82),opacity:.93*air})
    const stitch=(u,v)=>mix(u,v,.68)
    return stitch(stitch(stitch(l,p),stitch(p,q)),stitch(stitch(p,q),stitch(q,r)))
  }
  const shades=Array.from(g.querySelectorAll(':scope>ellipse'))
  const bend=(p,c,degrees)=>add(c,rot(sub(p,c),degrees*rad))
  const smooth=x=>clamp(x)**2*(3-2*clamp(x))
  const woman=hinge([152,59],[182,29],[213,11])
  const man=hinge([259,59],[252,88],[230,65])
  const left=hinge([257,113],[264,135],[254,179])
  const right=hinge([276,121],[270,145],[281,180])
  return (t,travel,card=false)=>{
    const reach=smooth(t/.39),weight=smooth((t-.215)/.665),arrive=smooth((t-.49)/.51)
    const first=smooth((t-.09)/.39),second=smooth((t-.485)/.455)
    const push=Math.sin(Math.PI*first),step=Math.sin(Math.PI*second)
    const swing=Math.sin(Math.PI*weight),count=Math.sin(8*Math.PI*t)*Math.sin(t*Math.PI)
    const lead=travel*weight,heel=travel*second
    const rear=[126+heel-5*arrive+11*step,178-step*(18+7*arrive)]
    const front=[129+travel*first+Math.min(11,travel*.22)*first,178-15*push]
    const sink=(toe,rise,x)=>toe[1]+3*rise-117-Math.sqrt(Math.max(0,72.97**2-(toe[0]-2-3*rise-x-lead)**2))
    const dip=Math.max(3.2*push+3.8*swing+1.4*count,sink(front,push,148),sink(rear,step,141))
    const pivot=smooth((t-.23)/.51),spin=Math.sin(Math.PI*pivot)
    const twist=Math.sin(2*Math.PI*pivot)
    const bow=weight*6+swing*3-18*twist+count*1.1
    const waist=[149,88]
    const body=p=>{
      const f=clamp((88-p[1])/31)
      const turn=bend(p,waist,bow*f)
      return add(turn,[lead+f*(spin*(18-(p[0]-135)*.54)),dip-3*spin*f])
    }
    const shoulder=body(woman.start)
    const lift=(card?18:27)*reach+6*push-3*arrive-(card?13:19)*spin
    const a=add(shoulder,scale(rot(sub(woman.end,woman.start),lift*rad),1-.044*push-.068*spin))
    const sleeve=woman.solve(shoulder,a)
    function follow(p) {
      const [x,y]=p
      if(x>=160&&y<55)return sleeve.map(p)
      if(x<119&&y<88){
        const arm=bend(p,[131,61],swing*13-reach*4-27*twist)
        return add(body([131,61]),[(arm[0]-131)*(1-.46*spin),arm[1]-61+14*spin*clamp((131-x)/46)])
      }
      return body(p)
    }
    shoes[0]([141+lead,107+dip],rear,step)
    shoes[1]([148+lead,107+dip],front,push)
    const hem=whirl(t,body,card)
    const brace=7*reach-9*arrive+count
    const chest=p=>add(bend(p,[264,116],brace),[4*reach-5*arrive,1.1*count+2.6*reach+push])
    const socket=chest(man.start)
    const close=card?add(a,[1.6,1.3]):[228,57]
    const b=mix(add(man.end,[14*reach,10*reach-5*push]),close,arrive)
    const elbow=man.solve(socket,b)
    const back=left.solve(chest(left.start),left.end),calf=right.solve(chest(right.start),right.end)
    function invite(p) {
      const [x,y]=p
      if(x<=240&&y<80)return elbow.second.map(p)
      if(x<=261&&y>=78&&y<99)return elbow.map(p)
      if(y>=171)return p
      if(y>113&&y<134&&(x<253||x>285)){
        const wing=x>285?1:-1
        return add(chest(p),[wing*(4.4*swing+2.8*push)+3*twist,-4.6*swing+wing*count*1.6])
      }
      if(y>=135)return (x<=265||x>=275&&y<146)?back.map(p):calf.map(p)
      return chest(p)
    }
    her(follow,bow-6*reach+5*swing-16*twist)
    him(invite,brace-4*reach-10*arrive-4*count)
    if(shades.length>=2) {
      set(shades[0],{transform:shift([lead,0])})
      set(shades[1],{transform:shift([1.2*reach,0])})
    }
    const shadowAmount=smooth((t-.19)/.22)*(1-smooth((t-.56)/.31))
    set(shadow,{opacity:g.hasAttribute('data-blue')?shadowAmount:0})
    return {a,b,hem,swing,count,front,rear}
  }
}
function eight(g) {
  const dance=dancers(g)
  return (h,props,t)=>{
    const {a,b,swing,count}=dance(t,9,true)
    const d='M'+xy(a)+span(a,b,15,'',t,swing)+'Q'+xy(add(b,[6,8]))+' '+xy(add(b,[2-5*count,16+5*t]))
    return {d}
  }
}

export function mountThread(root,cfg,notify,preview=false) {
  const g=root.querySelector('[data-stage]'),k=g.dataset.stage
  g.style.pointerEvents='none'
  const layer=g.querySelector('[data-thread]')
  const rest=Object.fromEntries(cfg.hands.map((p,i)=>['abcd'[i],p]))
  const moves=Object.fromEntries(cfg.moves.split(' ').map(token=>[
    token[0],/[A-Z]/.test(token[1])?token[1]:token.slice(1).split(',').map(Number)
  ]))
  const parts=Array.from(g.querySelectorAll('[data-piece]'),el=>[el.dataset.piece,el])
  const signal=g.querySelector('[data-call],[data-light]')
  const attached=Array.from(g.querySelectorAll('[data-tether]'))
  const route=cfg.route.split('/').map(s=>s.trim().split(' '))
  const seconds=g.querySelectorAll('[data-seconds]')
  const approach=['P10','P11','M06','M19','M20','P19','P21','P18','P17','G14','M08','P09'].includes(k)
  const actor=k==='G20'||(preview&&!approach)?null:bodyMotion(g,cfg)
  const beam=g.querySelector('[data-beam]'),knock=g.querySelector('[data-knock]')
  
  const special=k==='G20'?eight(g):k==='E07'?curtain(g,layer):k==='E11'?broadcast(layer):k==='G17'?frame(g,layer):null
  penScene(g)
  const draw=textile(layer,cfg,!preview)
  function pose(t,beat=0) {
    const props={},hands={}
    const tick=k==='P16'?.5-.5*Math.cos(Math.PI*(2.7*t+4.3*t*t)):0
    if(k==='S11')set(signal,{d:t<.62?'M172 26C160 27 159 41 168 39C176 38 172 29 163 34':'M162 26H174L166 40'})
    if(k==='S14') {
      set(signal,{fill:t>.15?'#b70b0e':'white'})
      const l=190+19*t,r=288-18*t
      set(parts[0][1].firstElementChild,{d:'M'+l+' 44L219 43L219 168L'+l+' 169Z'})
      set(parts[1][1].firstElementChild,{d:'M268 42L'+r+' 41L'+r+' 169H268Z'})
    }
    for(const [name,el] of parts) {
      const swing=k==='P01'&&name==='A'
      const strike=k==='E21'&&(name==='B'||name==='C')
      const phase=k==='P09'?(name==='A'?ramp(t,.08,.63):ramp(t,.6,1))
        :k==='P10'?.23*Math.sin(Math.PI*ramp(t,.08,.37))+ramp(t,.59,.96)
        :k==='P12'?ramp(t,.7,.95)
        :k==='E03'?.34*Math.sin(Math.PI*ramp(t,.04,.38))+ramp(t,.42,.81)
        :k==='E13'?(name==='A'?.22*Math.sin(Math.PI*ramp(t,.06,.46))+ramp(t,.69,.98):ramp(t,.09,.72))
        :k==='G03'&&name==='B'?ramp(t,.19,.66)
        :k==='R17'&&name==='C'?-.1*Math.ceil(10*(1-ramp(t,.09,.79)))
        :k==='R17'&&name==='D'?ramp(t,.76,.79)-ramp(t,.86,.91)
        :k==='P11'?ramp(t,.42,.94)
        :k==='P02'?.28*ramp(t,0,.27)+.72*ramp(t,.52,1)
        :k==='P03'?(.39*ramp(t,0,.32)+.61*ramp(t,.49,.84)-.075*ramp(t,.84,1))
        :k==='P04'?Math.sin(Math.PI*ramp(t,.32,.72))
        :k==='P21'?(name==='A'?.88+.12*ramp(t,0,.3)-ramp(t,.3,.69):ramp(t,.49,.95))
        :k==='P14'?Math.sin(Math.PI*ramp(t,0,.86))
        :k==='P15'?1-ramp(t,0,.83)
        :k==='P16'?tick
        :k==='P18'?.44*Math.sin(Math.PI*ramp(t,.03,.42))+ramp(t,.42,.82)-.18*ramp(t,.8,1)
        :k==='M06'?ramp(t,.05,.7)
        :k==='M09'?-Math.sin(Math.PI*ramp(t,0,.64))*.47+ramp(t,.59,.99)
        :k==='M10'?ramp(t,.26,.84)
        :k==='M12'?ramp(t,0,.42)
        :k==='M13'?(name==='A'?ramp(t,.44,.91):ramp(t,0,.44))
        :k==='M16'?(name==='A'?ramp(t,0,.37):ramp(t,.36,.79))
        :k==='M17'?.18*ramp(t,0,.34)+.82*ramp(t,.5,.96)
        :k==='M18'?ramp(t,.43,.93)
        :k==='M19'?Math.sin(Math.PI*ramp(t,0,.58))
        :k==='M20'?-Math.sin(Math.PI*ramp(t,.02,.54))*.83+ramp(t,.51,.94)
        :k==='M21'?.1*ramp(t,0,.54)+.9*ramp(t,.72,1)
        :k==='M04'?(name==='B'?ramp(t,.5,.95)-2.7*ramp(t,.14,.35)*(1-ramp(t,.41,.83)):ramp(t,.05,.18)*.5+ramp(t,.46,.62)*.5)
        :k==='M08'?ramp(t,.59,.99):k==='G14'?ramp(t,.31,.88)
        :k==='M11'?(name==='B'?ramp(t,.37,.75):ramp(t,.02,.44))
        :k==='G16'?(name==='A'&&t<.36?-t/.36/3:name==='A'?(4*clamp((t-.36)/.64)-1)/3:clamp((t-.36)/.64))
        :k==='G21'?1-t:k==='S08'&&name==='A'?clamp((t-.42)/.58):strike?Math.sin(Math.PI*clamp((t-(name==='C'?.59:.16))/.45)):swing?1-Math.pow(1-clamp(t/.84),1.2)*Math.cos(t*13.1):t
      const move=moves[name]||[0,0]
      const bounce=k==='G13'&&name==='A'
      const fall=clamp(t/.43),rise=clamp((t-.43)/.57)
      const p=props[name]=k==='P19'&&name==='A'
        ?movement([-34+28*ramp(t,.17,.84),28-22*Math.sin(Math.PI*ramp(t,.02,.93))+4*t,11+13*t,196,61],1)
        :bounce
        ?movement([move[0]*t,41*fall*fall-99*rise+35*rise*rise,move[2]*t,move[3],move[4]],1)
        :k==='S18'&&name==='D'
        ?movement([move[0]*t,move[1]*t,move[2]*t+23*(1-clamp(t/.42)),171,80],1)
        :movement(move,phase)
      if(moves[name])set(el,{transform:p.transform})
    }
    for(const el of attached)set(el,{transform:props[el.dataset.tether].transform})
    for(const name in rest) {
      const v=moves[name],p=rest[name]
      const reach=k==='P11'&&name==='d'?ramp(t,.6,1)
        :k==='P18'?ramp(t,.62,.91)
        :k==='P06'?(name<'c'?ramp(t,.09,.82):ramp(t,.4,.82))
        :k==='S04'?(name==='c'||name==='d'?ramp(t,.16,.48):ramp(t,.02,.64))
        :k==='M01'?ramp(t,.39,.84)
        :k==='M07'?-Math.sin(Math.PI*ramp(t,.04,.64))*.56+ramp(t,.5,.96)
        :k==='M12'?ramp(t,.31,.75)
        :k==='M13'?ramp(t,.51,.95)
        :k==='M15'?ramp(t,.02,.33)-.38*ramp(t,.46,.69)+.39*ramp(t,.81,1)
        :k==='M18'?ramp(t,.03,.36)-.57*ramp(t,.41,.78)
        :k==='M11'?(name==='d'?ramp(t,.47,.88):ramp(t,.11,.6))
        :k==='P01'?clamp((t-.84)/.16):t
      hands[name]=!v?p:typeof v==='string'?props[v].map(p):movement(v,reach).map(p)
    }
    for(const sec of seconds)set(sec,{transform:turn(-33+6*ramp(t,.22,.27)+6*ramp(t,.73,.78),[0,0])})
    if(k==='P08'){
      const gust=Math.sin(Math.PI*ramp(t,.08,.86)),flicker=Math.sin(t*39)*gust
      set(g.querySelector('[data-flame]'),{transform:'translate(0 -39) skewX('+(-31*gust+5*flicker)+') scale(1 '+(1-.23*gust+.08*flicker)+') translate(0 39)'})
      set(g.querySelector('[data-radiance]'),{transform:shift([7*gust,3*gust]),opacity:1-.54*gust})
    }
    if(k==='P11'||k==='E14'){
      const phase=k==='P11'?ramp(t,.42,.94):t
      const wobble=17*Math.sin(phase*12)*Math.sin(phase*Math.PI)*(1-phase)
      set(g.querySelector('[data-needle]'),{transform:turn(-moves.A[2]*phase+wobble,[0,-21])})
      if(k==='P11')hands.a=props.A.map([162,106])
    }
    if(k==='P10'){
      const take=ramp(t,.54,.76),lift=props.A.map
      const meeting=[170,75]
      hands.a=lift([133,67])
      hands.b=mix(mix([166,84],meeting,ramp(t,.12,.41)),lift([150,91]),take)
      hands.d=mix(mix(rest.d,meeting,ramp(t,.06,.36)),lift([186,80]),take)
      hands.c=mix(rest.c,lift([189,132]),ramp(t,.26,.59))
      const wave=2*Math.sin(t*24)*Math.sin(Math.PI*t)
      set(g.querySelector('[data-level]'),{d:'M-23 '+(-29-wave)+' Q0 -28 23 '+(-29+wave)})
      const swim=shift([4*Math.sin(t*8),1.7*Math.sin(t*15)])
      set(g.querySelector('[data-swim]'),{transform:swim})
      set(g.querySelector('[data-fin]'),{transform:turn(17*Math.sin(t*36),[5,-17])})
      set(g.querySelector('[data-bubbles]'),{transform:swim+shift([0,-4*(t*3%1)]),opacity:1-t*3%1})
    }
    if(k==='E13'){
      const tie=ramp(t,.25,.68),wind=ramp(t,.53,.93)
      hands.c=mix(mix(mix(rest.c,[196,94],ramp(t,.01,.23)),props.A.map([235,102]),tie),[223,96],ramp(t,.74,1))
      const dx=4+wind*8+4*Math.sin(t*13),dy=11-3*wind
      set(g.querySelector('[data-ribbon]'),{d:'M0 0Q0 7 '+dx+' '+dy+'t'+(.8*dx)+' '+dy})
      set(g.querySelector('[data-bows]'),{d:'M'+xy([dx,dy])+'l-1-5 5 2-7 6 -2-4Z'})
      const start=-9+4*(t*5%1)
      let coils=''
      for(let i=start;i<=10;i+=4)coils+='M-7 '+i+'q7 1 14 -1'
      set(g.querySelector('[data-coils]'),{d:coils})
    }
    if(k==='R17')hands.c=mix(rest.c,props.D.map([278,102]),ramp(t,.41,.76))
    if(k==='E03')set(g.querySelector('[data-shackle]'),{transform:shift([0,-8*ramp(t,.76,.95)])})
    if(k==='G03'){
      const ring=props.B.map([159,62])
      hands.d=mix(rest.d,ring,ramp(t,.07,.71))
      hands.b=mix(ring,[146,72],ramp(t,.71,.98))
    }
    if(k==='P12'){
      hands.d=mix(rest.d,props.A.map([164,148]),ramp(t,.08,.7))
      hands.b=add(rest.b,[6*t,-8*Math.sin(2*Math.PI*t)])
    }
    if(k==='P09'){
      hands.d=add(hands.d,[11*(1-ramp(t,0,.37)),-6*(1-ramp(t,0,.37))])
      hands.b=add(hands.b,[-12*ramp(t,.57,.89),5*ramp(t,.57,.89)])
    }
    if(k==='P03'){
      const level=ramp(t,.36,.74),surface=95-17*level
      const x=13+5*Math.sin(Math.PI*level)
      set(g.querySelector('[data-water]'),{d:'M'+(193-x)+' '+surface+'q'+x+' -2 '+(x*2)+' 0Q213 90 207 95Q198 100 179 95Q174 90 '+(193-x)+' '+surface+'Z',opacity:level*.29})
      const stream=ramp(t,.27,.37)-ramp(t,.69,.78)
      set(g.querySelector('[data-stream]'),{d:'M193 27V'+props.A.map([193,45])[1],opacity:stream})
    }
    if(k==='P04'){
      const touch=ramp(t,.07,.34),snap=ramp(t,.38,.53),resting=ramp(t,.67,1)
      hands.b=add(rest.b,[6*touch-26*snap+7*resting,9*touch-28*snap+10*resting])
      set(parts[2][1],{opacity:ramp(t,.27,.36)-ramp(t,.52,.68)})
    }
    if(k==='M04') {
      const flash=ramp(t,.08,.17)-ramp(t,.17,.32)+ramp(t,.46,.53)-ramp(t,.53,.7)
      const lens=props.B.map([176,89])
      const y=lens[1]+9+14*(ramp(t,.18,.38)-ramp(t,.46,.89))
      set(beam,{d:'M'+xy(lens)+'L148 '+(y-11)+'L148 '+(y+9)+'Z',opacity:.06+.09*ramp(t,.55,.86)})
      set(knock,{opacity:flash})
      hands.b=add(rest.b,[-19*ramp(t,.13,.34)+11*ramp(t,.48,.84),-14*ramp(t,.12,.29)+9*ramp(t,.42,.83)])
    }
    if(k==='P17') {
      const follow=ramp(t,.13,.65)
      hands.d=[218-24*follow,97-18*follow-6*Math.sin(follow*Math.PI)]
    }
    if(k==='M06'){
      const pass=props.B.map([180,85]),flinch=ramp(t,.13,.36)
      hands.d=mix(add(rest.d,[15*flinch,-4*flinch]),pass,ramp(t,.49,.89))
    }
    if(k==='M10'){
      const y=89+19*ramp(t,.1,.85)
      set(g.querySelector('[data-bag]'),{d:'M65 '+y+'L77 '+(y-3)+'L88 '+(y+2)+'L105 '+(y-4)+'L123 '+(y-2)+'L119 122L67 124Z'})
      set(g.querySelector('[data-flap]'),{d:'M65 '+y+'l12 -3 11 5 17 -6 18 2 -4 7 -15 -4 -16 6 -13 -5 -6 3Z'})
    }
    if(k==='M14'){
      const f=ramp(t,.19,.83),edge=174+33*Math.cos(Math.PI*f)
      const top=96-11*Math.sin(Math.PI*f)
      set(g.querySelector('[data-page]'),{d:'M174 98Q'+[(174+edge)/2,top-6,edge,top]+'l0 25Q'+[(174+edge)/2,top+21,174,124]+'Z'})
      set(g.querySelector('[data-mountain]'),{d:'M141 113l7 -11 5 7 6 -9 9 12Z',opacity:ramp(t,.62,.9)})
      hands.b=props.B.map([174+(edge-174)*.23,top+12])
    }
    if(k==='M15'){
      const pinch=ramp(t,.44,.87),f=7*(1-ramp(t,0,.32))+12*pinch
      set(g.querySelector('[data-fold]'),{d:'M'+(201-f)+' 114l'+[f,-f,-.24*f,.93*f,-.76*f,.07*f]+'Z'})
    }
    if(k==='M17'){
      const stop=ramp(t,.43,.69),regret=ramp(t,.67,.91)
      hands.a=add(rest.a,[3*t-19*stop+8*regret,4*stop-8*regret])
    }
    if(k==='M18'){
      const lit=ramp(t,.24,.38)
      set(g.querySelector('[data-lamp]'),{opacity:.082*lit})
      set(g.querySelector('[data-spark]'),{opacity:lit})
    }
    if(k==='M19'){
      hands.b=add(props.A.map([206,99]),[-21*ramp(t,.57,.98),-8*ramp(t,.55,.83)])
    }
    if(k==='M20'){
      hands.d=add(props.A.map([192,121]),[15*(1-ramp(t,.18,.51)),10*(1-ramp(t,.16,.48))])
    }
    if(k==='M21'){
      const letGo=ramp(t,.55,.92)
      hands.a=add(rest.a,[-8*letGo,7*letGo])
      set(g.querySelector('[data-wing]'),{d:'M-5 -24L'+[-18-6*letGo,-24-17*letGo]+'L5 -17L1 -8Z'})
    }
    if(k==='P19'){
      hands.d=mix(rest.d,props.A.map([211,57]),ramp(t,.37,.9))
    }
    if(k==='P21'){
      hands.a=props.A.map([144,132])
      hands.b=props.A.map([153,84])
    }
    if(k==='P16'){
      hands.a=add(rest.a,[3*t,-9*Math.sin(Math.PI*tick)])
      hands.b=add(rest.b,[-8*tick,7*tick])
    }
    if(k==='M08')hands.b=add(hands.b,[14*(1-ramp(t,.19,.57)),-9*(1-ramp(t,.15,.51))])
    if(k==='G14') {
      const greet=ramp(t,.42,.86)
      hands.d=[226-29*greet+1.5*Math.sin(greet*Math.PI),84+20*greet]
    }
    if((k==='E11'||k==='P18') && actor){
      props.A=alignHorn(g,actor,hands,props.A,t,beat)
      set(parts[0][1],{transform:props.A.transform})
    }else if(actor)actor(hands,approach&&!t?.00001:t,beat)
    let path
    if(k==='P01'){
      const point=props.A.map([191,112])
      const head=g.querySelector('[data-nod]')
      if(head&&actor)head.setAttribute('transform',head.getAttribute('transform')+turn((191-point[0])*.86,head.dataset.nod.split(' ').map(Number)))
      path={d:'M169 30L'+xy(point)}
    }
    else if(k==='P10'){
      const bowl=props.A.map,left=bowl([147,91]),right=bowl([195,91])
      const grip=mix(hands.b,hands.d,ramp(t,.41,.53))
      let d='M'+xy(hands.a)+span(hands.a,left,4,'',t,beat)
      d+='q-16 28 6 41h36q22 -13 6 -41'
      path={d:d+span(right,grip,7,'',t,beat)}
    }
    else if(k==='E13'){
      const reel=props.B.map([158,57]),spar=props.A.map([235,102])
      const end=mix(mix([173,84],hands.c,ramp(t,.01,.23)),spar,ramp(t,.69,.74))
      path={d:'M'+xy(reel)+span(reel,end,7+14*ramp(t,0,.26),'',ramp(t,.31,.95),beat),
        extra:'M'+xy(props.B.map([152,48]))+'L'+xy(props.B.map([152,65]))}
    }
    else if(k==='E07')path=special(hands,t,beat)
    else if(special)path=special(hands,props,t,beat)
    else if(k==='M10'){
      const seam=[120,87+19*ramp(t,.1,.85)]
      path={d:'M'+xy(hands.a)+span(hands.a,seam,4,'',t,beat)+span(seam,hands.b,14,'',t,beat)}
    }else path=drawRoute(route,hands,props,k==='P05'||k==='M07'?1-t:t,beat)
    if(k==='M17'||k==='M21'){
      const letter=k==='M17',edge=props.A.map(letter?[154,88]:[173,92])
      const release=letter?ramp(t,.44,.65):ramp(t,.59,.89)
      const end=mix(hands.a,add(edge,letter?[-9,16]:[-10,12]),release)
      path.d+=span(edge,end,7,'',1-release,beat)
    }
    if(k==='M19'){
      const ring=props.A.map([208,100]),drop=ramp(t,.56,.9)
      path.d+=span(ring,mix(hands.b,add(ring,[6,21]),drop),4,'',.3,beat)
    }
    if(k==='M20'){
      const rim=props.A.map([192,121])
      path.d+=span(rim,mix(add(rim,[7,14]),hands.d,ramp(t,.25,.49)),7,'',t,beat)
    }
    if(k==='M06'){
      const edge=props.B.map([180,85])
      const tip=mix(add(edge,[7+4*Math.sin(7*t),14]),hands.d,ramp(t,.54,.82))
      path.d+=span(edge,tip,8,'',t,beat)
    }
    if(k==='P04'){
      const steam=props.B.map([152,85]),tug=ramp(t,.35,.49)-ramp(t,.49,.84)
      const end=mix(add(steam,[-9-4*tug,-21-12*tug]),hands.b,ramp(t,.2,.33)-ramp(t,.405,.52))
      path.d+='C'+xy(add(steam,[4,-8]))+' '+xy(add(end,[-8,9]))+' '+xy(end)
    }
    if(k==='P18'){
      const lip=props.A.map([188,67]),carry=ramp(t,.38,.79)
      const far=mix(add(lip,[23+11*Math.sin(t*8),-12]),hands.d,carry)
      path.d+='C'+xy(add(lip,[10,13-27*carry]))+' '+xy(add(far,[-13,-18+26*carry]))+' '+xy(far)
    }
    if(k==='S04') {
      const swish=ramp(t,.05,.43),fall=ramp(t,.41,.97)
      const end=add(hands.b,[4+22*swish-16*fall,33-28*swish+27*fall])
      path.d+='Q'+xy(add(hands.b,[12,8+9*fall]))+' '+xy(end)
    }else if(k==='P17') {
      const angle=1.22*Math.sin(Math.PI*ramp(t,0,.98))*(1-.59*t)
      const end=add([181,77],[23*Math.sin(angle),23*Math.cos(angle)])
      path.d+='Q'+xy([182+4*Math.sin(angle),91])+' '+xy(end)
    }else if(k==='G14') {
      const tip=mix(add(hands.b,[6+4*Math.sin(6*t),21]),hands.d,ramp(t,.67,.87))
      path.d+=span(hands.b,tip,8,'',.23,beat)
    }else if(k==='M08') {
      const stem=props.C.map([177,114]),edge=props.C.map([194,119])
      const tip=mix(edge,hands.b,ramp(t,.42,.59))
      path.d+=span(stem,tip,6,'',t,beat)
    }
    draw(path)
  }
  pose(0)
  if(preview)return
  const hit=layer.querySelector('[data-pull]')
  return bindPull(root,layer,hit,cfg,pose,notify,k==='G20'?'card':'')
}
function bindPull(root,layer,hit,cfg,pose,notify,mode) {
  const dance=mode==='home'
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const off=new AbortController()
  let drag=null,raf=0,timer=0,value=0,pulse=0,state='rest'
  const emit=s=>{
    state=s
    set(root,{'data-branch':s})
    notify?.(s)
  }
  function settle(target,manual=false) {
    clearTimeout(timer)
    cancelAnimationFrame(raf)
    const start=value,fromPulse=pulse,time=performance.now()
    const duration=reduced.matches?0:manual?290:mode&&target===1?Math.max(680,3200*Math.abs(target-start)):target===0?(dance?1450:410):620+Math.abs(target-start)*650
    const step=now=>{
      const u=duration?clamp((now-time)/duration):1
      const ease=mode&&target>0&&!manual?u-Math.sin(u*Math.PI*16)*.008:.5-.5*Math.cos(Math.PI*u)
      value=start+(target-start)*ease
      pulse=fromPulse*(1-ramp(u,0,.38))+Math.sin(u*Math.PI)*Math.sin(u*Math.PI*3)
      pose(value,pulse)
      if(u<1)raf=requestAnimationFrame(step)
      else {
        emit(target===0?'rest':target===1?'full':'soft')
        if(dance && target && !reduced.matches)timer=setTimeout(()=>settle(0),640)
        hit.setAttribute('aria-label',cfg.ten+'，'+(target===1?'再按轻拉':'按下拉到底'))
      }
    }
    emit('pull')
    step(time)
  }
  const on=(type,fn)=>hit.addEventListener(type,fn,{signal:off.signal})
  set(hit,{role:'button',tabindex:'0','aria-label':cfg.ten+'，点按或拖动红线'})
  const pull=()=>settle(state==='full'?.36:1)
  on('keydown',e=>{
    if(['Enter',' ','ArrowRight','ArrowLeft','Home'].includes(e.key)) {
      e.preventDefault()
      e.stopPropagation()
      if(!e.repeat) {
        if(e.key==='Home')settle(0)
        else if(e.key.startsWith('Arrow'))settle(e.key==='ArrowLeft'?.36:1)
        else pull()
      }
    }
  })
  on('pointerdown',e=>{
    if(drag||e.button!==0)return
    e.preventDefault()
    e.stopPropagation()
    cancelAnimationFrame(raf)
    clearTimeout(timer)
    hit.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:value,pulse,previous:state,moved:false,
      length:Math.min(134,Math.max(60,root.getBoundingClientRect().width*.18))}
    hit.style.cursor='grabbing'
  })
  on('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return
    const l=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)
    if(l<4&&!drag.moved)return
    if(!drag.moved)emit('pull')
    drag.moved=true
    const s=l/drag.length
    value=clamp(drag.start>.85?drag.start-s:drag.start+s)
    pulse=drag.pulse*(1-ramp(s,0,.24))+Math.sin(2*Math.PI*(value-drag.start))*.5
    pose(value,pulse)
  })
  function finish(e) {
    if(!drag||e.pointerId!==drag.id)return
    const prior=drag
    drag=null
    hit.style.cursor='grab'
    if(e.type!=='pointerup')settle(prior.previous==='full'?1:prior.previous==='soft'?.36:0)
    else if(prior.moved)settle(value<.08?0:value<.62?.36:1,true)
    else pull()
  }
  on('pointerup',finish)
  on('pointercancel',finish)
  on('lostpointercapture',finish)
  on('click',e=>{
    e.preventDefault()
    e.stopPropagation()
    if(e.detail===0)pull()
  })
  on('focus',()=>set(layer,{'data-focus':'yes'}))
  on('blur',()=>layer.removeAttribute('data-focus'))
  emit('rest')
  return {
    reset:()=>settle(0),
    destroy(){cancelAnimationFrame(raf);clearTimeout(timer);off.abort()}
  }
}

// Main stage · the layout sets two local origins for the same G20 drawing.
export function mountDance(root,source,host) {
  const heading=host.querySelector('.motif-search-heading')
  const field=host.querySelector('.motif-search-field')
  const signature=heading.querySelector('.dia-signature')
  const prefix=root.id
  const defs=node(root,'defs',{})
  const clip=node(defs,'clipPath',{id:prefix+'safe'})
  const mask=node(clip,'path',{'clip-rule':'evenodd'})
  const light=node(defs,'radialGradient',{id:prefix+'floor'})
  node(light,'stop',{offset:0,'stop-color':'#12100f','stop-opacity':.27})
  node(light,'stop',{offset:1,'stop-color':'#12100f','stop-opacity':0})
  const cast=node(root,'g',{'data-stage':'G20',fill:'none','stroke-linecap':'round','stroke-linejoin':'round'})
  if(root.hasAttribute('data-blue'))cast.setAttribute('data-blue','')
  const pools=[],actors=[]
  for(const role of ['c','e']) {
    const group=node(cast,'g',{'data-player':role})
    pools.push(node(group,'ellipse',{cy:179,rx:28,ry:3,fill:'url(#'+prefix+'floor)'}))
    group.append(source.querySelector('[data-role="'+role+'"]'))
    actors.push(group)
  }
  const dance=dancers(cast)
  const toeShade=pools[0].cloneNode()
  pools[0].after(toeShade)
  const yarn=node(cast,'g',{'data-thread':'dance'})
  const cfg={kind:'双人舞',ten:'给我八拍，牵手转身'}
  const draw=textile(yarn,cfg,true,1.85)
  
  const hit=yarn.querySelector('[data-pull]')
  set(hit,{'clip-path':'url(#'+prefix+'safe)'})
  let frame,t=0,beat=0
  function pose(value,pulse=0) {
    t=value;beat=pulse
    const {marks,s,z,travel,mobile}=frame
    const {a,b,swing,count,front,rear}=dance(t,travel)
    for(const [shade,foot] of [[pools[0],rear],[toeShade,front]]){
      const height=clamp((178-foot[1])/20)
      set(shade,{cx:foot[0],rx:19+9*height,opacity:.82-.6*height})
    }
    set(pools[1],{cx:269+3*t})
    const from=add(marks[0],scale(a,z)),to=add(marks[1],scale(b,z))
    const y=s.bottom+(mobile?1:2),inset=Math.min(s.height*.54,36)
    const L=s.left+inset,R=s.right-inset
    const drop=(mobile?9:18)*(1-.81*t)+1.8*beat
    const C=(p,q,r)=>'C'+xy(p)+' '+xy(q)+' '+xy(r)
    let d='M'+xy(from)
    if(mobile) {
      const mid=[from[0]+12*t+4,from[1]+(s.top-from[1])*.53]
      d+=C(add(from,[4,14]),add(mid,[5,-9]),mid)
      d+=C(add(mid,[-12,23]),[s.left-7,s.top-8],[s.left-6,s.top+24])
      d+='Q'+xy([s.left-5,y])+' '+xy([L,y])
    } else {
      const bend=Math.max(10,(L-from[0])*.34)
      d+=C(add(from,[-2+4*t,(y-from[1])*.77]),[L-bend*1.78,y-4],[L,y])
    }
    d+=C([L+s.width*.31,y+drop],[R-s.width*.32,y+drop],[R,y])
    if(mobile) {
      const turn=to[0]-Math.min(s.width*.083,44)+6*t
      d+='Q'+xy([s.right+5,y])+' '+xy([s.right+5,s.top+22])
      d+=C([s.right+4,s.top-44],[turn,s.top-5],[turn,s.top-43])
      d+='Q'+xy([turn,to[1]+15])+' '+xy(to)
    } else d+=C([R+(to[0]-R)*.72,y-4],[to[0]-27+12*t,to[1]+(y-to[1])*.68],to)
    // The dancer draws the slack through his palm. Its loose end trails the wrist.
    const r=Math.min(1,z+.03),tail=(x,y)=>add(to,[r*x,r*y])
    const wind=beat*8+count*4
    d+=C(tail(4,5),tail(9-wind,17+t*4),tail(-3-wind,23+t*12))
    draw({d})

    host.style.setProperty('--dia-lilt',dec(-3.1*swing+1.5*count)+'deg')
    if(root.dataset.branch==='pull')signature?.dispatchEvent(new CustomEvent('dia-pivot',{detail:swing}))
  }
  function measure() {
    const origin=host.getBoundingClientRect()
    const rect=el=>{
      const b=el.getBoundingClientRect()
      return {left:b.left-origin.left,top:b.top-origin.top,right:b.right-origin.left,bottom:b.bottom-origin.top,width:b.width,height:b.height}
    }
    const box=rect(heading),s=rect(field)
    const z=parseFloat(getComputedStyle(heading,'::before').width)/250
    const marks=actors.map((actor,i)=>{
      const style=getComputedStyle(heading,i?'::after':'::before')
      const left=style.left==='auto'?box.right-250*z-parseFloat(style.right):box.left+parseFloat(style.left)
      const mark=[left-(i?160:14)*z,box.bottom-parseFloat(style.bottom)-188*z]
      set(actor,{transform:shift(mark)+'scale('+z+')'})
      return mark
    })
    const mobile=marks[0][0]+213*z>s.left
    const travel=mobile?39:Math.min(89,Math.max(18,(s.left-marks[0][0])/z-224))
    frame={marks,s,z,travel,mobile}
    const hole=rect(host.querySelector('.motif-search-actions')||field)
    const cut=b=>'M'+b.left+' '+b.top+'H'+b.right+'V'+b.bottom+'H'+b.left+'Z'
    const r=s.height/2,arc='a'+r+' '+r+' 0 0 1 0 '
    const capsule='M'+(s.left+r)+' '+s.top+'H'+(s.right-r)+arc+s.height+'H'+(s.left+r)+arc+(-s.height)+'Z'
    set(mask,{d:'M0 0H'+origin.width+'V'+origin.height+'H0Z'+capsule+cut(hole)})
    pose(t,beat)
  }
  measure()
  const observer=new ResizeObserver(measure)
  for(const el of [host,heading,field])observer.observe(el)
  window.addEventListener('resize',measure)
  const action=bindPull(root,yarn,hit,cfg,pose,null,'home')
  return {
    reset:action.reset,
    destroy(){
      observer.disconnect()
      window.removeEventListener('resize',measure)
      action.destroy()
      root.replaceChildren()
      root.removeAttribute('data-branch')
      host.style.removeProperty('--dia-lilt')
      signature?.dispatchEvent(new CustomEvent('dia-pivot',{detail:0}))
    }
  }
}

// A single line, with one point of contact for each word in the colophon.
export function mountFoyer(root) {
  root.style.pointerEvents='none'
  const cast=Array.from(root.querySelectorAll('[data-rig]'),g=>{
    const cfg=JSON.parse(g.dataset.rig),act=bodyMotion(g,cfg)
    const matrix=g.transform.baseVal.consolidate().matrix
    const world=([x,y])=>[matrix.a*x+matrix.e,matrix.d*y+matrix.f]
    return (t,beat,moves,prop)=>{
      const hands={}
      cfg.hands.forEach((p,i)=>{
        const a='abcd'[i]
        hands[a]=moves[a]?.map(p)??p
      })
      if(g.dataset.stage==='E11')moves.A=alignHorn(g,act,hands,moves.A,t,beat)
      else act(hands,t,beat)
      if(prop)set(g.querySelector('[data-piece="'+prop+'"]'),{transform:moves[prop].transform})
      return key=>world(typeof key==='string'?hands[key]:g.dataset.stage==='E11'?moves.A.map(key):key)
    }
  })
  penScene(root)
  const names=['对白','对角','构景','留记'],values=[0,0,0,0],pulses=[0,0,0,0]
  const scenes=names.map((label,i)=>{
    const el=node(root,'g',{'data-stage':'F0'+i,'data-scene':label})
    const cfg={ten:label,kind:'绒线'}
    return {cfg,el,yarn:textile(el,cfg,true,2.08)}
  })
  const air=stroke(scenes[0].el,'#b70b0e',1.55)
  const targets=scenes.map(s=>s.el.querySelector('[data-pull]'))
  function render() {
    const [a,b,c,d]=values
    const tug=clamp(b*.92+c*.55+a*.18),stand=clamp(b*.74+c*.98+d*.12)
    const voice=clamp(a+b*.27),ink=clamp(d+c*.24)
    const horn=movement([0,0,7,230,43],voice)
    const frame=movement([0,0,11,139,174],stand)
    const pen=movement([-12,1,0,0,0,2],ink)
    const speak=cast[0](voice,pulses[0],{A:horn,c:movement([-10,3],voice),d:horn},'A')
    const pull=cast[1](tug,pulses[1],{a:movement([-10,6],tug),b:movement([-13,7],tug)})
    const hold=cast[2](stand,pulses[2],{a:frame,b:frame,A:frame},'A')
    const write=cast[3](ink,pulses[3],{a:pen,b:movement([-3,0],ink),D:pen},'D')
    const lip=speak([143,42]),hand=speak('d'),receive=pull('a'),knee=pull('b')
    const guide=hold(frame.map([198,63])),brace=hold('b'),tip=write(pen.map([188,101]))
    const wave=voice*15+4*pulses[0],pulse=add(mix(lip,receive,.52),[wave,26+6*pulses[0]])
    const sound='M'+xy(hand)+'Q'+xy(speak([156,60]))+' '+xy(lip)+
      'C'+xy(add(lip,[29,37-wave]))+' '+xy(add(pulse,[-40,28]))+' '+xy(pulse)+
      'S'+xy(add(receive,[-13,-70+wave]))+' '+xy(receive)
    set(air,{d:'M'+xy(add(lip,[17,-12]))+'q10 9 8 19M'+xy(add(lip,[26,-10]))+'q10 9 8 23',opacity:.5+voice*.5})
    scenes[0].yarn({d:sound})
    scenes[1].yarn({d:'M'+xy(receive)+span(receive,knee,3,'',tug,pulses[1])+
      span(knee,guide,16,'',tug,pulses[1])})
    scenes[2].yarn({d:'M'+xy(guide)+span(guide,brace,9,'',stand,pulses[2])})
    const page=write([200,103])
    const note='M'+xy(brace)+'C'+xy(add(brace,[17,44]))+' 618 188 679 187'+
      'S768 193 783 93Q805 88 '+xy(page)+'Q'+xy(add(page,[7,-5]))+' '+xy(tip)
    const x=Math.min(receive[0],knee[0])-7, y=receive[1]-5, split=guide[0]-5, end=brace[0]+1
    targets[0].style.clipPath=`polygon(0 0,${x+22}px 0,${x+22}px ${y}px,${x}px ${y}px,${x}px 100%,0 100%) view-box`
    targets[1].style.clipPath=`polygon(${x+22}px 0,${split}px 0,${split}px 100%,${x}px 100%,${x}px ${y}px,${x+22}px ${y}px) view-box`
    targets[2].style.clipPath=`inset(0 ${1000-end}px 0 ${split}px) view-box`
    targets[3].style.clipPath=`inset(0 0 0 ${end}px) view-box`
    scenes[3].yarn({d:note})
  }
  render()
  const actions=scenes.map(({cfg,el},i)=>bindPull(el,el,el.querySelector('[data-pull]'),cfg,(t,beat)=>{
    values[i]=t
    pulses[i]=beat
    render()
  }))
  return ()=>actions.forEach(a=>a.destroy())
}
