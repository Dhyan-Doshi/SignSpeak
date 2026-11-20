'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import Masthead from '@/components/Masthead'
import Plate from '@/components/Plate'
import Recognizer from '@/components/Recognizer'
import Footer from '@/components/Footer'

export default function Home() {
  const [view, setView] = useState<'home' | 'recognize'>('home')

  if (view === 'recognize') {
    return (
      <div className="min-h-screen flex flex-col justify-between bg-[var(--bg)] text-[var(--ink)]">
        <div>
          <Masthead onNavigate={setView} currentView="recognize" />
          <main>
            <Recognizer />
          </main>
        </div>
        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[var(--bg)] text-[var(--ink)]">
      <div>
        <Masthead onNavigate={setView} currentView="home" />

        <main className="w-full max-w-[1200px] mx-auto px-6 sm:px-10">
          {/* Hero Section (Matching Image 2) */}
          <section className="pt-12 sm:pt-20 pb-16 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Column (7 cols) */}
            <div className="lg:col-span-7 flex flex-col items-start pr-0 lg:pr-4">
              <span className="ui-label block mb-4">
                AMERICAN SIGN LANGUAGE · ALPHABET
              </span>

              <h1 className="font-serif text-[56px] sm:text-[76px] lg:text-[88px] font-normal leading-[1.03] tracking-[-0.03em] text-[var(--ink)] m-0">
                Show a letter.
                <br />
                <span className="italic font-normal">See it read.</span>
              </h1>

              <p className="font-serif text-[17px] sm:text-[19px] leading-[1.65] text-[var(--muted)] mt-6 mb-8 max-w-[520px]">
                SignSpeak recognizes the American Sign Language alphabet through an ordinary webcam. No special hardware, nothing to install.
              </p>

              <div className="flex flex-wrap items-center gap-6">
                <button
                  onClick={() => setView('recognize')}
                  className="btn-primary"
                >
                  OPEN THE RECOGNIZER
                </button>

                <a
                  href="#how-it-works"
                  className="font-serif text-[15px] text-[var(--muted)] hover:text-[var(--ink)] transition-colors no-underline flex items-center gap-1.5"
                >
                  How it works <span aria-hidden="true">↓</span>
                </a>
              </div>
            </div>

            {/* Right Column (5 cols): Specimen Plate */}
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <Plate letter="A" plateNumber="PLATE I" caption="THE LETTER A" figNumber="FIG. 1" />
            </div>
          </section>

          {/* Section Divider */}
          <div className="w-full h-[1px] bg-[var(--rule)] my-12" />

          {/* § 01 HOW IT WORKS Section (Matching Image 2) */}
          <section id="how-it-works" className="py-8 scroll-mt-12">
            <span className="ui-label block mb-10">§ 01  HOW IT WORKS</span>

            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--rule)] border-t border-b border-[var(--rule)]">
              {/* Step 1 */}
              <div className="py-8 md:py-6 md:pr-8 flex flex-col">
                <span className="font-serif text-[42px] sm:text-[48px] leading-none text-[var(--ink)] mb-4 select-none">
                  1
                </span>
                <h3 className="font-serif text-[22px] font-normal text-[var(--ink)] m-0 mb-3">
                  Show your hand
                </h3>
                <p className="font-serif text-[15px] leading-relaxed text-[var(--muted)] m-0">
                  Turn on your camera and hold up one letter, with your whole hand in frame.
                </p>
              </div>

              {/* Step 2 */}
              <div className="py-8 md:py-6 md:px-8 flex flex-col">
                <span className="font-serif text-[42px] sm:text-[48px] leading-none text-[var(--ink)] mb-4 select-none">
                  2
                </span>
                <h3 className="font-serif text-[22px] font-normal text-[var(--ink)] m-0 mb-3">
                  We find it
                </h3>
                <p className="font-serif text-[15px] leading-relaxed text-[var(--muted)] m-0">
                  The hand is located and framed so only the sign itself is read.
                </p>
              </div>

              {/* Step 3 */}
              <div className="py-8 md:py-6 md:pl-8 flex flex-col">
                <span className="font-serif text-[42px] sm:text-[48px] leading-none text-[var(--ink)] mb-4 select-none">
                  3
                </span>
                <h3 className="font-serif text-[22px] font-normal text-[var(--ink)] m-0 mb-3">
                  We read the sign
                </h3>
                <p className="font-serif text-[15px] leading-relaxed text-[var(--muted)] m-0">
                  The letter appears on the plate. Some signs are still confused.
                </p>
              </div>
            </div>

            <p className="font-serif text-[13px] text-[var(--muted)] mt-6 m-0 italic">
              Built with MediaPipe 21-landmark tracking and a 128×128 convolutional neural network.
            </p>
          </section>

          {/* Section Divider */}
          <div className="w-full h-[1px] bg-[var(--rule)] my-12" />

          {/* § 02 WHAT IT CAN AND CANNOT DO (Limitations Section) */}
          <section id="limitations" className="py-8 scroll-mt-12">
            <span className="ui-label block mb-8">§ 02  WHAT IT CAN AND CANNOT DO</span>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-14">
              <div className="border border-[var(--rule)] bg-[var(--panel)] p-6 sm:p-8">
                <span className="ui-label block mb-4 text-[var(--ink)]">CAPABILITIES</span>
                <ul className="list-none p-0 m-0 space-y-4 font-serif text-[15px] text-[var(--muted)] leading-relaxed">
                  <li className="flex items-start gap-3">
                    <span className="text-[var(--accent)] select-none">•</span>
                    <span>Recognizes static hand gestures representing the 26 letters of the ASL alphabet.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-[var(--accent)] select-none">•</span>
                    <span>Extracts a clean 1:1 hand bounding crop in real time to isolate finger geometry from the rest of the frame.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-[var(--accent)] select-none">•</span>
                    <span>Processes video frames locally in the browser with zero external image storage or telemetry.</span>
                  </li>
                </ul>
              </div>

              <div className="border border-[var(--rule)] bg-[var(--panel)] p-6 sm:p-8">
                <span className="ui-label block mb-4 text-[var(--ink)]">KNOWN LIMITATIONS</span>
                <ul className="list-none p-0 m-0 space-y-4 font-serif text-[15px] text-[var(--muted)] leading-relaxed">
                  <li className="flex items-start gap-3">
                    <span className="text-[var(--muted)] select-none">•</span>
                    <span>Not a full sign language translator: does not read facial grammar, motion signs, or ASL syntax.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-[var(--muted)] select-none">•</span>
                    <span>Sensitive to poor lighting and busy background patterns. Clear contrast improves recognition.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-[var(--muted)] select-none">•</span>
                    <span>Some visually close letters (such as A and S, or M and N) may be temporarily confused.</span>
                  </li>
                </ul>
              </div>
            </div>
          </section>

          {/* Closing CTA Banner */}
          <section className="mt-16 py-12 border-t border-[var(--rule)] flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <h2 className="font-serif text-[28px] sm:text-[32px] font-normal text-[var(--ink)] m-0">
                Fingerspelling in the browser.
              </h2>
              <p className="font-serif text-[15px] text-[var(--muted)] m-0 mt-1">
                Open your webcam and test hand gestures against the CNN model.
              </p>
            </div>

            <button
              onClick={() => setView('recognize')}
              className="btn-primary self-start sm:self-auto shrink-0"
            >
              OPEN THE RECOGNIZER
            </button>
          </section>
        </main>
      </div>

      <Footer />
    </div>
  )
}
