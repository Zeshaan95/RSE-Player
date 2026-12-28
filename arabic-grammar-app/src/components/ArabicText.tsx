import type { ReactNode } from 'react'

const SIZES = { sm: 'text-lg', base: 'text-xl', lg: 'text-2xl', xl: 'text-2xl sm:text-3xl' }

interface Props {
  children: ReactNode
  size?: keyof typeof SIZES
  className?: string
}

/** A block of Arabic. Set `matn` for passages of the original text, which need more line spacing. */
export function ArabicText({ children, size = 'base', className = '', matn = false }: Props & { matn?: boolean }) {
  return (
    <p dir="rtl" lang="ar" className={`arabic ${matn ? 'matn' : ''} ${SIZES[size]} ${className}`}>
      {children}
    </p>
  )
}

/** Arabic inside an English line. */
export function ArabicInline({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span dir="rtl" lang="ar" className={`arabic ${className}`}>
      {children}
    </span>
  )
}

/** English text with Arabic words in it. The Arabic is set larger, so that its vowel marks can be read. */
export function MixedText({ children }: { children: string }) {
  return children.split(/([\u0600-\u06FF](?:[\u0600-\u06FF\s]*[\u0600-\u06FF])?)/).map((piece, i) =>
    i % 2 === 1 ? (
      <ArabicInline key={i} className="text-[1.25em] leading-none">
        {piece}
      </ArabicInline>
    ) : (
      piece
    ),
  )
}
