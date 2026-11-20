'use client'

import { useEffect, useState, useRef } from 'react'
import { ArrowDown, ArrowRight, AudioLines, Camera, Check, CircleHelp, Copy, Cpu, Hand, Info, Layers3, Lightbulb, Menu, Minus, Pause, Play, RotateCcw, ScanLine, ShieldCheck, Sparkles, Square, Trash2, Wifi, X } from 'lucide-react'

type View = 'home' | 'dashboard' | 'model'
const demoPredictions = ['A', 'H', 'I', 'L', 'O', 'T', 'Y']
const DEMO_MODE = false; // Set to true to enable simulated predictions (currently disabled until backend integration)
const steps = [
  { n: '01', icon: Camera, title: 'Set up your camera', body: 'Position your hand in frame. SignSpeak will guide you toward the best lighting and framing.' },
  { n: '02', icon: ScanLine, title: 'Make a sign', body: 'Hold an ASL alphabet gesture in view. Our demo workspace illustrates the recognition experience.' },
  { n: '03', icon: AudioLines, title: 'Build your message', body: 'Turn recognized letters into words, then copy or clear your message whenever you need.' },
]

function Brand({ onClick }: { onClick: () => void }) {
  return <button className="brand" onClick={onClick} aria-label="SignSpeak home"><span className="brand-mark"><Hand size={19} strokeWidth={2.1} /></span><span className="brand">sign<span className="brand-light">speak</span></span></button>
}

function Header({ view, setView }: { view: View; setView: (v: View) => void }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const nav = (target: View, label: string) => <button className={`nav-link ${view === target ? 'active' : ''}`} onClick={() => { setView(target); setMenuOpen(false) }}>{label}</button>
  return <header className="topbar"><div className="topbar-inner"><Brand onClick={() => setView('home')} /><button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">{menuOpen ? <X size={20} /> : <Menu size={20} />}</button><nav className={`main-nav ${menuOpen ? 'open' : ''}`}>{nav('home', 'Home')}{nav('home', 'How it works')}{nav('model', 'About model')}</nav><button className="button button-primary header-cta" onClick={() => setView('dashboard')}>Launch app <ArrowRight size={15} /></button></div></header>
}

function Landing({ setView }: { setView: (v: View) => void }) {
  return <main>
    <section className="hero section-wrap"><div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot" /> COMMUNICATION, REIMAGINED</div><h1>Your hands.<br /><span>Your voice.</span><br />One connection.</h1><p className="hero-lede">Bridging communication through real-time AI-powered sign language recognition.</p><div className="hero-actions"><button className="button button-primary button-large" onClick={() => setView('dashboard')}>Start recognising <ArrowRight size={17} /></button><button className="button button-quiet button-large" onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}>Explore how it works <ArrowDown size={16} /></button></div><div className="hero-note"><span className="avatar-stack"><i>ASL</i><i><Hand size={13} /></i></span><span>A more connected world starts with understanding.</span></div></div>
      <div className="hero-visual"><div className="visual-glow" /><img className="hero-hand" src="/sign-language-hand.png" alt="A hand held up against a softly lit dark background" /><div className="visual-top"><span className="live-pill"><i /> LIVE DEMO</span><span className="visual-label">SIGN RECOGNITION</span></div><div className="scan-line" /><div className="gesture-box"><div className="gesture-letter">S</div><div className="gesture-meta"><span className="tiny-label">DETECTED SIGN</span><strong>Letter S <span className="confidence-tag">DEMO</span></strong></div><span className="gesture-check"><Check size={15} /></span></div><div className="visual-bottom"><span><span className="status-dot" /> Recognition preview<span>01 / 26</span></span></div></div>
      <div className="hero-orb orb-one" /><div className="hero-orb orb-two" />
    </section>
    <section className="trust-strip"><div className="section-wrap trust-inner"><span>DESIGNED FOR</span><strong>Everyday connection</strong><i /><strong>Accessible communication</strong><i /><strong>Learning through practice</strong></div></section>
    <section className="section-wrap content-section" id="how-it-works"><div className="section-heading"><div><div className="eyebrow">SIMPLE BY DESIGN</div><h2>From gesture to <span>understanding.</span></h2></div><p>SignSpeak brings the building blocks of sign recognition into one thoughtful, easy-to-use workspace.</p></div><div className="steps-grid">{steps.map(({ n, icon: Icon, title, body }) => <article className="step-card" key={n}><div className="step-top"><span>{n}</span><span className="step-icon"><Icon size={19} /></span></div><h3>{title}</h3><p>{body}</p><span className="step-line" /></article>)}</div></section>
    <section className="feature-section"><div className="section-wrap feature-grid"><div className="feature-art"><div className="feature-ring ring-a" /><div className="feature-ring ring-b" /><div className="feature-core"><ScanLine size={37} /><span>ASL</span></div><span className="float-chip chip-a"><Check size={14} /> Hand in frame</span><span className="float-chip chip-b"><Sparkles size={14} /> Demo mode</span></div><div className="feature-copy"><div className="eyebrow">BUILT AROUND YOU</div><h2>Technology that makes room for <span>people.</span></h2><p>A clear, calm interface for exploring what sign language recognition can feel like. Designed with transparency at every step.</p><ul><li><span><Check size={14} /></span>See the current prediction at a glance</li><li><span><Check size={14} /></span>Shape recognized letters into a message</li><li><span><Check size={14} /></span>Know when you're using a simulation</li></ul><button className="text-link" onClick={() => setView('model')}>Explore the model <ArrowRight size={16} /></button></div></div></section>
    <section className="section-wrap about-band"><div className="about-mark"><Hand size={25} /></div><div><div className="eyebrow">A MORE INCLUSIVE FUTURE</div><h2>Communication belongs to <span>everyone.</span></h2></div><p>SignSpeak is a frontend concept exploring how technology could help make ASL alphabet recognition more approachable. This demo does not connect to a camera or recognition model.</p><button className="button button-outline" onClick={() => setView('dashboard')}>Explore the demo <ArrowRight size={15} /></button></section>
    <footer className="footer"><div className="section-wrap footer-inner"><Brand onClick={() => setView('home')} /><span>Thoughtfully exploring accessible communication.</span><div><button onClick={() => setView('model')}>About model</button><span>© 2025 SignSpeak</span></div></div></footer>
  </main>
}

function SectionTitle({ eyebrow, title, detail }: { eyebrow: string; title: string; detail: string }) { return <div className="page-title"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{detail}</p></div><span className="demo-label"><span /> FRONTEND DEMO</span></div> }

/**
 * SignFrame-style hand localization and 1:1 aspect-ratio square cropping.
 * Inspired by signframe-ai (MediaPipe hand detection -> square ROI extraction).
 *
 * 1. Computes bounding box from 21 MediaPipe landmarks.
 * 2. Takes max(width, height) to enforce strict 1:1 square aspect ratio (no stretching).
 * 3. Adds configurable padding (default 25%, minimum 20px).
 * 4. Handles frame boundaries safely using neutral studio tint (#705b70) for out-of-frame padding.
 * 5. Smoothly resizes the square crop to exact 128x128 dimensions for CNN compatibility.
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
  if (!landmarks || landmarks.length === 0) return { success: false };

  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  for (const lm of landmarks) {
    const px = Math.max(0, Math.min(videoWidth, lm.x * videoWidth));
    const py = Math.max(0, Math.min(videoHeight, lm.y * videoHeight));
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }

  const handW = maxX - minX;
  const handH = maxY - minY;
  const maxDim = Math.max(handW, handH);

  // Plausibility check: hand must span at least 15px in width/height
  if (maxDim < 15 || handW <= 0 || handH <= 0) {
    return { success: false };
  }

  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  // Add padding around hand
  const padding = Math.max(minPaddingPx, maxDim * paddingRatio);
  const side = Math.round(maxDim + padding * 2);

  // Source top-left on video
  const srcX = Math.round(centerX - side / 2);
  const srcY = Math.round(centerY - side / 2);

  // Intersect with video boundaries
  const validX1 = Math.max(0, srcX);
  const validY1 = Math.max(0, srcY);
  const validX2 = Math.min(videoWidth, srcX + side);
  const validY2 = Math.min(videoHeight, srcY + side);
  const validW = validX2 - validX1;
  const validH = validY2 - validY1;

  if (validW <= 0 || validH <= 0) {
    return { success: false };
  }

  // Intermediate square canvas of size (side, side)
  cropCanvas.width = side;
  cropCanvas.height = side;
  const cropCtx = cropCanvas.getContext('2d');
  if (!cropCtx) return { success: false };

  // Fill canvas with neutral studio tint to handle boundaries cleanly
  cropCtx.fillStyle = '#705b70';
  cropCtx.fillRect(0, 0, side, side);

  // Draw valid video region onto intermediate canvas
  const destX = validX1 - srcX;
  const destY = validY1 - srcY;
  cropCtx.drawImage(
    video,
    validX1, validY1, validW, validH,
    destX, destY, validW, validH
  );

  // Output 128x128 canvas for CNN
  outCanvas.width = 128;
  outCanvas.height = 128;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return { success: false };

  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';
  outCtx.drawImage(cropCanvas, 0, 0, side, side, 0, 0, 128, 128);

  return { success: true, box: { x: srcX, y: srcY, side } };
}

/**
 * Standard MediaPipe hand 21-landmark connectivity graph.
 * Connects wrist, thumb, index, middle, ring, pinky, and palm knuckles.
 */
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
];

/**
 * Draws the real-time SignFrame-style green hand detection overlay:
 * 1. Thin green bounding rectangle around the detected hand.
 * 2. MediaPipe's 21 hand landmarks as small green dots.
 * 3. Connecting landmark lines in green following standard hand connections.
 * 4. Aligns with video dimensions and mirrors appropriately if webcam preview is mirrored.
 */
function drawHandOverlay(
  canvas: HTMLCanvasElement,
  video: HTMLVideoElement,
  landmarks: Array<{ x: number; y: number }> | null | undefined
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const width = video.videoWidth;
  const height = video.videoHeight;
  if (!width || !height) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    return;
  }

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  // Clear previous frame
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Requirement 7: Hide rectangle and landmarks when no hand is detected
  if (!landmarks || landmarks.length === 0) {
    return;
  }

  // Requirement 6: Keep overlay aligned with video, including any mirroring applied to preview
  try {
    const computedTransform = window.getComputedStyle(video).transform;
    const isMirrored =
      computedTransform.includes('matrix(-1') ||
      video.style.transform.includes('scaleX(-1)') ||
      (video.parentElement ? window.getComputedStyle(video.parentElement).transform.includes('matrix(-1') : false);
    canvas.style.transform = isMirrored ? 'scaleX(-1)' : 'none';
  } catch {}

  // 1. Calculate bounding rectangle from landmarks (Requirement 1)
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  for (const lm of landmarks) {
    const px = lm.x * width;
    const py = lm.y * height;
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }

  const handW = maxX - minX;
  const handH = maxY - minY;
  if (handW > 5 && handH > 5) {
    // Add comfortable padding around the hand bounds
    const padX = Math.max(12, handW * 0.12);
    const padY = Math.max(12, handH * 0.12);
    const boxX = Math.max(0, minX - padX);
    const boxY = Math.max(0, minY - padY);
    const boxW = Math.min(width - boxX, (maxX + padX) - boxX);
    const boxH = Math.min(height - boxY, (maxY + padY) - boxY);

    ctx.save();
    ctx.strokeStyle = '#00FF00';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(boxX, boxY, boxW, boxH);
    ctx.restore();
  }

  // 2. Draw connecting landmark lines in green (Requirement 3)
  ctx.save();
  ctx.strokeStyle = '#00FF00';
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
    const p1 = landmarks[startIdx];
    const p2 = landmarks[endIdx];
    if (p1 && p2) {
      ctx.beginPath();
      ctx.moveTo(p1.x * width, p1.y * height);
      ctx.lineTo(p2.x * width, p2.y * height);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 3. Draw MediaPipe's 21 hand landmarks as small green dots (Requirement 2)
  ctx.save();
  ctx.fillStyle = '#00FF00';
  for (const lm of landmarks) {
    ctx.beginPath();
    ctx.arc(lm.x * width, lm.y * height, 2.5, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.restore();
}

function Dashboard({ notify }: { notify: (s: string) => void }) {
  const [camera, setCamera] = useState(false)
  const [running, setRunning] = useState(false)
  const [isPredicting, setIsPredicting] = useState(false)
  const [prediction, setPrediction] = useState<any>(null)
  const [letter, setLetter] = useState('—')
  const [text, setText] = useState('')
  const [history, setHistory] = useState<string[]>([])
  const [tick, setTick] = useState(0)
  const [handStatus, setHandStatus] = useState<'IDLE' | 'DETECTED' | 'NO_HAND_DETECTED'>('IDLE')
  const [useRoi, setUseRoi] = useState(true)
  const [predictionMode, setPredictionMode] = useState<'roi' | 'fallback_full_frame' | 'idle'>('idle')
  const [cropPreview, setCropPreview] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const handLandmarkerRef = useRef<any>(null)
  const latestLandmarksRef = useRef<Array<{ x: number; y: number }> | null>(null)
  const fullCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const cropCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const outCanvasRef = useRef<HTMLCanvasElement | null>(null)

  // Initialize MediaPipe HandLandmarker for hand-presence detection
  useEffect(() => {
    let active = true;
    const initMediaPipe = async () => {
      try {
        const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision');
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
        );
        if (!active) return;
        const landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: '/hand_landmarker.task',
            delegate: 'GPU',
          },
          runningMode: 'IMAGE',
          numHands: 1,
        });
        if (active) {
          handLandmarkerRef.current = landmarker;
          console.log('[MediaPipe] HandLandmarker initialized for hand-presence detection');
        }
      } catch (err) {
        console.warn('[MediaPipe] Initialization warning (falling back to direct capture):', err);
      }
    };
    initMediaPipe();
    return () => {
      active = false;
    };
  }, []);

  // --- NEW stream state (replaces streamRef) ---
  const [stream, setStream] = useState<MediaStream | null>(null);

  // Effect: attach stream to video when both are ready
  useEffect(() => {
    if (!stream || !videoRef.current) return;
    const video = videoRef.current;
    console.log('[Camera] attaching stream to video', stream);
    video.srcObject = stream;
    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => console.log('[Camera] video.play() resolved'))
        .catch(err => console.error('[Camera] video.play() error:', err));
    }
    console.log('[Camera] video.readyState =', video.readyState);
    console.log('[Camera] video dimensions =', video.videoWidth, 'x', video.videoHeight);
    // Detach on cleanup (e.g., stream changes or unmount)
    return () => {
      if (video.srcObject) {
        video.srcObject = null;
        console.log('[Camera] detached stream from video');
      }
    };
  }, [stream]);

  // Real-time hand detection and green overlay loop
  useEffect(() => {
    if (!camera || !stream) {
      if (overlayCanvasRef.current) {
        const ctx = overlayCanvasRef.current.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, overlayCanvasRef.current.width, overlayCanvasRef.current.height);
      }
      latestLandmarksRef.current = null;
      return;
    }

    let animId: number;
    let isDetecting = false;
    let lastDetectTime = 0;

    const loop = (timestamp: number) => {
      const video = videoRef.current;
      const canvas = overlayCanvasRef.current;
      const landmarker = handLandmarkerRef.current;

      if (
        video &&
        canvas &&
        landmarker &&
        video.readyState >= 2 &&
        video.videoWidth > 0 &&
        !video.paused &&
        !video.ended
      ) {
        // Run detection every ~30ms (approx 30fps) for smooth real-time tracking
        if (!isDetecting && timestamp - lastDetectTime >= 30) {
          isDetecting = true;
          lastDetectTime = timestamp;
          try {
            const results = landmarker.detect(video);
            if (results.landmarks && results.landmarks.length > 0) {
              latestLandmarksRef.current = results.landmarks[0];
              drawHandOverlay(canvas, video, results.landmarks[0]);
            } else {
              latestLandmarksRef.current = null;
              drawHandOverlay(canvas, video, null);
            }
          } catch (err) {
            // Silently recover if frame was momentarily unavailable
          } finally {
            isDetecting = false;
          }
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
      if (overlayCanvasRef.current) {
        const ctx = overlayCanvasRef.current.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, overlayCanvasRef.current.width, overlayCanvasRef.current.height);
      }
    };
  }, [camera, stream]);

  // Start camera – request permission and store stream
  const start = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      notify('Camera API not supported in this browser');
      return;
    }
    // Guard against duplicate streams
    if (stream) {
      setCamera(true);
      setRunning(true);
      notify('Camera already started');
      return;
    }
    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      });
      console.log('[Camera] stream created', newStream);
      setStream(newStream);
      setCamera(true);
      setRunning(true);
      notify('Camera started');
    } catch (e) {
      console.error('[Camera] getUserMedia error:', e);
      notify('Camera error: ' + (e instanceof Error ? e.message : String(e)));
    }
  };

  // Stop camera – cleanup tracks and detach video source
  const stop = () => {
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      console.log('[Camera] stopped all tracks');
    }
    // Detach from video element immediately
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject = null;
      console.log('[Camera] cleared video srcObject');
    }
    latestLandmarksRef.current = null;
    if (overlayCanvasRef.current) {
      const ctx = overlayCanvasRef.current.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, overlayCanvasRef.current.width, overlayCanvasRef.current.height);
    }
    setStream(null);
    setRunning(false);
    setCamera(false);
    notify('Camera stopped');
  };

  // Capture a frame, localized SignFrame hand ROI or fallback, send to FastAPI
  const captureAndPredict = async () => {
    // 1. Guard against overlapping prediction requests or unready video
    if (isPredicting) return;
    if (!videoRef.current) {
      notify('Camera not available');
      return;
    }
    const video = videoRef.current;
    const width = video.videoWidth;
    const height = video.videoHeight;
    if (width === 0 || height === 0) {
      notify('Video dimensions not ready');
      return;
    }

    // 2. Reuse persistent off-screen canvases to prevent GC spikes and memory churn
    if (!fullCanvasRef.current) fullCanvasRef.current = document.createElement('canvas');
    if (!cropCanvasRef.current) cropCanvasRef.current = document.createElement('canvas');
    if (!outCanvasRef.current) outCanvasRef.current = document.createElement('canvas');

    const fullCanvas = fullCanvasRef.current;
    fullCanvas.width = width;
    fullCanvas.height = height;
    const fullCtx = fullCanvas.getContext('2d');
    if (!fullCtx) {
      notify('Unable to get canvas context');
      return;
    }
    fullCtx.drawImage(video, 0, 0, width, height);

    let targetCanvas: HTMLCanvasElement = fullCanvas;
    let mode: 'roi' | 'fallback_full_frame' = 'fallback_full_frame';

    // 3. Hand Localization & SignFrame Crop (with safe full-frame fallback)
    if (useRoi && handLandmarkerRef.current) {
      try {
        const detection = latestLandmarksRef.current
          ? { landmarks: [latestLandmarksRef.current] }
          : handLandmarkerRef.current.detect(fullCanvas);
        if (detection.landmarks && detection.landmarks.length > 0) {
          const roiResult = extractSignFrameRoi(
            video,
            detection.landmarks[0],
            width,
            height,
            cropCanvasRef.current,
            outCanvasRef.current,
            0.25, // 25% padding around hand
            20    // 20px minimum padding
          );

          if (roiResult.success) {
            targetCanvas = outCanvasRef.current;
            mode = 'roi';
            setHandStatus('DETECTED');
            setPredictionMode('roi');
            try {
              setCropPreview(outCanvasRef.current.toDataURL('image/jpeg', 0.85));
            } catch {}
          } else {
            // Localization extraction failed -> Fallback to full frame
            setHandStatus('DETECTED');
            setPredictionMode('fallback_full_frame');
            setCropPreview(null);
          }
        } else {
          // No hand detected by MediaPipe -> Safe fallback to full-frame inference
          setHandStatus('NO_HAND_DETECTED');
          setPredictionMode('fallback_full_frame');
          setCropPreview(null);
        }
      } catch (err) {
        console.warn('[MediaPipe] ROI localization error, falling back to full frame:', err);
        setPredictionMode('fallback_full_frame');
        setCropPreview(null);
      }
    } else {
      // Direct full-frame mode (user toggle or MediaPipe not ready)
      setPredictionMode('fallback_full_frame');
      setCropPreview(null);
    }

    // 4. Send the prepared target canvas (either 128x128 Hand ROI or full-frame fallback)
    targetCanvas.toBlob(async (blob) => {
      if (!blob) {
        notify('Failed to create image blob');
        return;
      }

      setIsPredicting(true);
      try {
        const form = new FormData();
        form.append('image', blob, mode === 'roi' ? 'roi_crop.jpg' : 'capture.jpg');
        const response = await fetch('http://127.0.0.1:8000/predict', {
          method: 'POST',
          body: form,
        });
        if (!response.ok) {
          let errMsg = response.statusText;
          try {
            const errJson = await response.json();
            errMsg = errJson.detail || errMsg;
          } catch { }
          notify(`Prediction request failed: ${errMsg}`);
        } else {
          const result = await response.json();
          setPrediction(result);
          if (result.label) {
            setLetter(result.label);
            setHistory(h => [result.label, ...h].slice(0, 5));
          }
        }
      } catch (e) {
        console.error(e);
        notify('Unable to reach backend service');
      } finally {
        setIsPredicting(false);
      }
    }, 'image/jpeg', 0.92);
  };

  // Cleanup on component unmount (stops any leftover stream)
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(t => t.stop());
        console.log('[Camera] cleanup on unmount – tracks stopped');
      }
      if (videoRef.current && videoRef.current.srcObject) {
        videoRef.current.srcObject = null;
        console.log('[Camera] cleanup on unmount – video src cleared');
      }
    };
  }, []);

  // Reset button now calls stop() then resets UI state (no duplicate cleanup)
  // ... (the reset button handler will be updated below)

  useEffect(() => {
    if (!DEMO_MODE || !running) return
    const timer = window.setInterval(() => {
      setTick(v => {
        const next = v + 1
        const char = demoPredictions[next % demoPredictions.length]
        setLetter(char)
        setHistory(h => [char, ...h].slice(0, 5))
        return next
      })
    }, 2200)
    return () => window.clearInterval(timer)
  }, [running])



  const insert = (value: string) => setText(current => current + value)
  const copy = async () => { try { await navigator.clipboard.writeText(text); notify('Text copied to clipboard') } catch { notify('Clipboard is unavailable in this browser') } }
  return <main className="dashboard section-wrap">
    <SectionTitle eyebrow="YOUR WORKSPACE" title="Live recognition" detail="A clear space to explore sign recognition, one letter at a time." />
    <div className="demo-banner">
      <Info size={17} />
      <span><strong>Demo environment.</strong> Camera preview and predictions are simulated. No video is captured or processed.</span>
      <button onClick={() => notify('A FastAPI + TensorFlow service can be connected here later.')} aria-label="More about demo"><CircleHelp size={17} /></button>
    </div>
    <div className="workspace-grid">
      <div className="workspace-main">
        <section className="panel camera-panel">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">CAMERA WORKSPACE</span>
              <h2>Live preview</h2>
            </div>
            <span className={`camera-state ${camera ? 'state-active' : ''}`}><i />{camera ? 'Preview active' : 'Camera off'}</span>
          </div>
          <div className={`camera-stage ${camera ? 'camera-active' : ''}`}>
            <div className="camera-corners"><i /><i /><i /><i /></div>
            {camera ? (
              <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                <video ref={videoRef} className="camera-video" autoPlay playsInline muted />
                <canvas
                  ref={overlayCanvasRef}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    pointerEvents: 'none',
                    zIndex: 2,
                  }}
                />
              </div>
            ) : (
              <div className="camera-empty">
                <span className="camera-empty-icon"><Camera size={24} /></span>
                <strong>Your camera preview lives here</strong>
                <p>Start the camera to see a live preview.</p>
                <button className="button button-primary" onClick={start}><Play size={15} fill="currentColor" /> Start camera</button>
              </div>
            )}
            <span className="stage-caption"><span className="status-dot" />{camera ? 'Live camera feed' : 'Waiting for camera'}</span>
            <span className="stage-counter">{camera ? 'CAMERA FEED · 00:0' + Math.min(tick, 9) : 'WAITING FOR CAMERA'}</span>
          </div>
          <div className="camera-controls">
            <div className="controls-left">
              <button
                className={`button ${running ? 'button-soft' : 'button-primary'}`}
                onClick={
                  running
                    ? () => {
                      setRunning(false);
                      notify('Recognition paused');
                    }
                    : start
                }
              >
                {running ? (
                  <>
                    <Pause size={15} /> Pause recognition
                  </>
                ) : (
                  <>
                    <Play size={15} fill="currentColor" /> Start recognition
                  </>
                )}
              </button>

              <button
                className="button button-outline"
                onClick={stop}
                disabled={!camera}
              >
                <Square size={14} /> Stop
              </button>

              <button
                className="button button-primary"
                onClick={captureAndPredict}
                disabled={!camera || isPredicting}
              >
                {isPredicting ? 'Predicting...' : 'Capture & Predict'}
              </button>

              <button
                className={`button ${useRoi ? 'button-soft' : 'button-outline'}`}
                onClick={() => {
                  const next = !useRoi;
                  setUseRoi(next);
                  notify(next ? 'SignFrame Hand ROI Enabled' : 'Full-Frame Mode Enabled');
                }}
                title="Toggle between SignFrame Hand ROI and Full-Frame inference"
                style={{ fontSize: '12px' }}
              >
                {useRoi ? 'ROI: 1:1 Active' : 'ROI: Off (Full)'}
              </button>
            </div>

            <button
              className="button button-quiet"
              onClick={() => {
                stop();
                setText('');
                setHistory([]);
                setLetter('—');
                setTick(0);
                setHandStatus('IDLE');
                setPredictionMode('idle');
                setCropPreview(null);
                setUseRoi(true);
                setPrediction(null);
                latestLandmarksRef.current = null;
                if (overlayCanvasRef.current) {
                  const ctx = overlayCanvasRef.current.getContext('2d');
                  if (ctx) ctx.clearRect(0, 0, overlayCanvasRef.current.width, overlayCanvasRef.current.height);
                }
                notify('Session reset');
              }}
            >
              <RotateCcw size={15} /> Reset session
            </button>
          </div>
        </section>
        <section className="panel text-panel">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">MESSAGE COMPOSER</span>
              <h2>Your message</h2>
            </div>
            <span className="count-badge">{text.length} characters</span>
          </div>
          <div className="text-editor" aria-live="polite">{text ? <span>{text}</span> : <span className="placeholder-text">Your recognised letters will appear here…</span>}<span className="text-cursor" /></div>
          <div className="text-controls">
            <div>
              <button onClick={() => insert(' ')}><span>SPACE</span></button>
              <button onClick={() => setText(t => t.slice(0, -1))}>
                <Minus size={13} />
                <span>DELETE</span>
              </button>
              <button onClick={() => { setText(''); notify('Message cleared') }}><Trash2 size={13} /> <span>CLEAR</span></button>
            </div>
            <button className="button button-outline copy-button" onClick={copy} disabled={!text}><Copy size={14} /> Copy text</button>
          </div>
          <div className="text-footer"><span><span className="status-dot" /> {text.trim() ? text.trim().split(/\s+/).length : 0} words</span><span>Letters are added with each demo prediction</span></div>
        </section>
      </div>
      <aside className="workspace-side">
        <section className="panel prediction-panel">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">PREDICTION</span>
              <h2>Current sign</h2>
            </div>
            <span className="prediction-live"><i /> LIVE</span>
          </div>

          {predictionMode !== 'idle' && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 10px',
                background: '#121b29',
                borderRadius: '6px',
                border: '1px solid #1f2b3e',
                marginBottom: '10px',
              }}
            >
              <div>
                <span style={{ fontSize: '9px', textTransform: 'uppercase', color: '#8190a5', letterSpacing: '0.5px', display: 'block' }}>
                  Pipeline Mode
                </span>
                <strong style={{ fontSize: '11px', color: predictionMode === 'roi' ? '#4ade80' : '#f59e0b' }}>
                  {predictionMode === 'roi' ? 'SignFrame ROI (1:1)' : 'Full Frame (Fallback)'}
                </strong>
              </div>
              {cropPreview && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <img
                    src={cropPreview}
                    alt="Hand ROI Preview"
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '4px',
                      border: '1px solid #2a3a50',
                      objectFit: 'cover',
                    }}
                  />
                  <span style={{ fontSize: '8px', color: '#65738a' }}>128×128</span>
                </div>
              )}
            </div>
          )}

          {handStatus === 'NO_HAND_DETECTED' && (
            <div
              style={{
                background: 'rgba(245, 158, 11, 0.12)',
                border: '1px solid rgba(245, 158, 11, 0.4)',
                borderRadius: '8px',
                padding: '8px 12px',
                marginBottom: '10px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <span style={{ fontSize: '15px' }}>✋</span>
              <div>
                <strong style={{ display: 'block', fontSize: '11px', color: '#fcd34d', letterSpacing: '0.5px' }}>
                  NO HAND LOCALIZED
                </strong>
                <small style={{ display: 'block', fontSize: '9px', color: '#fbbf24' }}>
                  Fallback applied: full-frame inference executed.
                </small>
              </div>
            </div>
          )}
          <div className="prediction-letter">
            <span>{isPredicting ? '…' : letter}</span>
            <div>
              <strong>
                {isPredicting
                  ? 'Analyzing frame…'
                  : letter !== '—'
                  ? `Letter ${letter}`
                  : 'No prediction yet'}
              </strong>
              <small>
                {isPredicting
                  ? 'Inference in progress'
                  : prediction
                  ? (predictionMode === 'roi' ? 'ASL alphabet · SignFrame ROI' : 'ASL alphabet · Full Frame')
                  : 'Position hand & click capture'}
              </small>
            </div>
          </div>
          <div className="confidence-row">
            <span>Confidence</span>
            <strong>{prediction ? `${(prediction.confidence * 100).toFixed(1)}%` : '—'}</strong>
          </div>
          <div className="confidence-track">
            <span style={{ width: prediction ? `${Math.min(Math.round(prediction.confidence * 100), 100)}%` : '0%' }} />
          </div>
          {prediction?.top3 && prediction.top3.length > 0 && (
            <div style={{ marginTop: '12px', display: 'grid', gap: '4px' }}>
              <span style={{ fontSize: '8px', letterSpacing: '0.8px', color: '#8190a5' }}>TOP 3 PREDICTIONS</span>
              <div style={{ display: 'flex', gap: '6px' }}>
                {prediction.top3.map((item: any, i: number) => (
                  <div
                    key={item.class_id ?? i}
                    style={{
                      flex: 1,
                      background: '#121b29',
                      border: '1px solid #1f2b3e',
                      borderRadius: '6px',
                      padding: '4px 6px',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#9fc2ff' }}>{item.label}</div>
                    <div style={{ fontSize: '8px', color: '#65738a' }}>{(item.confidence * 100).toFixed(0)}%</div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="history-heading"><span>RECENT PREDICTIONS</span><span>Last 5</span></div>
          <div className="history-list">{history.map((item, i) => <div className="history-item" key={`${item}-${i}`}><span className="history-letter">{item}</span><span>Letter {item}</span><small>{i === 0 ? 'now' : `${i * 2}s ago`}</small></div>)}</div>
          <button className="add-letter" onClick={() => { if (letter !== '—') { insert(letter); notify(`Added ${letter} to your message`) } }} disabled={letter === '—'}><span>+</span> Add “{letter}” to message</button>
        </section>
        <section className="panel status-panel">
          <div className="panel-heading"><div><span className="section-kicker">SYSTEM STATUS</span><h2>Demo services</h2></div><span className="status-shield"><ShieldCheck size={17} /></span></div>
          <div className="status-row"><span className="status-icon"><Layers3 size={15} /></span><span>Recognition model</span><small className="status-wait">Not connected</small></div>
          <div className="status-row"><span className="status-icon"><Wifi size={15} /></span><span>Backend service</span><small className="status-wait">Not connected</small></div>
          <div className="status-foot"><span className="status-dot muted-dot" /> UI preview only</div>
        </section>
        <section className="tip-card"><span><Lightbulb size={16} /></span><div><strong>Good to know</strong><p>This interface is ready for a future FastAPI + TensorFlow integration.</p></div></section>
      </aside>
    </div>
  </main>
}

function AboutModel() {
  const rows = [['Input', 'Video frames from a camera (planned)'], ['Preprocessing', 'Frame resizing, normalization and hand-region preparation'], ['Model', 'Convolutional neural network (CNN) architecture overview'], ['Output', 'ASL alphabet class prediction (planned)']]
  return <main className="model-page section-wrap"><SectionTitle eyebrow="BEHIND THE INTERFACE" title="About the model" detail="A transparent overview of the ideas behind sign recognition—and what is still to come." /><div className="model-hero"><div className="model-hero-icon"><Cpu size={24} /></div></div><div className="model-hero"><span className="eyebrow">MODEL STATUS</span><h2>Awaiting model integration</h2><p>This frontend currently uses mock predictions. No trained model or recognition service is connected.</p></div><span className="awaiting-pill"><i /> NOT CONNECTED</span><div className="model-grid"><div className="model-main"><section className="panel info-panel"><span className="section-kicker">THE FOUNDATIONS</span><h2>What is ASL?</h2><p>American Sign Language is a complete, natural language with its own grammar and linguistic structure. The ASL alphabet uses handshapes to represent letters.</p><p>SignSpeak focuses on exploring a possible digital experience for recognizing static alphabet signs. It is a frontend concept—not a substitute for ASL education, interpreters, or human communication.</p></section><section className="panel info-panel"><span className="section-kicker">THE PIPELINE</span><h2>How SignSpeak could work</h2><div className="pipeline">{rows.map(([label, value], i) => <div className="pipeline-row" key={label}><span className="pipeline-number">0{i + 1}</span><div><strong>{label}</strong><p>{value}</p></div><ArrowRight size={16} /></div>)}</div></section><section className="panel info-panel"><span className="section-kicker">MODEL DESIGN</span><h2>A CNN, at a glance</h2><p>Convolutional neural networks can learn spatial patterns from images. A future model could combine convolution and pooling layers to extract visual features, then dense layers to classify a handshape.</p><div className="cnn-flow"><span>Image</span><ArrowRight /><span>Convolution</span><ArrowRight /><span>Features</span><ArrowRight /><span>Class</span></div><span className="footnote">Illustrative architecture only. Implementation details are awaiting model integration.</span></section></div><aside className="model-aside"><section className="panel aside-panel"><span className="section-kicker">TRANSPARENCY</span><h3>Training &amp; evaluation</h3><p>No training run has been performed for this frontend demo.</p><div className="metric-placeholder"><span>Accuracy</span><strong>—</strong><small>Awaiting model integration</small></div><div className="metric-placeholder"><span>Dataset</span><strong>—</strong><small>Not selected</small></div></section><section className="panel aside-panel"><span className="section-kicker">KNOWN LIMITATIONS</span><h3>Context matters</h3><ul className="limitation-list"><li>Sign languages are not universal; this concept focuses on the ASL alphabet.</li><li>Static letter recognition does not interpret full ASL grammar or motion.</li><li>Lighting, camera angle, backgrounds, and signer variation affect results.</li><li>Fingerspelling can be ambiguous without context.</li></ul></section><div className="integration-note"><Sparkles size={17} /><span><strong>Designed for what's next</strong><br />Backend integration can replace the mock prediction module without changing the workspace experience.</span></div></aside></div></main>
}

export default function Home() {
  const [view, setView] = useState<View>('home')
  const [toast, setToast] = useState('')
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(''), 2600); return () => window.clearTimeout(t) }, [toast])
  return <div className="app-shell"><Header view={view} setView={setView} />{view === 'home' ? <Landing setView={setView} /> : view === 'dashboard' ? <Dashboard notify={setToast} /> : <AboutModel />}{toast && <div className="toast" role="status"><Check size={16} />{toast}<button onClick={() => setToast('')} aria-label="Dismiss notification"><X size={15} /></button></div>}</div>
}
