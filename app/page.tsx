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
  return <header className="topbar"><div className="topbar-inner"><Brand onClick={() => setView('home')} /><button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">{menuOpen ? <X size={20}/> : <Menu size={20}/>}</button><nav className={`main-nav ${menuOpen ? 'open' : ''}`}>{nav('home','Home')}{nav('home','How it works')}{nav('model','About model')}</nav><button className="button button-primary header-cta" onClick={() => setView('dashboard')}>Launch app <ArrowRight size={15}/></button></div></header>
}

function Landing({ setView }: { setView: (v: View) => void }) {
  return <main>
    <section className="hero section-wrap"><div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot"/> COMMUNICATION, REIMAGINED</div><h1>Your hands.<br/><span>Your voice.</span><br/>One connection.</h1><p className="hero-lede">Bridging communication through real-time AI-powered sign language recognition.</p><div className="hero-actions"><button className="button button-primary button-large" onClick={() => setView('dashboard')}>Start recognising <ArrowRight size={17}/></button><button className="button button-quiet button-large" onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}>Explore how it works <ArrowDown size={16}/></button></div><div className="hero-note"><span className="avatar-stack"><i>ASL</i><i><Hand size={13}/></i></span><span>A more connected world starts with understanding.</span></div></div>
    <div className="hero-visual"><div className="visual-glow"/><img className="hero-hand" src="/sign-language-hand.png" alt="A hand held up against a softly lit dark background"/><div className="visual-top"><span className="live-pill"><i/> LIVE DEMO</span><span className="visual-label">SIGN RECOGNITION</span></div><div className="scan-line"/><div className="gesture-box"><div className="gesture-letter">S</div><div className="gesture-meta"><span className="tiny-label">DETECTED SIGN</span><strong>Letter S <span className="confidence-tag">DEMO</span></strong></div><span className="gesture-check"><Check size={15}/></span></div><div className="visual-bottom"><span><span className="status-dot"/> Recognition preview<span>01 / 26</span></span></div></div>
    <div className="hero-orb orb-one"/><div className="hero-orb orb-two"/>
    </section>
    <section className="trust-strip"><div className="section-wrap trust-inner"><span>DESIGNED FOR</span><strong>Everyday connection</strong><i/><strong>Accessible communication</strong><i/><strong>Learning through practice</strong></div></section>
    <section className="section-wrap content-section" id="how-it-works"><div className="section-heading"><div><div className="eyebrow">SIMPLE BY DESIGN</div><h2>From gesture to <span>understanding.</span></h2></div><p>SignSpeak brings the building blocks of sign recognition into one thoughtful, easy-to-use workspace.</p></div><div className="steps-grid">{steps.map(({n,icon:Icon,title,body})=> <article className="step-card" key={n}><div className="step-top"><span>{n}</span><span className="step-icon"><Icon size={19}/></span></div><h3>{title}</h3><p>{body}</p><span className="step-line"/></article>)}</div></section>
    <section className="feature-section"><div className="section-wrap feature-grid"><div className="feature-art"><div className="feature-ring ring-a"/><div className="feature-ring ring-b"/><div className="feature-core"><ScanLine size={37}/><span>ASL</span></div><span className="float-chip chip-a"><Check size={14}/> Hand in frame</span><span className="float-chip chip-b"><Sparkles size={14}/> Demo mode</span></div><div className="feature-copy"><div className="eyebrow">BUILT AROUND YOU</div><h2>Technology that makes room for <span>people.</span></h2><p>A clear, calm interface for exploring what sign language recognition can feel like. Designed with transparency at every step.</p><ul><li><span><Check size={14}/></span>See the current prediction at a glance</li><li><span><Check size={14}/></span>Shape recognized letters into a message</li><li><span><Check size={14}/></span>Know when you're using a simulation</li></ul><button className="text-link" onClick={() => setView('model')}>Explore the model <ArrowRight size={16}/></button></div></div></section>
    <section className="section-wrap about-band"><div className="about-mark"><Hand size={25}/></div><div><div className="eyebrow">A MORE INCLUSIVE FUTURE</div><h2>Communication belongs to <span>everyone.</span></h2></div><p>SignSpeak is a frontend concept exploring how technology could help make ASL alphabet recognition more approachable. This demo does not connect to a camera or recognition model.</p><button className="button button-outline" onClick={() => setView('dashboard')}>Explore the demo <ArrowRight size={15}/></button></section>
    <footer className="footer"><div className="section-wrap footer-inner"><Brand onClick={() => setView('home')}/><span>Thoughtfully exploring accessible communication.</span><div><button onClick={() => setView('model')}>About model</button><span>© 2025 SignSpeak</span></div></div></footer>
  </main>
}

function SectionTitle({ eyebrow, title, detail }: { eyebrow: string; title: string; detail: string }) { return <div className="page-title"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{detail}</p></div><span className="demo-label"><span/> FRONTEND DEMO</span></div> }

function Dashboard({ notify }: { notify: (s:string)=>void }) {
  const [camera, setCamera] = useState(false)
  const [running, setRunning] = useState(false)
  const [letter, setLetter] = useState('S')
  const [text, setText] = useState('')
  const [history, setHistory] = useState<string[]>(['S','A','L'])
  const [tick, setTick] = useState(0)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)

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
    setStream(null);
    setRunning(false);
    setCamera(false);
    notify('Camera stopped');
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
        setHistory(h => [char, ...h].slice(0,5))
        return next
      })
    }, 2200)
    return () => window.clearInterval(timer)
  }, [running])
  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => {
      setTick(v => {
        const next = v + 1
        const char = demoPredictions[next % demoPredictions.length]
        setLetter(char)
        setHistory(h => [char, ...h].slice(0,5))
        return next
      })
    }, 2200)
    return () => window.clearInterval(timer)
  }, [running])

  

  const insert = (value:string) => setText(current => current + value)
  const copy = async () => { try { await navigator.clipboard.writeText(text); notify('Text copied to clipboard') } catch { notify('Clipboard is unavailable in this browser') } }
  return <main className="dashboard section-wrap">
    <SectionTitle eyebrow="YOUR WORKSPACE" title="Live recognition" detail="A clear space to explore sign recognition, one letter at a time."/>
    <div className="demo-banner">
      <Info size={17}/>
      <span><strong>Demo environment.</strong> Camera preview and predictions are simulated. No video is captured or processed.</span>
      <button onClick={() => notify('A FastAPI + TensorFlow service can be connected here later.')} aria-label="More about demo"><CircleHelp size={17}/></button>
    </div>
    <div className="workspace-grid">
      <div className="workspace-main">
        <section className="panel camera-panel">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">CAMERA WORKSPACE</span>
              <h2>Live preview</h2>
            </div>
            <span className={`camera-state ${camera?'state-active':''}`}><i/>{camera?'Preview active':'Camera off'}</span>
          </div>
          <div className={`camera-stage ${camera?'camera-active':''}`}>
            <div className="camera-corners"><i/><i/><i/><i/></div>
            {camera ?
              <video ref={videoRef} className="camera-video" autoPlay playsInline muted />
            :
              <div className="camera-empty">
                <span className="camera-empty-icon"><Camera size={24}/></span>
                <strong>Your camera preview lives here</strong>
                <p>Start the camera to see a live preview.</p>
                <button className="button button-primary" onClick={start}><Play size={15} fill="currentColor"/> Start camera</button>
              </div>
            }
            <span className="stage-caption"><span className="status-dot"/>{camera ? 'Live camera feed' : 'Waiting for camera'}</span>
            <span className="stage-counter">{camera?'CAMERA FEED · 00:0'+Math.min(tick,9):'WAITING FOR CAMERA'}</span>
          </div>
          <div className="camera-controls">
            <div className="controls-left">
              <button className={`button ${running?'button-soft':'button-primary'}`} onClick={running?()=>{setRunning(false);notify('Recognition paused')}:start}>{running?<><Pause size={15}/> Pause recognition</> : <><Play size={15} fill="currentColor"/> Start recognition</>}</button>
              <button className="button button-outline" onClick={stop} disabled={!camera}><Square size={14}/> Stop</button>
            </div>
            <button className="button button-quiet" onClick={()=>{stop(); setText(''); setHistory([]); setLetter('—'); setTick(0); notify('Session reset');}}><RotateCcw size={15}/> Reset session</button>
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
          <div className="text-editor" aria-live="polite">{text?<span>{text}</span>:<span className="placeholder-text">Your recognised letters will appear here…</span>}<span className="text-cursor"/></div>
          <div className="text-controls">
            <div>
              <button onClick={()=>insert(' ')}><span>SPACE</span></button>
              <button onClick={() => setText(t => t.slice(0, -1))}>
          <Minus size={13} />
          <span>DELETE</span>
        </button>
              <button onClick={()=>{setText('');notify('Message cleared')}}><Trash2 size={13}/> <span>CLEAR</span></button>
            </div>
            <button className="button button-outline copy-button" onClick={copy} disabled={!text}><Copy size={14}/> Copy text</button>
          </div>
          <div className="text-footer"><span><span className="status-dot"/> {text.trim()?text.trim().split(/\s+/).length:0} words</span><span>Letters are added with each demo prediction</span></div>
        </section>
      </div>
      <aside className="workspace-side">
        <section className="panel prediction-panel">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">PREDICTION</span>
              <h2>Current sign</h2>
            </div>
            <span className="prediction-live"><i/> LIVE</span>
          </div>
          <div className="prediction-letter"><span>{letter}</span><div><strong>Letter {letter}</strong><small>ASL alphabet · simulated</small></div></div>
          <div className="confidence-row"><span>Demo confidence</span><strong>94%</strong></div>
          <div className="confidence-track"><span style={{width:'94%'}}/></div>
          <div className="history-heading"><span>RECENT PREDICTIONS</span><span>Last 5</span></div>
          <div className="history-list">{history.map((item,i)=><div className="history-item" key={`${item}-${i}`}><span className="history-letter">{item}</span><span>Letter {item}</span><small>{i===0?'now':`${i*2}s ago`}</small></div>)}</div>
          <button className="add-letter" onClick={()=>{if(letter!=='—'){insert(letter);notify(`Added ${letter} to your message`)}}} disabled={letter==='—'}><span>+</span> Add “{letter}” to message</button>
        </section>
        <section className="panel status-panel">
          <div className="panel-heading"><div><span className="section-kicker">SYSTEM STATUS</span><h2>Demo services</h2></div><span className="status-shield"><ShieldCheck size={17}/></span></div>
          <div className="status-row"><span className="status-icon"><Layers3 size={15}/></span><span>Recognition model</span><small className="status-wait">Not connected</small></div>
          <div className="status-row"><span className="status-icon"><Wifi size={15}/></span><span>Backend service</span><small className="status-wait">Not connected</small></div>
          <div className="status-foot"><span className="status-dot muted-dot"/> UI preview only</div>
        </section>
        <section className="tip-card"><span><Lightbulb size={16}/></span><div><strong>Good to know</strong><p>This interface is ready for a future FastAPI + TensorFlow integration.</p></div></section>
      </aside>
    </div>
  </main>
}

function AboutModel() {
  const rows=[['Input','Video frames from a camera (planned)'],['Preprocessing','Frame resizing, normalization and hand-region preparation'],['Model','Convolutional neural network (CNN) architecture overview'],['Output','ASL alphabet class prediction (planned)']]
  return <main className="model-page section-wrap"><SectionTitle eyebrow="BEHIND THE INTERFACE" title="About the model" detail="A transparent overview of the ideas behind sign recognition—and what is still to come."/><div className="model-hero"><div className="model-hero-icon"><Cpu size={24}/></div></div><div className="model-hero"><span className="eyebrow">MODEL STATUS</span><h2>Awaiting model integration</h2><p>This frontend currently uses mock predictions. No trained model or recognition service is connected.</p></div><span className="awaiting-pill"><i/> NOT CONNECTED</span><div className="model-grid"><div className="model-main"><section className="panel info-panel"><span className="section-kicker">THE FOUNDATIONS</span><h2>What is ASL?</h2><p>American Sign Language is a complete, natural language with its own grammar and linguistic structure. The ASL alphabet uses handshapes to represent letters.</p><p>SignSpeak focuses on exploring a possible digital experience for recognizing static alphabet signs. It is a frontend concept—not a substitute for ASL education, interpreters, or human communication.</p></section><section className="panel info-panel"><span className="section-kicker">THE PIPELINE</span><h2>How SignSpeak could work</h2><div className="pipeline">{rows.map(([label,value],i)=><div className="pipeline-row" key={label}><span className="pipeline-number">0{i+1}</span><div><strong>{label}</strong><p>{value}</p></div><ArrowRight size={16}/></div>)}</div></section><section className="panel info-panel"><span className="section-kicker">MODEL DESIGN</span><h2>A CNN, at a glance</h2><p>Convolutional neural networks can learn spatial patterns from images. A future model could combine convolution and pooling layers to extract visual features, then dense layers to classify a handshape.</p><div className="cnn-flow"><span>Image</span><ArrowRight/><span>Convolution</span><ArrowRight/><span>Features</span><ArrowRight/><span>Class</span></div><span className="footnote">Illustrative architecture only. Implementation details are awaiting model integration.</span></section></div><aside className="model-aside"><section className="panel aside-panel"><span className="section-kicker">TRANSPARENCY</span><h3>Training &amp; evaluation</h3><p>No training run has been performed for this frontend demo.</p><div className="metric-placeholder"><span>Accuracy</span><strong>—</strong><small>Awaiting model integration</small></div><div className="metric-placeholder"><span>Dataset</span><strong>—</strong><small>Not selected</small></div></section><section className="panel aside-panel"><span className="section-kicker">KNOWN LIMITATIONS</span><h3>Context matters</h3><ul className="limitation-list"><li>Sign languages are not universal; this concept focuses on the ASL alphabet.</li><li>Static letter recognition does not interpret full ASL grammar or motion.</li><li>Lighting, camera angle, backgrounds, and signer variation affect results.</li><li>Fingerspelling can be ambiguous without context.</li></ul></section><div className="integration-note"><Sparkles size={17}/><span><strong>Designed for what's next</strong><br/>Backend integration can replace the mock prediction module without changing the workspace experience.</span></div></aside></div></main>
}

export default function Home() {
  const [view,setView]=useState<View>('home')
  const [toast,setToast]=useState('')
  useEffect(()=>{if(!toast)return;const t=window.setTimeout(()=>setToast(''),2600);return()=>window.clearTimeout(t)},[toast])
  return <div className="app-shell"><Header view={view} setView={setView}/>{view==='home'?<Landing setView={setView}/> :view==='dashboard'?<Dashboard notify={setToast}/> :<AboutModel/>}{toast && <div className="toast" role="status"><Check size={16}/>{toast}<button onClick={()=>setToast('')} aria-label="Dismiss notification"><X size={15}/></button></div>}</div>
}
