import { useEffect, useRef, useState } from "react";
import "../ieee-opening.css";

const IEEE_KITE_PATH =
  "M8.55 2.65c.6-.47 1.35-.08 1.85.35.53.4 1.08.86 1.56 1.33l.09.05a25.93 25.93 0 0 1 3.6 4.06c.16.26.3.55.21.88-.34.85-1.03 1.53-1.63 2.27A27.5 27.5 0 0 1 10 15.44c-.32.22-.74.42-1.11.25-1.13-.6-2.1-1.57-3.08-2.46a21.34 21.34 0 0 1-3.18-3.61c-.13-.18-.17-.4-.17-.65.12-.45.42-.82.72-1.2a29.6 29.6 0 0 1 3.56-3.7l.14-.11c.54-.48 1.09-.9 1.66-1.31m1.75-1.37L9.63.32C9.54.27 9.44.2 9.35.16c-.2-.08-.42.02-.58.15L7.55 1.9A33 33 0 0 1 .7 8.34c-.2.16-.5.31-.56.57-.07.23.06.43.2.57a33.35 33.35 0 0 1 5.7 4.96c.31.32.56.64.86.95.51.67 1.1 1.35 1.57 2.07.15.16.17.4.4.48.18.06.4.1.57 0l.17-.17a33.9 33.9 0 0 1 7.75-7.82c.3-.27.87-.36.88-.86a.78.78 0 0 0-.35-.58h-.05a30.13 30.13 0 0 1-4.31-3.57L12.05 3.4c-.6-.67-1.19-1.41-1.75-2.12M8.77 3.02c.61-.42 1.16.16 1.63.5a24.66 24.66 0 0 1 4.88 5.07c.17.24.24.62.1.9-.35.57-.8 1.1-1.24 1.62v.03a32.86 32.86 0 0 1-3.49 3.33c-.6.37-1.16 1.18-1.94.68a28.14 28.14 0 0 1-4.93-4.65c-.24-.39-.62-.7-.8-1.13-.23-.58.3-1 .6-1.45 1.46-1.81 3.3-3.6 5.19-4.9m.39 1.2-.17.52-.83 2.39c.2.02.47 0 .67.02v.02l-.12 2.7.02.02c.27.03.6.04.87 0v-.05l-.11-2.61.02-.09.73-.01c-.37-.97-.72-1.94-1.06-2.92ZM6.33 7.93c-.47.24-1.15.6-1.08 1.23.1.35.48.58.78.72 1.65.73 3.85.75 5.6.21.42-.17 1-.4 1.08-.94 0-.43-.46-.7-.8-.87v-.02c.12-.05.25-.1.37-.1v-.02c-.58-.1-1.15-.25-1.71-.4.1.25.18.5.27.77.18-.06.35-.1.53-.12.3.11.73.28.77.65.04.35-.35.52-.59.66a6.85 6.85 0 0 1-4.06.16c-.36-.12-.9-.27-.94-.74.26-.61.94-.74 1.5-.9-.29-.18-.58-.35-.87-.56-.3.02-.58.15-.85.27m2.36 2.69c-.05.96-.06 1.84-.13 2.8.38.03.8.07 1.2.01l-.11-2.67-.02-.13c-.31.01-.6.02-.94-.01";

const IEEE_LETTERS = [
  "M20.59 2.5h3.75v13.54h-3.75z",
  "M26.3 16.04V2.5h10.33v2.62h-6.57v2.8h6.04v2.63h-6.04v2.87h6.57v2.62z",
  "M38.73 16.04V2.5h10.31v2.62h-6.56v2.8h6.04v2.63h-6.04v2.87h6.56v2.62z",
  "M51.15 16.04V2.5h10.31v2.62H54.9v2.8h6.04v2.63H54.9v2.87h6.56v2.62z",
];

// Real Z-depth extrusion layers for thick metallic brushed 3D emblem
const EXTRUDE_DEPTH_LAYERS = 30;

interface IEEEOpening3DProps {
  /** If true, renders the preloader experience. */
  isPreloader?: boolean;
  /** When true, auto-advances into the site with a subtle progress bar + Skip button. */
  autoEnter?: boolean;
  /** Allows user to drag/tilt the 3D IEEE emblem in real time. */
  interactive?: boolean;
  /** Controls auto-spinning motion in interactive preview mode. */
  autoOrbit?: boolean;
  /** Incremented to replay the dramatic entrance choreography. */
  replayKey?: number;
  /** Called when entering the site (click, Enter, or skip). */
  onEnter?: () => void;
  /** Adds dramatic 3D fly-through zoom exit animation class. */
  isOut?: boolean;
}

export function IEEEOpening3D({
  isPreloader = false,
  autoEnter = false,
  interactive = false,
  autoOrbit = true,
  replayKey = 0,
  onEnter,
  isOut = false,
}: IEEEOpening3DProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const sparkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rigRef = useRef<HTMLDivElement | null>(null);
  const [phaseReady, setPhaseReady] = useState(false);

  // Allow pressing Enter to fly inside from the opening screen
  useEffect(() => {
    if (!isPreloader || !onEnter || isOut) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        const tag = (document.activeElement?.tagName || "").toLowerCase();
        if (tag !== "button" && tag !== "a") {
          e.preventDefault();
          onEnter();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isPreloader, onEnter, isOut]);

  // Entrance trigger on mount / replay
  useEffect(() => {
    setPhaseReady(false);
    const id = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setPhaseReady(true));
    });
    return () => cancelAnimationFrame(id);
  }, [replayKey]);

  // Subtle cinematic floating IEEE blue volumetric light embers
  useEffect(() => {
    const canvas = sparkCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let w = window.innerWidth;
    let h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const sparks = Array.from({ length: 58 }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vy: 0.18 + Math.random() * 0.55,
      vx: (Math.random() - 0.5) * 0.25,
      r: 0.8 + Math.random() * 2.1,
      a: 0.2 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
      ice: i % 3 === 0,
    }));

    const draw = (now: number) => {
      const t = now * 0.001;
      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i];
        if (!reduce) {
          s.y -= s.vy;
          s.x += s.vx + Math.sin(t * 0.8 + s.phase) * 0.18;
          if (s.y < -10) {
            s.y = h + 10;
            s.x = Math.random() * w;
          }
          if (s.x < -10) s.x = w + 10;
          if (s.x > w + 10) s.x = -10;
        }
        const tw = 0.45 + Math.sin(t * 2.2 + s.phase) * 0.55;
        const r = s.r * 3.4;
        const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r);
        if (s.ice) {
          g.addColorStop(0, `rgba(255,255,255,${s.a * tw})`);
          g.addColorStop(0.35, `rgba(142,226,255,${s.a * tw * 0.65})`);
          g.addColorStop(1, "rgba(0,0,0,0)");
        } else {
          g.addColorStop(0, `rgba(186,230,255,${s.a * tw})`);
          g.addColorStop(0.35, `rgba(0,122,255,${s.a * tw * 0.58})`);
          g.addColorStop(1, "rgba(0,0,0,0)");
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reduce) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  // Interactive 3D mouse/drag tilt rig
  useEffect(() => {
    const rig = rigRef.current;
    const stage = stageRef.current;
    if (!rig || !stage) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    let raf = 0;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let dragYaw = 0;
    let dragPitch = 0;
    let mouseX = 0;
    let mouseY = 0;
    let curYaw = 0;
    let curPitch = 0;

    const onDown = (e: PointerEvent) => {
      if (!interactive) return;
      if ((e.target as HTMLElement)?.closest("button, a")) return;
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
      if (dragging) {
        dragYaw += (e.clientX - lastX) * 0.35;
        dragPitch = Math.max(-42, Math.min(42, dragPitch - (e.clientY - lastY) * 0.28));
        lastX = e.clientX;
        lastY = e.clientY;
      }
    };
    const onUp = () => {
      dragging = false;
    };

    stage.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) * 0.001;
      const swayYaw = autoOrbit && !dragging ? Math.sin(t * 0.72) * 18 : 0;
      const swayPitch = autoOrbit && !dragging ? Math.cos(t * 0.54) * 6.5 : 0;
      const targetYaw = swayYaw + dragYaw + mouseX * (interactive ? 14 : 7);
      const targetPitch = swayPitch + dragPitch - mouseY * (interactive ? 10 : 5);

      curYaw += (targetYaw - curYaw) * 0.07;
      curPitch += (targetPitch - curPitch) * 0.07;

      const floatY = Math.sin(t * 1.15) * 7;
      rig.style.transform = `translate3d(0, ${floatY.toFixed(2)}px, 0) rotateX(${curPitch.toFixed(2)}deg) rotateY(${curYaw.toFixed(2)}deg)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      stage.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [interactive, autoOrbit, replayKey]);

  const layers = Array.from({ length: EXTRUDE_DEPTH_LAYERS }, (_, i) => {
    const t = i / (EXTRUDE_DEPTH_LAYERS - 1); // 0 = back, 1 = front
    const z = -22 + t * 44;
    let fill = "#001f44";
    if (i === EXTRUDE_DEPTH_LAYERS - 1) fill = "url(#ieeeFrontChrome)";
    else if (t > 0.72) fill = "#00a6ee";
    else if (t > 0.42) fill = "#00629b";
    else if (t > 0.2) fill = "#003f73";
    return { i, z, fill, isFront: i === EXTRUDE_DEPTH_LAYERS - 1 };
  });

  return (
    <div
      ref={stageRef}
      key={replayKey}
      className={`ieee-open ${phaseReady ? "is-playing" : ""} ${isOut ? "is-out" : ""} ${
        interactive ? "is-interactive" : ""
      }`}
      role={isPreloader ? "status" : "region"}
      aria-live={isPreloader ? "polite" : undefined}
      aria-label="IEEE Kerala Section CNAG 3D Opening"
    >
      {/* Volumetric backdrop spotlights + subtle 3D horizon grid floor */}
      <div className="ieee-open-bg" aria-hidden="true">
        <div className="ieee-open-spot" />
        <div className="ieee-open-floor" />
        <div className="ieee-open-beam" />
      </div>

      <canvas ref={sparkCanvasRef} className="ieee-open-sparks" aria-hidden="true" />

      {/* Center 3D Extruded Scene */}
      <div className="ieee-open-viewport">
        <div className="ieee-open-camera">
          <div ref={rigRef} className="ieee-open-rig">
            {/* Precision 3D Engineering Gyroscope Rings */}
            <div className="ieee-gyro ieee-gyro-outer" aria-hidden="true">
              <span className="ieee-gyro-node" />
            </div>
            <div className="ieee-gyro ieee-gyro-inner" aria-hidden="true">
              <span className="ieee-gyro-node alt" />
            </div>
            <div className="ieee-gyro ieee-gyro-flat" aria-hidden="true" />

            {/* Real 16-layer Extruded 3D IEEE Diamond/Kite Emblem */}
            <div className="ieee-emblem-3d" aria-hidden="true">
              <div className="ieee-emblem-aura" />
              {layers.map((layer) => (
                <svg
                  key={layer.i}
                  viewBox="0 0 18 18"
                  className={`ieee-emblem-slice ${layer.isFront ? "is-front" : ""}`}
                  style={{ transform: `translateZ(${layer.z.toFixed(1)}px)` }}
                >
                  {layer.isFront && (
                    <defs>
                      <linearGradient id="ieeeFrontChrome" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#ffffff" />
                        <stop offset="48%" stopColor="#dff5ff" />
                        <stop offset="100%" stopColor="#93d5ff" />
                      </linearGradient>
                    </defs>
                  )}
                  <path d={IEEE_KITE_PATH} fill={layer.fill} />
                </svg>
              ))}
              {/* Glossy sweeping light reflection on the front face */}
              <div
                className="ieee-emblem-sheen"
                style={{
                  maskImage: `url("${import.meta.env.BASE_URL}ieee-emblem-white.svg")`,
                  WebkitMaskImage: `url("${import.meta.env.BASE_URL}ieee-emblem-white.svg")`,
                }}
              />
            </div>

            {/* Volumetric Ground Reflection beneath the floating 3D Emblem */}
            <div className="ieee-emblem-reflection" aria-hidden="true" />
          </div>
        </div>

        {/* Crisp 3D Extruded Wordmark & CNAG Title Lockup */}
        <div className="ieee-open-lockup">
          <div className="ieee-wordmark-3d" aria-label="IEEE">
            <svg viewBox="19 1.5 44 15.5" className="ieee-wordmark-back" aria-hidden="true">
              {IEEE_LETTERS.map((d, i) => (
                <path key={i} d={d} fill="#004d84" />
              ))}
            </svg>
            <svg viewBox="19 1.5 44 15.5" className="ieee-wordmark-mid" aria-hidden="true">
              {IEEE_LETTERS.map((d, i) => (
                <path key={i} d={d} fill="#008ad8" />
              ))}
            </svg>
            <svg viewBox="19 1.5 44 15.5" className="ieee-wordmark-front">
              <defs>
                <linearGradient id="ieeeWordChrome" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="65%" stopColor="#e0f2fe" />
                  <stop offset="100%" stopColor="#7dd3fc" />
                </linearGradient>
              </defs>
              {IEEE_LETTERS.map((d, i) => (
                <path key={i} d={d} fill="url(#ieeeWordChrome)" />
              ))}
            </svg>
          </div>

          <span className="ieee-lockup-rule" aria-hidden="true" />

          <div className="ieee-lockup-text">
            <p className="ieee-lockup-section">IEEE Kerala Section</p>
            <h1 className="ieee-lockup-cnag">CNAG</h1>
            <p className="ieee-lockup-sub">Consultants’ Network Affinity Group</p>
          </div>
        </div>

        {/* Auto-entering progress bar OR manual portal CTA */}
        {isPreloader && autoEnter && (
          <div className="ieee-open-progress" aria-hidden="true">
            <div className="ieee-open-progress-track">
              <span />
            </div>
            <p>Entering IEEE Kerala CNAG</p>
          </div>
        )}

        {isPreloader && !autoEnter && onEnter && (
          <div className="ieee-open-cta">
            <button
              type="button"
              className="ieee-enter-btn"
              onClick={onEnter}
            >
              <span>Get Inside</span>
              <span className="ieee-enter-arrow" aria-hidden="true">→</span>
            </button>
            <p className="ieee-open-cta-sub">
              Drag to rotate 3D emblem · Advancing Technology for Humanity
            </p>
          </div>
        )}
      </div>

      {isPreloader && autoEnter && onEnter && (
        <button type="button" className="ieee-open-skip" onClick={onEnter}>
          Skip →
        </button>
      )}

      {/* Center portal warp burst shown during zoom-through transition */}
      <div className="ieee-portal-flash" aria-hidden="true" />
    </div>
  );
}
