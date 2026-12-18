import { roles } from './cast'
import { cordPoints, foot, len, lerp, sub, type Figure } from './figure'

type Lines=[string,string]
// The two entrances for each costume follow the casting order in cast.ts.
const entrances:[Lines,Lines][]=[
  [['追上那阵逆风','把窗推开，我听听它往哪儿跑。'],['把灯留到他进门','先别灭灯，我听见脚步了。']],
  [['替台下的人起个头','我先走一步，你跟不跟？'],['把最后一拍借给你','数到七，换你领我。']],
  [['跳完空下来的那一半','你走以后，这里总多出一拍。'],['趁裙摆还没落下回头','如果是你，就再叫我一声。']],
  [['把散线一寸寸收好','你那一头，留多长？'],['赶在收桥前过河','等等，我的袖口还在你手里。']],
  [['从门缝里认出那双鞋','别敲了，楼上有人醒着。'],['拦住最后一个闯进来的人','把钥匙放下，你可以走。']],
  [['用袖口接住檐下的雨','雨停以后，谁还替我打拍子？'],['把袖底那封信递出去','这一折唱完，你别走。']],
  [['卸下最后一扇假门','扶一把，门后已经没有墙了。'],['在开场前接通那盏灯','别合闸，我的手还在上头。']],
  [['赶在雨里藏好这封信','字都洇了，偏偏剩下你的姓。'],['亲手把信送到楼上','我敲三下，你来开门。']],
  [['划掉诗里最后一个名字','念到这里，请停一停。'],['把这段慢板听到天亮','茶凉了，别惊动台上的人。']],
  [['踩进那束快移走的光','灯再往左一点，我就到了。'],['多跳一个八拍','乐队停了，听我的脚步。']],
  [['斩断拖住船的旧缆','松手，再拖下去船就横了。'],['等帆鼓起来再告别','风一到，你就听不清了。']],
  [['让第一排的他笑出声','这回摔倒，算谁的掌声？'],['松一根线试试','我松手，你还认得路吗？']],
  [['给旧衣多留一寸','先别剪，他还会长高。'],['在天亮前缝好这道幕','针借我，手抖也得缝完。']],
  [['把花送到散场的门口','你出来时，往人少的地方看。'],['藏起口袋里的半张票','你说，过期了还能进去吗？']],
  [['等最后一排坐定再开幕','留一盏走廊灯，还有人来。'],['等掌声散尽再起身','劳驾，让我再坐一会儿。']],
  [['迎着风把裙褶抖开','别按住，风正从那边来。'],['把没等来的信读完','今天也没有我的名字吗？']],
]

// When an actor plays against type, let the new gesture speak.
const gestures:Lines[]=[
  ['把手里这段慢慢放下','你坐着，我来收。'],
  ['等门外的脚步先过去','别动，线在颤。'],
  ['让空出来的那头垂着','从前，这里有一只手。'],
  ['赶在幕落前再转一圈','别急着谢幕，鼓还在响！'],
  ['把这条界线拉直','再往前一步，我就松手。'],
  ['退半步，听你把话说完','刚才那句，你是对谁说的？'],
  ['接住你递来的那一头','再往前一点，我够得着。'],
  ['找个地方歇一歇手','轮到你了，我托不住了。'],
]

export function answers(f:Figure):Lines {
  const mood=f.mood??0
  const entry=roles[f.dress]![3].indexOf(mood)
  const [wish,cue]=entrances[f.dress]![entry]??gestures[mood]!
  return [f.wish??wish,f.cue??cue]
}

export function glance(f:Figure):string {
  const pitch=Math.sin(f.angle*Math.PI/90)
  const direction=f.gaze===undefined?pitch:.72*f.gaze+.28*pitch
  const side=direction<0?'左':'右'
  if(Math.abs(direction)<.12)return '台口正中'
  return side+(Math.abs(direction)<.64?'前方':'侧的幕缝')
}

export function weight(f:Figure):string {
  const left=f.limbs[2]&&foot(f,2),right=f.limbs[3]&&foot(f,3)
  const a=left&&left.bottom>=578,b=right&&right.bottom>=578
  if(!a&&!b)return '悬在半空'
  let onLeft=!!a
  if(a&&b){
    // A raised heel shifts the support point from the ankle to the toe.
    const lx=left.lift>1?left.toe[0]:f.limbs[2]![1][0]
    const rx=right.lift>1?right.toe[0]:f.limbs[3]![1][0]
    const balance=lerp(f.hip,f.neck,.32)[0]-(lx+rx)/2
    if(Math.abs(balance)<=.08*Math.abs(rx-lx))return '两脚之间'
    onLeft=balance<0
  }
  const lift=(onLeft?left:right)!.lift
  return (onLeft?'左':'右')+(lift>1?'脚前掌':lift< -1?'脚后跟':'脚掌')
}

export function grip(f:Figure):string {
  const line=cordPoints(f)
  if(!line.length)return '还未牵起'
  if(f.pin)return '定住一处'
  const first=line[0]!, last=line[line.length-1]!
  let length=0
  for(let i=1;i<line.length;i++)length+=len(sub(line[i]!,line[i-1]!))
  const slack=length-len(sub(last,first))
  if(slack<12)return '双手绷紧'
  if(line.some(p=>p[1]<Math.min(first[1],last[1])-8))return '向上挑起'
  if(Math.abs(first[1]-last[1])>105)return (first[1]<last[1]?'左':'右')+'手高提'
  if(slack>90)return '任它垂落'
  return '松松牵着'
}
