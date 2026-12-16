export const dimensions = [
  ['event', '剧本事件'],
  ['space', '限定时空'],
  ['goal', '主角任务'],
  ['opponent', '对手关系'],
  ['practice', '表演练习'],
  ['emotion', '情绪练习'],
] as const

export type Dimension = (typeof dimensions)[number][0]
