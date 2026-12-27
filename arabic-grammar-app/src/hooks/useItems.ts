import { useMemo } from 'react'
import { usableItems } from '@/lib/reviewQueue'
import { useReviewStore } from '@/store/reviewStore'

export function useItems() {
  const items = useReviewStore((s) => s.items)
  return useMemo(() => usableItems(items), [items])
}
