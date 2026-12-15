export const editions = [
  ['archive', '悬线档案'],
  ['notes', '剧本眉批'],
  ['score', '炭笔改稿'],
  ['company', '纸上群像'],
  ['original', '红线原版'],
] as const

export type Edition = (typeof editions)[number][0]

export function searchLocation(current: string, params = new URLSearchParams()) {
  const art = new URLSearchParams(current).get('art')
  if (art && editions.some(([id]) => id === art)) params.set('art', art)
  return params.size ? `/?${params}` : '/'
}

// The two wide layouts must be selected before the search field is painted.
export const EDITION_BOOTSTRAP = `(() => {
  let art = new URLSearchParams(location.search).get('art')
  if (!art) {
    try { art = sessionStorage.getItem('dia-art') } catch {}
  }
  if (art !== 'original') {
    document.documentElement.dataset.diaArt = ${JSON.stringify(editions.map(([id]) => id))}.includes(art) ? art : 'archive'
  }
})();`
