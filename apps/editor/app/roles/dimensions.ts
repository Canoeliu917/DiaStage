export const dimensions = [
  ['event', '突发事件'],
  ['space', '时间与空间'],
  ['goal', '角色目标'],
  ['opponent', '搭档对戏'],
  ['practice', '表演技巧'],
  ['emotion', '情绪变化'],
] as const

export type Dimension = (typeof dimensions)[number][0]
