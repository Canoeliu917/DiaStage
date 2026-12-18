import { form, type Figure, type Pt, type Segment } from './figure'
import { cafe, cafeInk } from './cafe'
import { contour } from './profile'

// Wardrobe order. Pair each role with its own stage direction and suitable builds.
export const roles:[string,string,number[],[number,number]][]=[
  ['追风的人','飞行员',[0,2,3],[3,6]],
  ['开场的人','领舞人',[0,1],[6,3]],
  ['独舞人','回身的人',[0,1,3],[2,5]],
  ['收线的人','赶路的人',[0,2,3],[0,1]],
  ['夜行人','守门人',[0,1,2],[1,4]],
  ['听雨的人','水袖生',[0,1],[2,6]],
  ['搭台的人','修灯的人',[0,2,3],[7,1]],
  ['赶夜雨的人','送信人',[0,1,2],[1,6]],
  ['写诗的人','听戏的人',[0,1,2],[5,0]],
  ['追光人','八拍舞',[1,3],[6,3]],
  ['水手','等风的人',[0,2,3],[4,6]],
  ['小丑','提线人',[0,2,3],[3,5]],
  ['裁衣人','补幕的人',[0,2,3],[0,7]],
  ['送花的人','拾光的人',[0,1,3],[6,5]],
  ['开幕人','末场来人',[0,1,2],[6,7]],
  ['风里的花','等信的人',[0,1,3],[3,2]],
]
// Width, strand weight and compatible silhouettes in body-selector order.
const cuts:[number,number,number[]][]=[
  [100,100,[0,1,2]],[90,90,[0,1]],[111,112,[1,2]],[95,97,[0,2]],
]
const pick=<T,>(xs:T[])=>xs[Math.floor(Math.random()*xs.length)]!
const vary=(n:number)=>Math.round((Math.random()*2-1)*n)

// In mood order: neck, pelvis, pelvic tilt, gaze angle, then elbow/wrist
// and knee/ankle pairs. The asymmetric set leaves room for the lamp and chairs.
const poses:[Pt,Pt,number,number,Segment[]][]=[
  [[211,160],[246,313],9,-16,[[[126,260],[79,196]],[[331,227],[354,302]],[[144,430],[161,563]],[[320,435],[302,563]]]], // 托住
  [[214,172],[254,322],10,22,[[[109,263],[116,339]],[[353,171],[402,107]],[[147,424],[122,563]],[[362,431],[305,563]]]], // 急停
  [[277,196],[211,338],-17,34,[[[154,233],[98,190]],[[324,318],[361,374]],[[128,440],[151,563]],[[311,443],[321,563]]]], // 告别
  [[237,140],[245,305],9,12,[[[105,145],[87,76]],[[370,129],[415,73]],[[146,427],[110,563]],[[335,434],[289,563]]]], // 起舞
  [[225,162],[273,307],13,-29,[[[99,201],[82,124]],[[336,216],[413,204]],[[158,430],[182,563]],[[349,435],[338,563]]]], // 拦路
  [[273,173],[231,322],-11,-22,[[[149,227],[112,159]],[[391,246],[396,168]],[[146,437],[121,563]],[[318,433],[311,563]]]], // 迟疑
  [[277,157],[219,308],-13,28,[[[162,218],[96,209]],[[400,218],[441,163]],[[129,433],[96,563]],[[343,418],[313,563]]]], // 追光
  [[189,211],[249,340],18,-33,[[[109,315],[98,388]],[[286,265],[351,308]],[[152,441],[195,563]],[[342,449],[308,563]]]], // 卸力
]
const poseKey='diastage.role.lastPose'
let lastPose=-1

export function freshPose():Figure {
  if(typeof window!=='undefined'){
    try { lastPose=Number(sessionStorage.getItem(poseKey)??-1) } catch {}
  }
  return randomFigure()
}

export function randomFigure(previous?:Figure):Figure & {mood:number;gaze:number}{
  const dress=pick(roles.map((_,i)=>i).filter(i=>i!==previous?.dress))
  const [a,b,shapes,moods]=roles[dress]!
  const mood=pick(moods.filter(id=>id!==(previous?.mood??lastPose)))
  lastPose=mood
  if(typeof window!=='undefined'){
    try { sessionStorage.setItem(poseKey,String(mood)) } catch {}
  }
  const [neck,hip,pelvis,angle,limbs]=poses[mood]!
  const f=form(pick(shapes.filter(id=>id!==previous?.shape)))
  const [width,weight,profiles]=cuts[f.shape]!
  const heads:Pt[][][]=[[],contour(1.12,.88),contour(1.06,1.12)]
  const last=JSON.stringify(previous?.yarn[0])
  const yarn=pick(profiles.map(id=>heads[id]!).filter(lines=>!previous||JSON.stringify(lines[0])!==last))
  const weave=pick([0,1,2,3].filter(id=>!previous||id!==(previous.weave??0)))
  return {...f,name:mood===moods[0]?a:b,dress,cut:{},mood,gaze:Math.sign(angle)*(.92+vary(8)/100),
    neck:[...neck],hip:[...hip],pelvis,angle,limbs:limbs.map(([mid,end])=>[[...mid],[...end]] as Segment),
    head:f.head+vary(2),headWidth:width+vary(3),weave,strandWeight:weight+vary(5),yarn,
    hem:99+vary(11),weight:115+vary(9),scene:previous?previous.scene:cafe,sceneInk:previous?previous.sceneInk:cafeInk}
}
