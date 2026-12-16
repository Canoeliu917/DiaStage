import type { SearchCategory } from '@/lib/diamotif-search/catalog'
import type { SearchTopic } from '@/lib/diamotif-search/search-topics'

export function searchLocation(
  text = '',
  category: SearchCategory = 'all',
  topic: SearchTopic = 'all',
) {
  const params = new URLSearchParams()
  if (text.trim()) params.set('q', text.trim())
  if (category !== 'all') params.set('category', category)
  if (topic !== 'all') params.set('topic', topic)
  return params.size ? `/?${params}` : '/'
}
