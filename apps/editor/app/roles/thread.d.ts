type Thread = { destroy: () => void; reset: () => void }
export function mountThread(root: SVGSVGElement, cfg: object): Thread
export function mountDance(root: SVGSVGElement, source: SVGSVGElement, host: HTMLElement): Thread
export function mountFoyer(root: SVGGElement): () => void
