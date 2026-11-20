'use client'

import React, { useEffect, useState } from 'react'
import { Trash2, RefreshCw, X, Check, Edit3, Image as ImageIcon } from 'lucide-react'

interface FeedbackStats {
  total_samples: number
  confirmed_count: number
  corrected_count: number
  class_counts: Record<string, number>
  classes: string[]
  storage_path: string
}

interface FeedbackSample {
  id: string
  relative_path: string
  class_label: string
  predicted_label: string
  confidence: number
  source: 'confirmed' | 'corrected'
  timestamp: string
  width: number
  height: number
  image_url: string
}

interface DatasetReviewProps {
  onClose: () => void
}

export default function DatasetReview({ onClose }: DatasetReviewProps) {
  const [stats, setStats] = useState<FeedbackStats | null>(null)
  const [samples, setSamples] = useState<FeedbackSample[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedFilter, setSelectedFilter] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const fetchStatsAndSamples = async () => {
    setLoading(true)
    try {
      const statsRes = await fetch('http://127.0.0.1:8000/feedback/stats')
      if (statsRes.ok) {
        const statsData = await statsRes.json()
        setStats(statsData)
      }

      const url = selectedFilter
        ? `http://127.0.0.1:8000/feedback/samples?limit=60&class_label=${encodeURIComponent(selectedFilter)}`
        : 'http://127.0.0.1:8000/feedback/samples?limit=60'
      const samplesRes = await fetch(url)
      if (samplesRes.ok) {
        const samplesData = await samplesRes.json()
        setSamples(samplesData.samples || [])
      }
    } catch (err) {
      console.warn('Failed to fetch dataset review:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStatsAndSamples()
  }, [selectedFilter])

  const handleDelete = async (sampleId: string) => {
    if (deletingId) return
    setDeletingId(sampleId)
    try {
      const res = await fetch(`http://127.0.0.1:8000/feedback/samples/${sampleId}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        setSamples((prev) => prev.filter((s) => s.id !== sampleId))
        // Refresh stats
        const statsRes = await fetch('http://127.0.0.1:8000/feedback/stats')
        if (statsRes.ok) {
          const statsData = await statsRes.json()
          setStats(statsData)
        }
      }
    } catch (err) {
      console.error('Delete error:', err)
    } finally {
      setDeletingId(null)
    }
  }

  const maxClassCount = stats
    ? Math.max(1, ...Object.values(stats.class_counts))
    : 1

  return (
    <div className="w-full bg-[var(--panel)] border border-[var(--rule)] p-6 sm:p-8 mt-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[var(--rule)] pb-5 mb-6">
        <div>
          <span className="ui-label block mb-1">DATASET VISIBILITY</span>
          <h2 className="font-serif text-[28px] sm:text-[32px] font-normal text-[var(--ink)] m-0">
            Webcam Training Samples
          </h2>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={fetchStatsAndSamples}
            disabled={loading}
            className="btn-quiet flex items-center gap-1.5 text-[11px] font-sans tracking-[0.08em] uppercase text-[var(--muted)] hover:text-[var(--ink)]"
            title="Refresh statistics"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            REFRESH
          </button>
          <button
            onClick={onClose}
            className="btn-quiet p-1 text-[var(--muted)] hover:text-[var(--ink)]"
            title="Close review"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="border border-[var(--rule)] bg-[var(--bg)] p-4 flex flex-col justify-between">
          <span className="ui-label text-[10px]">TOTAL SAVED SAMPLES</span>
          <span className="font-serif text-[36px] text-[var(--ink)] mt-2">
            {stats ? stats.total_samples : '—'}
          </span>
          <span className="text-[12px] font-serif text-[var(--muted)] mt-1">
            Persisted in data/feedback/images
          </span>
        </div>

        <div className="border border-[var(--rule)] bg-[var(--bg)] p-4 flex flex-col justify-between">
          <span className="ui-label text-[10px]">CONFIRMED SAMPLES</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="font-serif text-[36px] text-[var(--ink)]">
              {stats ? stats.confirmed_count : '—'}
            </span>
            <Check size={16} className="text-[#00FF00]" />
          </div>
          <span className="text-[12px] font-serif text-[var(--muted)] mt-1">
            Model prediction verified as correct
          </span>
        </div>

        <div className="border border-[var(--rule)] bg-[var(--bg)] p-4 flex flex-col justify-between">
          <span className="ui-label text-[10px]">USER-CORRECTED SAMPLES</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="font-serif text-[36px] text-[var(--ink)]">
              {stats ? stats.corrected_count : '—'}
            </span>
            <Edit3 size={16} className="text-[var(--accent)]" />
          </div>
          <span className="text-[12px] font-serif text-[var(--muted)] mt-1">
            User manually corrected model mispredictions
          </span>
        </div>
      </div>

      {/* 29-Class Distribution Matrix */}
      <div className="border border-[var(--rule)] bg-[var(--bg)] p-5 mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <span className="ui-label">29-CLASS SAMPLE DISTRIBUTION</span>
          <span className="text-[12px] font-serif italic text-[var(--muted)]">
            Click any class to filter samples · Highlighted classes need more training data
          </span>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-10 gap-2">
          {stats?.classes.map((cls) => {
            const count = stats.class_counts[cls] || 0
            const pct = Math.min(100, (count / maxClassCount) * 100)
            const isLow = count < 5
            const isSelected = selectedFilter === cls

            return (
              <button
                key={cls}
                onClick={() => setSelectedFilter(isSelected ? null : cls)}
                className={`border p-2 text-left relative overflow-hidden transition-colors rounded-[2px] ${
                  isSelected
                    ? 'border-[var(--accent)] bg-[var(--panel)]'
                    : 'border-[var(--rule)] bg-[var(--panel)] hover:border-[var(--ink)]'
                }`}
              >
                {/* Visual bar fill */}
                <div
                  className="absolute bottom-0 left-0 right-0 bg-[var(--rule)] opacity-40 transition-all pointer-events-none"
                  style={{ height: `${pct}%` }}
                />

                <div className="relative z-10 flex items-baseline justify-between">
                  <span className="font-serif text-[18px] text-[var(--ink)] leading-none">
                    {cls}
                  </span>
                  <span className="font-sans text-[11px] text-[var(--muted)]">
                    {count}
                  </span>
                </div>

                {isLow && (
                  <span className="relative z-10 block text-[9px] font-sans uppercase tracking-wider text-[var(--accent)] mt-1">
                    Needs data
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {selectedFilter && (
          <div className="mt-3 pt-3 border-t border-[var(--rule)] flex items-center justify-between text-[12px] font-serif">
            <span>
              Filtered to class: <strong className="text-[var(--ink)] font-normal">{selectedFilter}</strong>
            </span>
            <button
              onClick={() => setSelectedFilter(null)}
              className="text-[var(--accent)] hover:underline"
            >
              Clear filter
            </button>
          </div>
        )}
      </div>

      {/* Recent Samples Gallery */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <span className="ui-label">
            {selectedFilter ? `SAMPLES FOR CLASS '${selectedFilter}'` : 'RECENT COLLECTED SAMPLES (128×128 RGB)'}
          </span>
          <span className="text-[12px] font-serif text-[var(--muted)]">
            {samples.length} items shown
          </span>
        </div>

        {samples.length === 0 ? (
          <div className="border border-[var(--rule)] bg-[var(--bg)] p-8 text-center text-[var(--muted)] font-serif">
            <ImageIcon size={28} className="mx-auto mb-2 opacity-50" />
            <p className="m-0 text-[14px]">
              No samples saved yet. Enter Feedback Mode, show a sign, and click Confirm or Correct.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
            {samples.map((s) => (
              <div
                key={s.id}
                className="border border-[var(--rule)] bg-[var(--bg)] p-2.5 flex flex-col justify-between group relative"
              >
                {/* 128x128 Preview Image */}
                <div className="w-full aspect-square bg-black border border-[var(--rule)] overflow-hidden mb-2">
                  <img
                    src={s.image_url}
                    alt={`Sign ${s.class_label}`}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>

                {/* Details */}
                <div>
                  <div className="flex items-baseline justify-between mb-1">
                    <span className="font-serif text-[20px] text-[var(--ink)] leading-none">
                      {s.class_label}
                    </span>
                    <span
                      className={`text-[9px] font-sans uppercase tracking-wider px-1 py-0.5 rounded-[2px] ${
                        s.source === 'confirmed'
                          ? 'bg-[#00FF00]/10 text-[#00FF00] border border-[#00FF00]/30'
                          : 'bg-[var(--accent)]/10 text-[var(--accent)] border border-[var(--accent)]/30'
                      }`}
                    >
                      {s.source}
                    </span>
                  </div>

                  {s.source === 'corrected' && (
                    <span className="block text-[10px] font-serif text-[var(--muted)] truncate">
                      Was predicted: {s.predicted_label}
                    </span>
                  )}

                  <span className="block text-[9px] font-sans text-[var(--muted)] mt-1 truncate">
                    {new Date(s.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </div>

                {/* Delete action */}
                <button
                  onClick={() => handleDelete(s.id)}
                  disabled={deletingId === s.id}
                  className="mt-2 w-full py-1 text-[10px] font-sans uppercase tracking-wider text-[var(--muted)] hover:text-red-400 border border-transparent hover:border-red-400/30 transition-colors flex items-center justify-center gap-1"
                  title="Delete sample"
                >
                  <Trash2 size={11} />
                  <span>{deletingId === s.id ? 'Deleting...' : 'Delete'}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
