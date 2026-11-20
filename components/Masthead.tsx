'use client'

import React from 'react'
import Link from 'next/link'

interface MastheadProps {
  onNavigate?: (view: 'home' | 'recognize') => void
  currentView?: 'home' | 'recognize'
}

export default function Masthead({ onNavigate, currentView = 'home' }: MastheadProps) {
  const handleNav = (view: 'home' | 'recognize', hash?: string) => {
    if (onNavigate) {
      onNavigate(view)
      if (hash && typeof window !== 'undefined') {
        setTimeout(() => {
          const el = document.getElementById(hash)
          if (el) el.scrollIntoView({ behavior: 'smooth' })
        }, 50)
      }
    }
  }

  return (
    <header className="w-full bg-[var(--bg)] pt-6">
      <div className="max-w-[1200px] mx-auto px-6 sm:px-10 pb-5 flex items-center justify-between">
        {/* Wordmark */}
        <Link
          href="/"
          onClick={(e) => {
            if (onNavigate) {
              e.preventDefault()
              handleNav('home')
            }
          }}
          className="text-[23px] tracking-[-0.01em] text-[var(--ink)] no-underline font-serif select-none"
        >
          <span>Sign</span>
          <span className="italic">Speak</span>
        </Link>

        {/* Navigation links */}
        <nav className="flex items-center gap-6 sm:gap-9 font-serif text-[15px]">
          <Link
            href="/#how-it-works"
            onClick={(e) => {
              if (onNavigate) {
                e.preventDefault()
                handleNav('home', 'how-it-works')
              }
            }}
            className="text-[var(--ink)] hover:text-[var(--accent)] transition-colors no-underline hidden sm:inline-block"
          >
            How it works
          </Link>

          <Link
            href="/#limitations"
            onClick={(e) => {
              if (onNavigate) {
                e.preventDefault()
                handleNav('home', 'limitations')
              }
            }}
            className="text-[var(--ink)] hover:text-[var(--accent)] transition-colors no-underline hidden sm:inline-block"
          >
            Limitations
          </Link>

          <Link
            href="/recognize"
            onClick={(e) => {
              if (onNavigate) {
                e.preventDefault()
                handleNav('recognize')
              }
            }}
            className="text-[var(--accent)] hover:opacity-80 transition-opacity no-underline flex items-center gap-1 font-serif text-[15px]"
          >
            Open recognizer <span aria-hidden="true">→</span>
          </Link>
        </nav>
      </div>

      {/* Double hairline rule */}
      <div className="masthead-double-rule" />
    </header>
  )
}
