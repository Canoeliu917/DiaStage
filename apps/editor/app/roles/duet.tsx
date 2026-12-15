import Image from 'next/image'
import styles from './duet.module.css'

// Only E01–E12 have finished illustrations. The remaining scenes use paired stage directions.
const cues: Record<string, [string, string]> = {
  E13: ['挽留', '转身'],
  E14: ['指路', '护住'],
  E15: ['相约', '回望'],
  E16: ['挪动', '指认'],
  E17: ['俯身', '试探'],
  E18: ['递出', '扶稳'],
  E19: ['伸手', '停顿'],
  E20: ['呈交', '细读'],
  E21: ['出示', '核对'],
}

export function Duet({ id, alt }: { id: string; alt: string }) {
  const pair = cues[id]
  if (!pair) {
    return <Image unoptimized width={680} height={380} src={`/visual/duets/${id}.webp`} alt={alt} />
  }
  return (
    <div className={styles.score} role="img" aria-label={`双人动作提示，${pair.join('与')}`}>
      <b>{pair[0]}</b>
      <i aria-hidden="true" />
      <b>{pair[1]}</b>
    </div>
  )
}
