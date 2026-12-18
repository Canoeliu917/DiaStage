import { type ReactNode } from 'react'
import { Backdrop } from './scenery'
import { Ink } from './ink'
import { type Figure } from './figure'

export const weaves=['顺绕','反绕','交捻','弧捻']
export const sheetBox='15 -55 625 740'

export function Card({f,children,showFigure=true}:{f:Figure;children:ReactNode;showFigure?:boolean}){
  return <g data-drawing="">
    <rect data-paper="" x="15" y="-55" width="625" height="740" fill="#fff"/>
    {!!f.scene?.length&&<Backdrop lines={f.scene} ink={f.sceneInk}/>}
    {showFigure&&<Ink f={f} threaded/>}
    {children}
  </g>
}
