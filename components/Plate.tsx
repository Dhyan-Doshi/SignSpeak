import React from 'react'

interface PlateProps {
  letter?: string
  plateNumber?: string
  figNumber?: string
  caption?: string
}

export default function Plate({
  letter = 'A',
  plateNumber = 'PLATE I',
  figNumber = 'FIG. 1',
  caption = 'THE LETTER A',
}: PlateProps) {
  return (
    <div className="w-full max-w-[460px] aspect-[4/4.5] sm:aspect-[4/4.3] bg-[var(--panel)] border border-[var(--rule)] p-6 sm:p-8 flex flex-col justify-between select-none">
      {/* Top caption */}
      <div className="flex items-center justify-between text-[11px] font-sans tracking-[0.08em] uppercase text-[var(--muted)]">
        <span>{plateNumber}</span>
      </div>

      {/* Large specimen glyph */}
      <div className="flex-1 flex items-center justify-center py-2">
        <span
          className="font-serif text-[180px] sm:text-[230px] md:text-[270px] leading-none text-[var(--ink)] font-normal select-none pointer-events-none"
          style={{ fontVariantNumeric: 'lining-nums' }}
        >
          {letter}
        </span>
      </div>

      {/* Bottom captions */}
      <div className="flex items-center justify-between text-[11px] font-sans tracking-[0.08em] uppercase text-[var(--muted)] border-t border-[var(--rule)] pt-4 mt-2">
        <span>{caption}</span>
        <span>{figNumber}</span>
      </div>
    </div>
  )
}
