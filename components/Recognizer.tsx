'use client'

import React, { useEffect, useState, useRef, useCallback } from 'react'
import { RotateCcw, Check, Edit3, X, Database, Camera, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react'
import DatasetReview from './DatasetReview'

// Standard MediaPipe hand 21-landmark connectivity graph
const HAND_CONNECTIONS: [number, number][] = [
  // Thumb
  [0, 1], [1, 2], [2, 3], [3, 4],
  // Index
  [0, 5], [5, 6], [6, 7], [7, 8],
  // Middle
  [9, 10], [10, 11], [11, 12],
  // Ring
  [13, 14], [14, 15], [15, 16],
  // Pinky
  [0, 17], [17, 18], [18, 19], [19, 20],
  // Palm knuckles
  [5, 9], [9, 13], [13, 17],
]

// Canonical 29 classes matching reports/class_mapping.json
const CANONICAL_CLASSES: string[] = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
  'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
  'del', 'nothing', 'space',
]

/**
 * SignFrame-style hand localization and 1:1 aspect-ratio square cropping.
 * Produces exactly 128x128 input for CNN inference.
 */
function extractSignFrameRoi(
  video: HTMLVideoElement,
  landmarks: Array<{ x: number; y: number }>,
  videoWidth: number,
  videoHeight: number,
  cropCanvas: HTMLCanvasElement,
  outCanvas: HTMLCanvasElement,
  paddingRatio: number = 0.25,
  minPaddingPx: number = 20
): { success: boolean; box?: { x: number; y: number; side: number } } {
  if (!landmarks || landmarks.length === 0) return { success: false }

  let minX = Infinity, maxX = -Infinity
  let minY = Infinity, maxY = -Infinity
  for (const lm of landmarks) {
    const px = Math.max(0, Math.min(videoWidth, lm.x * videoWidth))
    const py = Math.max(0, Math.min(videoHeight, lm.y * videoHeight))
    if (px < minX) minX = px
    if (px > maxX) maxX = px
    if (py < minY) minY = py
    if (py > maxY) maxY = py
  }

  const handW = maxX - minX
  const handH = maxY - minY
  const maxDim = Math.max(handW, handH)

  if (maxDim < 15 || handW <= 0 || handH <= 0) {
    return { success: false }
  }

  const centerX = (minX + maxX) / 2
  const centerY = (minY + maxY) / 2
  const padding = Math.max(minPaddingPx, maxDim * paddingRatio)
  const side = Math.round(maxDim + padding * 2)

  const srcX = Math.round(centerX - side / 2)
  const srcY = Math.round(centerY - side / 2)

  const validX1 = Math.max(0, srcX)
  const validY1 = Math.max(0, srcY)
  const validX2 = Math.min(videoWidth, srcX + side)
  const validY2 = Math.min(videoHeight, srcY + side)
  const validW = validX2 - validX1
  const validH = validY2 - validY1

  if (validW <= 0 || validH <= 0) {
    return { success: false }
  }

  cropCanvas.width = side
  cropCanvas.height = side
  const cropCtx = cropCanvas.getContext('2d')
  if (!cropCtx) return { success: false }

  // Fill canvas with neutral studio tint to handle boundaries cleanly
  cropCtx.fillStyle = '#705b70'
  cropCtx.fillRect(0, 0, side, side)

  const destX = validX1 - srcX
  const destY = validY1 - srcY
  cropCtx.drawImage(
    video,
    validX1, validY1, validW, validH,
    destX, destY, validW, validH
  )

  outCanvas.width = 128
  outCanvas.height = 128
  const outCtx = outCanvas.getContext('2d')
  if (!outCtx) return { success: false }

  outCtx.imageSmoothingEnabled = true
  outCtx.imageSmoothingQuality = 'high'
  outCtx.drawImage(cropCanvas, 0, 0, side, side, 0, 0, 128, 128)

  return { success: true, box: { x: srcX, y: srcY, side } }
}

/**
 * Draws the real-time green hand detection overlay:
 * 1. Corner marks only for ROI
 * 2. 21 MediaPipe hand landmarks as small green dots
 * 3. Connecting landmark lines in green
 */
function drawHandOverlay(
  canvas: HTMLCanvasElement,
  video: HTMLVideoElement,
  landmarks: Array<{ x: number; y: number }> | null | undefined
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const width = video.videoWidth
  const height = video.videoHeight
  if (!width || !height) {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    return
  }

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height)
  if (!landmarks || landmarks.length === 0) return

  let minX = Infinity, maxX = -Infinity
  let minY = Infinity, maxY = -Infinity
  for (const lm of landmarks) {
    const px = lm.x * width
    const py = lm.y * height
    if (px < minX) minX = px
    if (px > maxX) maxX = px
    if (py < minY) minY = py
    if (py > maxY) maxY = py
  }

  const handW = maxX - minX
  const handH = maxY - minY
  if (handW > 5 && handH > 5) {
    const padX = Math.max(16, handW * 0.18)
    const padY = Math.max(16, handH * 0.18)
    const boxX = Math.max(0, minX - padX)
    const boxY = Math.max(0, minY - padY)
    const boxW = Math.min(width - boxX, (maxX + padX) - boxX)
    const boxH = Math.min(height - boxY, (maxY + padY) - boxY)

    const cLen = Math.min(26, Math.min(boxW, boxH) * 0.28)

    ctx.save()
    ctx.strokeStyle = '#00FF00'
    ctx.lineWidth = 2.5
    ctx.lineCap = 'square'
    ctx.shadowColor = 'rgba(0, 255, 0, 0.45)'
    ctx.shadowBlur = 6

    ctx.beginPath()
    // Top-Left corner ┌
    ctx.moveTo(boxX, boxY + cLen)
    ctx.lineTo(boxX, boxY)
    ctx.lineTo(boxX + cLen, boxY)

    // Top-Right corner ┐
    ctx.moveTo(boxX + boxW - cLen, boxY)
    ctx.lineTo(boxX + boxW, boxY)
    ctx.lineTo(boxX + boxW, boxY + cLen)

    // Bottom-Left corner └
    ctx.moveTo(boxX, boxY + boxH - cLen)
    ctx.lineTo(boxX, boxY + boxH)
    ctx.lineTo(boxX + cLen, boxY + boxH)

    // Bottom-Right corner ┘
    ctx.moveTo(boxX + boxW - cLen, boxY + boxH)
    ctx.lineTo(boxX + boxW, boxY + boxH)
    ctx.lineTo(boxX + boxW, boxY + boxH - cLen)

    ctx.stroke()
    ctx.restore()
  }

  // Draw connecting landmark lines in bright green
  ctx.save()
  ctx.strokeStyle = '#00FF00'
  ctx.lineWidth = 3.5
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.shadowColor = 'rgba(0, 255, 0, 0.5)'
  ctx.shadowBlur = 6
  for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
    const p1 = landmarks[startIdx]
    const p2 = landmarks[endIdx]
    if (p1 && p2) {
      ctx.beginPath()
      ctx.moveTo(p1.x * width, p1.y * height)
      ctx.lineTo(p2.x * width, p2.y * height)
      ctx.stroke()
    }
  }
  ctx.restore()

  // Draw 21 landmark dots in bright green with crisp dark outline
  ctx.save()
  ctx.fillStyle = '#00FF00'
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)'
  ctx.lineWidth = 1.5
  ctx.shadowColor = 'rgba(0, 255, 0, 0.6)'
  ctx.shadowBlur = 6
  for (const lm of landmarks) {
    ctx.beginPath()
    ctx.arc(lm.x * width, lm.y * height, 5, 0, 2 * Math.PI)
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()
}

type ModeTab = 'live' | 'feedback' | 'review'
type DevMockState = 'live' | 'camera_off' | 'looking_for_hand' | 'hand_found_sample' | 'confident_b' | 'uncertain_k' | 'message_demo'

interface FeedbackCandidate {
  blob: Blob
  dataUrl: string
  predictedLabel: string
  confidence: number
  isRoi: boolean
  timestamp: string
  isSaved?: boolean
  savedLabel?: string
  savedSource?: 'confirmed' | 'corrected'
}

export default function Recognizer() {
  const [activeTab, setActiveTab] = useState<ModeTab>('feedback')
  const [camera, setCamera] = useState(false)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [permissionError, setPermissionError] = useState<string | null>(null)
  const [handStatus, setHandStatus] = useState<'IDLE' | 'DETECTED' | 'NO_HAND_DETECTED'>('IDLE')
  const [prediction, setPrediction] = useState<{ label: string; confidence: number } | null>(null)
  const [stableLetter, setStableLetter] = useState<string | null>(null)
  const [message, setMessage] = useState<string>('')
  const [isPredicting, setIsPredicting] = useState(false)

  // Feedback collection state
  const [currentCandidate, setCurrentCandidate] = useState<FeedbackCandidate | null>(null)
  const [isSavingFeedback, setIsSavingFeedback] = useState(false)
  const [showClassPicker, setShowClassPicker] = useState(false)
  const [totalSavedSamples, setTotalSavedSamples] = useState<number>(0)
  const [saveSuccessNotice, setSaveSuccessNotice] = useState<string | null>(null)

  // Dev state overrides
  const [devState, setDevState] = useState<DevMockState>('live')
  const [devMenuOpen, setDevMenuOpen] = useState(false)

  const videoRef = useRef<HTMLVideoElement>(null)
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const handLandmarkerRef = useRef<any>(null)
  const latestLandmarksRef = useRef<Array<{ x: number; y: number }> | null>(null)
  const fullCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const cropCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const outCanvasRef = useRef<HTMLCanvasElement | null>(null)

  // Consecutive frame stability tracking
  const lastCandidateRef = useRef<string | null>(null)
  const candidateCountRef = useRef<number>(0)
  const committedLetterRef = useRef<string | null>(null)

  // Refresh saved sample count
  const refreshStatsCount = useCallback(async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/feedback/stats')
      if (res.ok) {
        const data = await res.json()
        setTotalSavedSamples(data.total_samples || 0)
      }
    } catch {
      // Backend offline
    }
  }, [])

  useEffect(() => {
    refreshStatsCount()
  }, [refreshStatsCount])

  // Initialize MediaPipe HandLandmarker
  useEffect(() => {
    let active = true
    const initMediaPipe = async () => {
      try {
        const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision')
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
        )
        if (!active) return
        const landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: '/hand_landmarker.task',
            delegate: 'GPU',
          },
          runningMode: 'IMAGE',
          numHands: 1,
        })
        if (active) {
          handLandmarkerRef.current = landmarker
        }
      } catch (err) {
        console.warn('[MediaPipe] Landmarker init note:', err)
      }
    }
    initMediaPipe()
    return () => {
      active = false
    }
  }, [])

  // Attach stream to video
  useEffect(() => {
    if (!stream || !videoRef.current) return
    const video = videoRef.current
    video.srcObject = stream
    video.play().catch((err) => console.log('[Camera] video play:', err))
    return () => {
      if (video.srcObject) {
        video.srcObject = null
      }
    }
  }, [stream])

  // Real-time overlay tracking loop
  useEffect(() => {
    if (!camera || !stream || devState !== 'live') {
      if (overlayCanvasRef.current) {
        const ctx = overlayCanvasRef.current.getContext('2d')
        if (ctx) ctx.clearRect(0, 0, overlayCanvasRef.current.width, overlayCanvasRef.current.height)
      }
      latestLandmarksRef.current = null
      return
    }

    let animId: number
    let isDetecting = false
    let lastTime = 0

    const loop = (timestamp: number) => {
      const video = videoRef.current
      const canvas = overlayCanvasRef.current
      const landmarker = handLandmarkerRef.current

      if (video && canvas && landmarker && video.readyState >= 2 && video.videoWidth > 0 && !video.paused) {
        if (!isDetecting && timestamp - lastTime >= 33) {
          isDetecting = true
          lastTime = timestamp
          try {
            const results = landmarker.detect(video)
            if (results.landmarks && results.landmarks.length > 0) {
              latestLandmarksRef.current = results.landmarks[0]
              setHandStatus('DETECTED')
              drawHandOverlay(canvas, video, results.landmarks[0])
            } else {
              latestLandmarksRef.current = null
              setHandStatus('NO_HAND_DETECTED')
              drawHandOverlay(canvas, video, null)
            }
          } catch {
          } finally {
            isDetecting = false
          }
        }
      }
      animId = requestAnimationFrame(loop)
    }

    animId = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(animId)
      if (overlayCanvasRef.current) {
        const ctx = overlayCanvasRef.current.getContext('2d')
        if (ctx) ctx.clearRect(0, 0, overlayCanvasRef.current.width, overlayCanvasRef.current.height)
      }
    }
  }, [camera, stream, devState])

  // Capture frame and predict with CNN backend
  const captureAndPredict = useCallback(async () => {
    if (isPredicting || !videoRef.current || !camera || devState !== 'live') return
    const video = videoRef.current
    const width = video.videoWidth
    const height = video.videoHeight
    if (width === 0 || height === 0) return

    if (!fullCanvasRef.current) fullCanvasRef.current = document.createElement('canvas')
    if (!cropCanvasRef.current) cropCanvasRef.current = document.createElement('canvas')
    if (!outCanvasRef.current) outCanvasRef.current = document.createElement('canvas')

    const fullCanvas = fullCanvasRef.current
    fullCanvas.width = width
    fullCanvas.height = height
    const fullCtx = fullCanvas.getContext('2d')
    if (!fullCtx) return
    fullCtx.drawImage(video, 0, 0, width, height)

    let targetCanvas: HTMLCanvasElement = fullCanvas
    let isRoi = false

    if (handLandmarkerRef.current) {
      try {
        const detection = latestLandmarksRef.current
          ? { landmarks: [latestLandmarksRef.current] }
          : handLandmarkerRef.current.detect(fullCanvas)

        if (detection.landmarks && detection.landmarks.length > 0) {
          const roiResult = extractSignFrameRoi(
            video,
            detection.landmarks[0],
            width,
            height,
            cropCanvasRef.current,
            outCanvasRef.current,
            0.25,
            20
          )
          if (roiResult.success) {
            targetCanvas = outCanvasRef.current
            isRoi = true
            setHandStatus('DETECTED')
          }
        }
      } catch {
        // Fallback to full frame
      }
    }

    targetCanvas.toBlob(async (blob) => {
      if (!blob) return
      setIsPredicting(true)
      try {
        const form = new FormData()
        form.append('image', blob, isRoi ? 'roi_crop.jpg' : 'capture.jpg')
        const res = await fetch('http://127.0.0.1:8000/predict', {
          method: 'POST',
          body: form,
        })
        if (res.ok) {
          const data = await res.json()
          if (data.label) {
            setPrediction({ label: data.label, confidence: data.confidence || 0 })

            // Stash candidate for user confirmation/correction if not currently locked on a saved one
            try {
              const dataUrl = targetCanvas.toDataURL('image/jpeg', 0.9)
              setCurrentCandidate((prev) => {
                // If user hasn't confirmed/discarded the previous one and it wasn't saved, update or keep fresh
                if (prev && prev.isSaved) {
                  return prev
                }
                return {
                  blob,
                  dataUrl,
                  predictedLabel: data.label,
                  confidence: data.confidence || 0,
                  isRoi,
                  timestamp: new Date().toISOString(),
                  isSaved: false,
                }
              })
            } catch {}

            // Display-only stability smoothing filter (3 consecutive frames)
            if (data.confidence >= 0.45 && data.label !== 'nothing') {
              if (data.label === lastCandidateRef.current) {
                candidateCountRef.current += 1
              } else {
                lastCandidateRef.current = data.label
                candidateCountRef.current = 1
              }

              if (candidateCountRef.current >= 3) {
                setStableLetter(data.label)
                if (committedLetterRef.current !== data.label) {
                  committedLetterRef.current = data.label
                  if (data.label === 'space') {
                    setMessage((m) => m + ' ')
                  } else if (data.label === 'del') {
                    setMessage((m) => m.slice(0, -1))
                  } else if (data.label.length === 1 && /^[A-Z]$/i.test(data.label)) {
                    setMessage((m) => m + data.label.toUpperCase())
                  }
                }
              }
            } else {
              candidateCountRef.current = 0
              committedLetterRef.current = null
            }
          }
        }
      } catch {
        // Backend currently offline
      } finally {
        setIsPredicting(false)
      }
    }, 'image/jpeg', 0.92)
  }, [camera, isPredicting, devState])

  // Continuous prediction loop while camera is active
  useEffect(() => {
    if (!camera || devState !== 'live') return
    const interval = setInterval(() => {
      captureAndPredict()
    }, 450)
    return () => clearInterval(interval)
  }, [camera, captureAndPredict, devState])

  const startCamera = async () => {
    setPermissionError(null)
    if (!navigator.mediaDevices?.getUserMedia) {
      setPermissionError('Camera is not supported on this browser.')
      return
    }
    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      setStream(newStream)
      setCamera(true)
      setHandStatus('IDLE')
    } catch (err: any) {
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setPermissionError('Camera permission was denied. Please allow camera access in your browser settings.')
      } else {
        setPermissionError('Camera unavailable or in use by another program.')
      }
    }
  }

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((t) => t.stop())
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    latestLandmarksRef.current = null
    if (overlayCanvasRef.current) {
      const ctx = overlayCanvasRef.current.getContext('2d')
      if (ctx) ctx.clearRect(0, 0, overlayCanvasRef.current.width, overlayCanvasRef.current.height)
    }
    setStream(null)
    setCamera(false)
    setHandStatus('IDLE')
    setPrediction(null)
    setStableLetter(null)
    setCurrentCandidate(null)
  }

  // Save feedback handler (Confirm or Correct)
  const handleSaveFeedback = async (classToSave: string, source: 'confirmed' | 'corrected') => {
    if (!currentCandidate || isSavingFeedback || currentCandidate.isSaved) return

    setIsSavingFeedback(true)
    setShowClassPicker(false)

    try {
      const form = new FormData()
      form.append('image', currentCandidate.blob, 'roi_crop.jpg')
      form.append('class_label', classToSave)
      form.append('predicted_label', currentCandidate.predictedLabel)
      form.append('confidence', String(currentCandidate.confidence))
      form.append('source', source)

      const res = await fetch('http://127.0.0.1:8000/feedback/save', {
        method: 'POST',
        body: form,
      })

      if (res.ok) {
        setCurrentCandidate((prev) =>
          prev
            ? {
                ...prev,
                isSaved: true,
                savedLabel: classToSave,
                savedSource: source,
              }
            : null
        )
        setSaveSuccessNotice(
          `✓ Saved 128×128 sample for '${classToSave}' (${source === 'confirmed' ? 'Model Confirmed' : 'User Corrected'})`
        )
        refreshStatsCount()
        setTimeout(() => setSaveSuccessNotice(null), 3200)
      } else {
        const errJson = await res.json().catch(() => ({}))
        console.error('Feedback save failed:', errJson)
      }
    } catch (err) {
      console.error('Network error saving feedback sample:', err)
    } finally {
      setIsSavingFeedback(false)
    }
  }

  // Discard candidate
  const handleDiscardCandidate = () => {
    setCurrentCandidate(null)
    setShowClassPicker(false)
  }

  // Dev state overrides for inspecting all UI states cleanly
  const currentHandStatus =
    devState === 'camera_off'
      ? 'IDLE'
      : devState === 'looking_for_hand'
      ? 'NO_HAND_DETECTED'
      : devState === 'live'
      ? handStatus
      : 'DETECTED'

  const currentPrediction =
    devState === 'camera_off'
      ? null
      : devState === 'looking_for_hand'
      ? null
      : devState === 'hand_found_sample'
      ? { label: 'A', confidence: 0.519 }
      : devState === 'confident_b'
      ? { label: 'B', confidence: 0.942 }
      : devState === 'uncertain_k'
      ? { label: 'K', confidence: 0.381 }
      : devState === 'message_demo'
      ? { label: 'L', confidence: 0.78 }
      : prediction

  const currentStable =
    devState === 'confident_b'
      ? 'B'
      : devState === 'message_demo'
      ? 'L'
      : devState === 'live'
      ? stableLetter
      : null

  const displayMessage = devState === 'message_demo' ? (message ? message : 'HEL') : message

  const isReadingConfident = currentPrediction && currentPrediction.confidence >= 0.55

  return (
    <div className="w-full max-w-[1200px] mx-auto px-6 sm:px-10 py-8">
      {/* Top Header Row with Mode Selector */}
      <div className="flex flex-col lg:flex-row lg:items-baseline justify-between gap-6 pb-6 border-b border-[var(--rule)] mb-8">
        <div>
          <span className="ui-label block mb-1">§ RECOGNIZER & TRAINING COLLECTOR</span>
          <h1 className="font-serif text-[38px] sm:text-[46px] font-normal leading-tight tracking-[-0.02em] text-[var(--ink)] m-0">
            Fingerspelling, <span className="italic font-normal">live</span>
          </h1>
        </div>

        {/* Mode Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            onClick={() => setActiveTab('feedback')}
            className={`px-3 py-1.5 text-[11px] font-sans tracking-[0.08em] uppercase rounded-[2px] transition-colors border ${
              activeTab === 'feedback'
                ? 'bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)] font-semibold'
                : 'bg-[var(--panel)] text-[var(--muted)] border-[var(--rule)] hover:text-[var(--ink)]'
            }`}
          >
            ✦ FEEDBACK & COLLECTION
          </button>

          <button
            onClick={() => setActiveTab('live')}
            className={`px-3 py-1.5 text-[11px] font-sans tracking-[0.08em] uppercase rounded-[2px] transition-colors border ${
              activeTab === 'live'
                ? 'bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)] font-semibold'
                : 'bg-[var(--panel)] text-[var(--muted)] border-[var(--rule)] hover:text-[var(--ink)]'
            }`}
          >
            ◉ LIVE INSTRUMENT
          </button>

          <button
            onClick={() => setActiveTab('review')}
            className={`px-3 py-1.5 text-[11px] font-sans tracking-[0.08em] uppercase rounded-[2px] transition-colors border flex items-center gap-1.5 ${
              activeTab === 'review'
                ? 'bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)] font-semibold'
                : 'bg-[var(--panel)] text-[var(--muted)] border-[var(--rule)] hover:text-[var(--ink)]'
            }`}
          >
            <Database size={12} />
            <span>DATASET PROGRESS ({totalSavedSamples})</span>
          </button>
        </div>
      </div>

      {/* Dataset Review Modal / Panel View */}
      {activeTab === 'review' ? (
        <DatasetReview onClose={() => setActiveTab('feedback')} />
      ) : (
        <>
          {/* Status Sub-Header */}
          <div className="flex items-center justify-between pb-6 text-[12px] font-sans tracking-[0.08em] uppercase select-none">
            <span className="text-[var(--muted)]">
              MODE: {activeTab === 'feedback' ? 'WEBCAM PRACTICE & FEEDBACK' : 'LIVE INSTRUMENT'}
            </span>

            {/* Live Camera/Hand Status indicator */}
            {devState === 'camera_off' || (!camera && devState === 'live') ? (
              <span className="text-[var(--muted)] flex items-center">
                <span className="inline-block w-2 h-2 rounded-full bg-[var(--muted)] mr-2" />
                CAMERA OFF
              </span>
            ) : currentHandStatus === 'DETECTED' ? (
              <span className="text-[var(--ink)] flex items-center">
                <span className="inline-block w-2 h-2 rounded-full bg-[#00FF00] mr-2" />
                HAND FOUND
              </span>
            ) : (
              <span className="text-[var(--muted)] flex items-center">
                <span className="inline-block w-2 h-2 rounded-full bg-[#00FF00] opacity-60 mr-2" />
                LOOKING FOR A HAND...
              </span>
            )}
          </div>

          {/* Main 2-Column Row (7 / 5 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left Column (7 cols): LIVE CAMERA */}
            <div className="lg:col-span-7 flex flex-col">
              <span className="ui-label block mb-3">LIVE CAMERA</span>

              {/* Camera Frame */}
              <div className="relative w-full aspect-[4/3] bg-[var(--panel)] border border-[var(--rule)] overflow-hidden flex items-center justify-center">
                {camera && devState === 'live' ? (
                  <>
                    <video
                      ref={videoRef}
                      className="w-full h-full object-cover"
                      autoPlay
                      playsInline
                      muted
                      style={{ transform: 'scaleX(-1)' }}
                    />
                    <canvas
                      ref={overlayCanvasRef}
                      className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                      style={{ transform: 'scaleX(-1)' }}
                    />
                  </>
                ) : devState === 'hand_found_sample' || devState === 'confident_b' || devState === 'uncertain_k' || devState === 'message_demo' ? (
                  // Mock visual demonstration matching reference image
                  <div className="relative w-full h-full flex items-center justify-center bg-[var(--panel)]">
                    <svg className="w-[60%] h-[60%]" viewBox="0 0 200 200" fill="none">
                      {/* Bracket corners in green */}
                      <path d="M 35 60 L 35 45 L 50 45" stroke="#00FF00" strokeWidth="1.5" fill="none" />
                      <path d="M 165 60 L 165 45 L 150 45" stroke="#00FF00" strokeWidth="1.5" fill="none" />
                      <path d="M 35 140 L 35 155 L 50 155" stroke="#00FF00" strokeWidth="1.5" fill="none" />
                      <path d="M 165 140 L 165 155 L 150 155" stroke="#00FF00" strokeWidth="1.5" fill="none" />

                      {/* Stylized hand skeleton in green */}
                      <circle cx="100" cy="140" r="3" fill="#00FF00" />
                      <circle cx="60" cy="115" r="3" fill="#00FF00" />
                      <circle cx="80" cy="120" r="3" fill="#00FF00" />
                      <circle cx="130" cy="120" r="3" fill="#00FF00" />
                      <circle cx="135" cy="100" r="3" fill="#00FF00" />
                      <circle cx="80" cy="75" r="3" fill="#00FF00" />
                      <circle cx="100" cy="70" r="3" fill="#00FF00" />
                      <circle cx="120" cy="70" r="3" fill="#00FF00" />

                      <path d="M 100 140 L 60 115" stroke="#00FF00" strokeWidth="1.2" />
                      <path d="M 100 140 L 80 120 L 80 75" stroke="#00FF00" strokeWidth="1.2" />
                      <path d="M 100 140 L 100 70" stroke="#00FF00" strokeWidth="1.2" />
                      <path d="M 100 140 L 120 70" stroke="#00FF00" strokeWidth="1.2" />
                      <path d="M 100 140 L 130 120 L 135 100" stroke="#00FF00" strokeWidth="1.2" />
                    </svg>
                  </div>
                ) : (
                  <div className="text-center p-6 max-w-sm">
                    {permissionError ? (
                      <p className="font-serif text-[14px] text-[var(--muted)] leading-relaxed m-0">
                        {permissionError}
                      </p>
                    ) : (
                      <p className="font-serif text-[15px] text-[var(--muted)] leading-relaxed m-0">
                        Camera preview inactive. Position your hand against a plain background.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Under Camera Frame */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-4 pt-1">
                <span className="font-serif text-[14px] text-[var(--muted)] leading-normal">
                  Keep your whole hand in frame, against a plain background.
                </span>

                {camera && devState === 'live' ? (
                  <button onClick={stopCamera} className="btn-primary self-start sm:self-auto">
                    STOP CAMERA
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setDevState('live')
                      startCamera()
                    }}
                    className="btn-primary self-start sm:self-auto"
                  >
                    START CAMERA
                  </button>
                )}
              </div>
            </div>

            {/* Right Column (5 cols): RECOGNITION & FEEDBACK PANEL */}
            <div className="lg:col-span-5 flex flex-col lg:border-l lg:border-[var(--rule)] lg:pl-10">
              <span className="ui-label block mb-3">PREDICTED LETTER</span>

              {/* Specimen Letter Plate Box */}
              <div className="w-full h-[230px] sm:h-[260px] bg-[var(--panel)] border border-[var(--rule)] flex items-center justify-center select-none">
                <span
                  className={`font-serif text-[160px] sm:text-[200px] leading-none transition-colors duration-150 ${
                    isReadingConfident ? 'text-[var(--ink)]' : 'text-[var(--muted)] opacity-60'
                  }`}
                >
                  {currentPrediction ? currentPrediction.label : '—'}
                </span>
              </div>

              {/* Confidence and Qualitative Reading */}
              <div className="mt-5">
                <div className="flex items-baseline justify-between mb-2">
                  <span className="ui-label">MODEL CONFIDENCE</span>
                  <span className="font-serif text-[26px] text-[var(--ink)]">
                    {currentPrediction ? `${(currentPrediction.confidence * 100).toFixed(1)}%` : '—'}
                  </span>
                </div>

                {/* Hairline 2px progress bar */}
                <div className="w-full h-[2px] bg-[var(--rule)] relative overflow-hidden">
                  <div
                    className="h-full bg-[var(--ink)] transition-all duration-200"
                    style={{
                      width: currentPrediction ? `${Math.min(100, currentPrediction.confidence * 100)}%` : '0%',
                    }}
                  />
                </div>

                {/* Qualitative note */}
                <p className="font-serif italic text-[14px] text-[var(--muted)] mt-2 mb-0">
                  {currentPrediction
                    ? isReadingConfident
                      ? 'Clear reading.'
                      : 'Not sure. Try holding the sign steadier.'
                    : 'Show a hand to begin.'}
                </p>
              </div>

              {/* Feedback Collection Drawer (Active in Feedback Mode) */}
              {activeTab === 'feedback' && (
                <div className="mt-6 p-4 bg-[var(--panel)] border border-[var(--rule)] rounded-[2px]">
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-[var(--rule)]">
                    <span className="ui-label text-[10px]">WEBCAM SAMPLE FEEDBACK</span>
                    <span className="text-[11px] font-sans uppercase tracking-wider text-[var(--accent)]">
                      {currentCandidate?.isRoi ? '128×128 Hand ROI' : 'Full-Frame Crop'}
                    </span>
                  </div>

                  {saveSuccessNotice && (
                    <div className="mb-3 p-2 bg-[#00FF00]/10 border border-[#00FF00]/30 text-[#00FF00] text-[12px] font-serif flex items-center gap-2">
                      <CheckCircle2 size={15} />
                      <span>{saveSuccessNotice}</span>
                    </div>
                  )}

                  {currentCandidate ? (
                    <div>
                      {/* Thumbnail & Prediction Metadata */}
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-16 h-16 bg-black border border-[var(--rule)] shrink-0 overflow-hidden">
                          <img
                            src={currentCandidate.dataUrl}
                            alt="128x128 Hand Crop"
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <span className="text-[12px] font-serif text-[var(--muted)] block">
                            Candidate Sign
                          </span>
                          <span className="font-serif text-[20px] text-[var(--ink)] leading-none block my-0.5">
                            Predicted: <strong>{currentCandidate.predictedLabel}</strong>
                          </span>
                          <span className="text-[11px] font-sans text-[var(--muted)]">
                            Confidence: {(currentCandidate.confidence * 100).toFixed(1)}%
                          </span>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      {currentCandidate.isSaved ? (
                        <div className="py-2 px-3 border border-[var(--rule)] bg-[var(--bg)] text-[12px] font-serif text-[var(--muted)] flex items-center justify-between">
                          <span>
                            Saved as <strong>{currentCandidate.savedLabel}</strong> ({currentCandidate.savedSource})
                          </span>
                          <span className="text-[10px] font-sans text-[var(--accent)] uppercase">
                            ✓ Persisted
                          </span>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            {/* 1. Confirm prediction as correct */}
                            <button
                              onClick={() => handleSaveFeedback(currentCandidate.predictedLabel, 'confirmed')}
                              disabled={isSavingFeedback}
                              className="flex-1 btn-primary py-2 text-[11px] bg-[#00FF00] hover:bg-[#00FF00]/90 text-black border-[#00FF00]"
                              title="Confirm prediction and save sample"
                            >
                              <Check size={14} />
                              <span>{isSavingFeedback ? 'SAVING...' : `CONFIRM AS ${currentCandidate.predictedLabel}`}</span>
                            </button>

                            {/* 2. Discard sample */}
                            <button
                              onClick={handleDiscardCandidate}
                              disabled={isSavingFeedback}
                              className="btn-quiet py-2 px-3 border border-[var(--rule)] text-[var(--muted)] hover:text-[var(--ink)] text-[11px]"
                              title="Discard this sample"
                            >
                              <X size={14} />
                            </button>
                          </div>

                          {/* 3. Mark incorrect and select actual class */}
                          <button
                            onClick={() => setShowClassPicker((p) => !p)}
                            disabled={isSavingFeedback}
                            className="w-full py-2 px-3 border border-[var(--rule)] bg-[var(--bg)] hover:border-[var(--ink)] text-[var(--ink)] font-sans text-[11px] tracking-wider uppercase transition-colors flex items-center justify-between"
                          >
                            <span className="flex items-center gap-1.5">
                              <Edit3 size={13} className="text-[var(--accent)]" />
                              <span>MARK INCORRECT · CHOOSE ACTUAL CLASS</span>
                            </span>
                            {showClassPicker ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                          </button>

                          {/* 29-Class Picker Grid */}
                          {showClassPicker && (
                            <div className="p-3 border border-[var(--rule)] bg-[var(--bg)] mt-2">
                              <span className="text-[10px] font-sans uppercase tracking-wider text-[var(--muted)] block mb-2">
                                SELECT ACTUAL ASL SIGN (29 CANONICAL CLASSES):
                              </span>
                              <div className="grid grid-cols-6 sm:grid-cols-7 gap-1.5">
                                {CANONICAL_CLASSES.map((cls) => (
                                  <button
                                    key={cls}
                                    onClick={() => handleSaveFeedback(cls, 'corrected')}
                                    disabled={isSavingFeedback}
                                    className={`py-1.5 px-1 font-serif text-[15px] border transition-colors rounded-[2px] ${
                                      cls === currentCandidate.predictedLabel
                                        ? 'border-[var(--accent)] bg-[var(--panel)] text-[var(--accent)]'
                                        : 'border-[var(--rule)] bg-[var(--panel)] hover:border-[var(--ink)] text-[var(--ink)]'
                                    }`}
                                  >
                                    {cls}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="py-4 text-center text-[var(--muted)] font-serif text-[13px]">
                      {camera ? 'Hold a sign to capture and verify a sample.' : 'Start the camera to begin practice.'}
                    </div>
                  )}
                </div>
              )}

              {/* Hairline divider */}
              <div className="w-full h-[1px] bg-[var(--rule)] my-6" />

              {/* Stable Prediction Row */}
              <div className="flex items-baseline justify-between" aria-live="polite">
                <span className="ui-label">STABLE PREDICTION</span>
                <span className="font-serif text-[24px] text-[var(--ink)]">
                  {currentStable ? (
                    <span>{currentStable}</span>
                  ) : (
                    <span className="italic text-[var(--muted)] text-[20px]">Waiting...</span>
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* Full-width "YOUR MESSAGE" Strip */}
          <div className="w-full border-t border-[var(--rule)] mt-12 pt-6">
            <div className="flex items-center justify-between mb-4">
              <span className="ui-label">YOUR MESSAGE</span>

              <div className="flex items-center gap-6">
                <button
                  onClick={() => setMessage((m) => m + ' ')}
                  className="btn-quiet text-[11px] font-sans tracking-[0.08em] uppercase text-[var(--muted)] hover:text-[var(--ink)] p-0"
                >
                  SPACE
                </button>
                <button
                  onClick={() => setMessage((m) => m.slice(0, -1))}
                  className="btn-quiet text-[11px] font-sans tracking-[0.08em] uppercase text-[var(--muted)] hover:text-[var(--ink)] p-0"
                >
                  DELETE
                </button>
                {message && (
                  <button
                    onClick={() => setMessage('')}
                    className="btn-quiet text-[11px] font-sans tracking-[0.08em] uppercase text-[var(--muted)] hover:text-[var(--ink)] p-0 flex items-center gap-1"
                    title="Clear message"
                  >
                    <RotateCcw size={11} /> CLEAR
                  </button>
                )}
              </div>
            </div>

            {/* Message Letters Box */}
            <div className="min-h-[70px] py-2 flex items-center font-serif text-[42px] sm:text-[54px] text-[var(--ink)] tracking-[0.02em] select-text">
              {displayMessage ? (
                <span>
                  {displayMessage}
                  <span className="accent-caret" aria-hidden="true" />
                </span>
              ) : (
                <span className="italic text-[var(--muted)] text-[24px] sm:text-[34px]">
                  Your message will appear here...
                  <span className="accent-caret" aria-hidden="true" />
                </span>
              )}
            </div>
          </div>
        </>
      )}

      {/* Discrete Dev State Switcher */}
      <div className="fixed bottom-4 right-4 z-50">
        <div className="relative">
          <button
            onClick={() => setDevMenuOpen((o) => !o)}
            className="text-[10px] font-sans tracking-wider uppercase bg-[var(--panel)] border border-[var(--rule)] text-[var(--muted)] hover:text-[var(--ink)] px-2.5 py-1.5 rounded-[2px]"
          >
            § Dev States
          </button>

          {devMenuOpen && (
            <div className="absolute bottom-full right-0 mb-2 w-64 bg-[var(--panel)] border border-[var(--rule)] p-2 shadow-2xl flex flex-col gap-1 text-[11px] font-sans">
              <span className="text-[9px] uppercase tracking-wider text-[var(--muted)] px-2 py-1">
                Simulate UI States
              </span>
              <button
                onClick={() => {
                  setDevState('live')
                  setDevMenuOpen(false)
                }}
                className={`text-left px-2 py-1.5 rounded-[2px] transition-colors ${
                  devState === 'live' ? 'bg-[var(--rule)] text-[var(--ink)]' : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                • Live Webcam (Real Inference)
              </button>
              <button
                onClick={() => {
                  setDevState('hand_found_sample')
                  setDevMenuOpen(false)
                }}
                className={`text-left px-2 py-1.5 rounded-[2px] transition-colors ${
                  devState === 'hand_found_sample' ? 'bg-[var(--rule)] text-[var(--ink)]' : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                • Reference State ('A' @ 51.9%)
              </button>
              <button
                onClick={() => {
                  setDevState('confident_b')
                  setDevMenuOpen(false)
                }}
                className={`text-left px-2 py-1.5 rounded-[2px] transition-colors ${
                  devState === 'confident_b' ? 'bg-[var(--rule)] text-[var(--ink)]' : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                • Confident Reading ('B' @ 94.2%)
              </button>
              <button
                onClick={() => {
                  setDevState('uncertain_k')
                  setDevMenuOpen(false)
                }}
                className={`text-left px-2 py-1.5 rounded-[2px] transition-colors ${
                  devState === 'uncertain_k' ? 'bg-[var(--rule)] text-[var(--ink)]' : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                • Uncertain Prediction ('K' @ 38.1%)
              </button>
              <button
                onClick={() => {
                  setDevState('looking_for_hand')
                  setDevMenuOpen(false)
                }}
                className={`text-left px-2 py-1.5 rounded-[2px] transition-colors ${
                  devState === 'looking_for_hand' ? 'bg-[var(--rule)] text-[var(--ink)]' : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                • Looking for hand...
              </button>
              <button
                onClick={() => {
                  setDevState('camera_off')
                  setDevMenuOpen(false)
                }}
                className={`text-left px-2 py-1.5 rounded-[2px] transition-colors ${
                  devState === 'camera_off' ? 'bg-[var(--rule)] text-[var(--ink)]' : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                • Camera Off
              </button>
              <button
                onClick={() => {
                  setDevState('message_demo')
                  setDevMenuOpen(false)
                }}
                className={`text-left px-2 py-1.5 rounded-[2px] transition-colors ${
                  devState === 'message_demo' ? 'bg-[var(--rule)] text-[var(--ink)]' : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                • Populated Message ("HEL|")
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
