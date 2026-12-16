import styles from './duet.module.css'

export function Duet({ id, alt }: { id: string; alt: string }) {
  return (
    <svg className={styles.drawing} viewBox="-12 -4 364 198" role="img" aria-label={alt}>
      <use href={`/visual/ink-stage/atlas.svg#${id}`} />
    </svg>
  )
}
