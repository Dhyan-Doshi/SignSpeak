import React from 'react'

export default function Footer() {
  return (
    <footer className="w-full border-t border-[var(--rule)] mt-24 sm:mt-32 py-10 text-[13px] text-[var(--muted)] font-serif">
      <div className="max-w-[1200px] mx-auto px-6 sm:px-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <p className="m-0 text-[var(--ink)]">
            Sign<span className="italic">Speak</span> — The ASL Alphabet Manual
          </p>
          <p className="m-0 text-[12px] text-[var(--muted)] mt-1">
            Real-time fingerspelling recognition through computer vision.
          </p>
        </div>

        <div className="flex items-center gap-6 text-[12px]">
          <span>MediaPipe Hand Landmarker</span>
          <span className="text-[var(--rule)]">/</span>
          <span>128×128 CNN</span>
          <span className="text-[var(--rule)]">/</span>
          <a
            href="https://github.com/tayyabastack/signframe-ai"
            target="_blank"
            rel="noreferrer"
            className="text-[var(--muted)] hover:text-[var(--accent)] transition-colors underline underline-offset-4"
          >
            Reference
          </a>
        </div>
      </div>
    </footer>
  )
}
