'use client'

import React from 'react'
import Masthead from '@/components/Masthead'
import Recognizer from '@/components/Recognizer'
import Footer from '@/components/Footer'

export default function RecognizePage() {
  return (
    <div className="min-h-screen flex flex-col justify-between bg-[var(--bg)] text-[var(--ink)]">
      <div>
        <Masthead currentView="recognize" />
        <main>
          <Recognizer />
        </main>
      </div>
      <Footer />
    </div>
  )
}
