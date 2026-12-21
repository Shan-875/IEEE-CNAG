import { useEffect, useRef } from "react";

export type SceneMode = "globe" | "sphere" | "cube" | "ribbon";

interface Arthean3DSceneProps {
  mode: SceneMode;
  paused?: boolean;
  className?: string;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface EarthPoint extends Vec3 {
  isLand: boolean;
  isKerala: boolean;
  size: number;
  phase: number;
}

interface RingParticle {
  angle: number;
  radius: number;
  speed: number;
  size: number;
  yOffset: number;
  color: string;
  tiltX: number;
  tiltZ: number;
}

interface SphereParticle {
  theta: number;
  phi: number;
  baseR: number;
  size: number;
  phase: number;
  hue: number;
}

interface AmbientStar {
  x: number;
  y: number;
  z: number;
  size: number;
  twinkle: number;
  speed: number;
  color: string;
}

interface ArcDef {
  lat1: number;
  lon1: number;
  lat2: number;
  lon2: number;
  color: string;
  phase: number;
}

function latLonToVec3(lat: number, lon: number, r: number): Vec3 {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lon + 180) * Math.PI) / 180;
  return {
    x: -r * Math.sin(phi) * Math.cos(theta),
    y: r * Math.cos(phi),
    z: r * Math.sin(phi) * Math.sin(theta),
  };
}

function makeSprite(r: number, g: number, b: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const x = c.getContext("2d")!;
  const grad = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, `rgba(255,255,255,1)`);
  grad.addColorStop(0.22, `rgba(${r},${g},${b},0.92)`);
  grad.addColorStop(0.55, `rgba(${r},${g},${b},0.24)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = grad;
  x.fillRect(0, 0, 64, 64);
  return c;
}

export function Arthean3DScene({ mode, paused = false, className = "" }: Arthean3DSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef<SceneMode>(mode);
  const pausedRef = useRef<boolean>(paused);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    let width = 800;
    let height = 600;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Interactive orbit + parallax state
    let dragActive = false;
    let lastPX = 0;
    let lastPY = 0;
    let userYaw = 0;
    let userPitch = 0.22;
    let velYaw = 0;
    let velPitch = 0;
    let mouseNX = 0;
    let mouseNY = 0;
    let targetMouseNX = 0;
    let targetMouseNY = 0;
    let elapsed = 0;
    let lastTime = performance.now();

    // Smooth cross-fade weights between scenes
    const weights: Record<SceneMode, number> = {
      globe: modeRef.current === "globe" ? 1 : 0,
      sphere: modeRef.current === "sphere" ? 1 : 0,
      cube: modeRef.current === "cube" ? 1 : 0,
      ribbon: modeRef.current === "ribbon" ? 1 : 0,
    };

    // Pre-rendered glow sprites for high-FPS additive bloom
    const spriteCyan = makeSprite(34, 224, 255);
    const spriteBlue = makeSprite(32, 130, 255);
    const spriteMagenta = makeSprite(244, 63, 210);
    const spriteViolet = makeSprite(148, 86, 255);
    const spriteWhite = makeSprite(225, 248, 255);

    let drawScene: ((now: number) => void) | null = null;
    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      const nextW = Math.max(300, Math.floor(rect?.width || window.innerWidth));
      const nextH = Math.max(300, Math.floor(rect?.height || window.innerHeight));
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      if (nextW === width && nextH === height && nextDpr === dpr && canvas.width > 0) return;
      width = nextW;
      height = nextH;
      dpr = nextDpr;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawScene?.(performance.now());
    };
    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    // 1. Sample earth texture for true continent dots on Holographic Globe
    const earthPoints: EarthPoint[] = [];
    const buildEarthPoints = (imgData: ImageData | null) => {
      earthPoints.length = 0;
      const total = 1550;
      const goldenAngle = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < total; i++) {
        const y = 1 - (i / (total - 1)) * 2;
        const rRing = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = goldenAngle * i;
        const x = Math.cos(theta) * rRing;
        const z = Math.sin(theta) * rRing;

        let isLand = false;
        if (imgData) {
          const lat = Math.asin(y);
          const lon = Math.atan2(z, -x);
          const u = ((lon / (Math.PI * 2) + 0.5) % 1 + 1) % 1;
          const v = Math.min(0.999, Math.max(0, 0.5 - lat / Math.PI));
          const px = Math.floor(u * imgData.width);
          const py = Math.floor(v * imgData.height);
          const idx = (py * imgData.width + px) * 4;
          const lum =
            imgData.data[idx] * 0.299 +
            imgData.data[idx + 1] * 0.587 +
            imgData.data[idx + 2] * 0.114;
          const greenDiff = imgData.data[idx + 1] - imgData.data[idx + 2];
          isLand = lum > 58 || greenDiff > 12;
        } else {
          // Procedural fallback land mask
          const wave = Math.sin(theta * 3.1 + y * 4.2) + Math.cos(theta * 2.2 - y * 3.4);
          isLand = wave > 0.35;
        }

        const latDeg = (Math.asin(y) * 180) / Math.PI;
        const lonDeg = (Math.atan2(z, -x) * 180) / Math.PI;
        const isKerala = Math.abs(latDeg - 10.5) < 7 && Math.abs(lonDeg - 76.2) < 7;

        if (isLand || i % 4 === 0 || isKerala) {
          earthPoints.push({
            x,
            y,
            z,
            isLand: isLand || isKerala,
            isKerala,
            size: isKerala ? 2.8 : isLand ? 1.7 + (i % 3) * 0.45 : 0.85,
            phase: i * 0.17,
          });
        }
      }
    };

    buildEarthPoints(null);
    const texImg = new Image();
    texImg.crossOrigin = "anonymous";
    texImg.onload = () => {
      try {
        const off = document.createElement("canvas");
        off.width = 360;
        off.height = 180;
        const octx = off.getContext("2d");
        if (octx) {
          octx.drawImage(texImg, 0, 0, 360, 180);
          buildEarthPoints(octx.getImageData(0, 0, 360, 180));
        }
      } catch {
        // Keep procedural fallback if image sampling fails
      }
    };
    texImg.src = `${import.meta.env.BASE_URL}earth-texture.jpg`;

    // Global arcs originating from Kerala (10.5N, 76.2E) to IEEE global hubs
    const arcs: ArcDef[] = [
      { lat1: 10.5, lon1: 76.2, lat2: 40.7, lon2: -74.0, color: "#22e0ff", phase: 0.0 },
      { lat1: 10.5, lon1: 76.2, lat2: 51.5, lon2: -0.1, color: "#f43fd2", phase: 0.25 },
      { lat1: 10.5, lon1: 76.2, lat2: 35.7, lon2: 139.7, color: "#58b8ff", phase: 0.5 },
      { lat1: 10.5, lon1: 76.2, lat2: 1.35, lon2: 103.8, color: "#22e0ff", phase: 0.72 },
      { lat1: 10.5, lon1: 76.2, lat2: -33.9, lon2: 151.2, color: "#a855f7", phase: 0.14 },
      { lat1: 10.5, lon1: 76.2, lat2: 25.2, lon2: 55.3, color: "#f43fd2", phase: 0.88 },
    ];

    // Tilted orbital energy ring particles
    const ringParticles: RingParticle[] = [];
    for (let i = 0; i < 240; i++) {
      const band = i % 3;
      ringParticles.push({
        angle: (i / 240) * Math.PI * 2 + (Math.random() - 0.5) * 0.25,
        radius: band === 0 ? 1.38 : band === 1 ? 1.56 : 1.72,
        speed: band === 0 ? 0.36 : band === 1 ? -0.26 : 0.18,
        size: 1.1 + Math.random() * 2.1,
        yOffset: (Math.random() - 0.5) * 0.06,
        color: band === 0 ? "cyan" : band === 1 ? "magenta" : "white",
        tiltX: band === 0 ? 0.48 : band === 1 ? -0.58 : 0.22,
        tiltZ: band === 0 ? 0.32 : band === 1 ? -0.25 : 0.72,
      });
    }

    // 2. Neural Particle Sphere (PYTIA / ARIIA inspired)
    const sphereParticles: SphereParticle[] = [];
    for (let i = 0; i < 950; i++) {
      const y = 1 - (i / 949) * 2;
      const phi = Math.acos(y);
      const theta = i * 2.3999632;
      sphereParticles.push({
        theta,
        phi,
        baseR: 1.0 + (i % 7) * 0.015,
        size: 1.0 + (i % 5) * 0.45,
        phase: i * 0.09,
        hue: (i % 100) / 100,
      });
    }

    // 3. Ambient deep-space bokeh particles
    const stars: AmbientStar[] = [];
    for (let i = 0; i < 120; i++) {
      stars.push({
        x: (Math.random() - 0.5) * 2.2,
        y: (Math.random() - 0.5) * 2.2,
        z: Math.random() * 1.4 - 0.4,
        size: 0.7 + Math.random() * 2.2,
        twinkle: Math.random() * Math.PI * 2,
        speed: 0.08 + Math.random() * 0.25,
        color: i % 4 === 0 ? "magenta" : i % 3 === 0 ? "white" : "cyan",
      });
    }

    // Pointer interactivity (drag to orbit + subtle parallax)
    const onPointerDown = (e: PointerEvent) => {
      dragActive = true;
      lastPX = e.clientX;
      lastPY = e.clientY;
      velYaw = 0;
      velPitch = 0;
      canvas.setPointerCapture?.(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      targetMouseNX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetMouseNY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      if (dragActive) {
        const dx = e.clientX - lastPX;
        const dy = e.clientY - lastPY;
        userYaw += dx * 0.0075;
        userPitch = Math.max(-1.1, Math.min(1.1, userPitch + dy * 0.0065));
        velYaw = dx * 0.0025;
        velPitch = dy * 0.002;
        lastPX = e.clientX;
        lastPY = e.clientY;
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      dragActive = false;
      canvas.releasePointerCapture?.(e.pointerId);
    };
    const onPointerLeave = () => {
      targetMouseNX = 0;
      targetMouseNY = 0;
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointerleave", onPointerLeave);

    // 3D rotation & projection helper
    const rotate = (v: Vec3, rx: number, ry: number, rz: number): Vec3 => {
      const cosY = Math.cos(ry), sinY = Math.sin(ry);
      const x1 = v.x * cosY - v.z * sinY;
      const z1 = v.z * cosY + v.x * sinY;

      const cosX = Math.cos(rx), sinX = Math.sin(rx);
      const y2 = v.y * cosX - z1 * sinX;
      const z2 = z1 * cosX + v.y * sinX;

      if (rz === 0) return { x: x1, y: y2, z: z2 };
      const cosZ = Math.cos(rz), sinZ = Math.sin(rz);
      return {
        x: x1 * cosZ - y2 * sinZ,
        y: y2 * cosZ + x1 * sinZ,
        z: z2,
      };
    };

    const project = (v: Vec3, cx: number, cy: number, radius: number, fov: number) => {
      const pz = v.z * radius;
      const scale = fov / (fov + pz);
      return {
        x: cx + v.x * radius * scale,
        y: cy + v.y * radius * scale,
        z: v.z,
        scale,
      };
    };

    const drawHexagon = (x: number, y: number, r: number, stroke: string, fill: string, alpha: number) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = stroke;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1.5, r * 0.24), 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.restore();
    };

    const drawSprite = (
      img: HTMLCanvasElement,
      x: number,
      y: number,
      size: number,
      alpha: number
    ) => {
      if (alpha <= 0.01 || size <= 0.2) return;
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.drawImage(img, x - size, y - size, size * 2, size * 2);
    };

    const renderGlobe = (alpha: number, cx: number, cy: number, R: number, fov: number, t: number, rx: number, ry: number) => {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      // Atmospheric electric bloom halo
      const halo = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.9);
      halo.addColorStop(0, `rgba(14, 165, 233, ${0.26 * alpha})`);
      halo.addColorStop(0.45, `rgba(124, 58, 237, ${0.14 * alpha})`);
      halo.addColorStop(0.7, `rgba(244, 63, 210, ${0.08 * alpha})`);
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Inner dark sphere silhouette + rim lighting
      ctx.globalCompositeOperation = "source-over";
      const coreGrad = ctx.createRadialGradient(cx - R * 0.28, cy - R * 0.28, R * 0.08, cx, cy, R * 1.02);
      coreGrad.addColorStop(0, `rgba(16, 48, 92, ${0.72 * alpha})`);
      coreGrad.addColorStop(0.65, `rgba(5, 14, 38, ${0.86 * alpha})`);
      coreGrad.addColorStop(1, `rgba(2, 6, 20, ${0.95 * alpha})`);
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.99, 0, Math.PI * 2);
      ctx.fill();

      // Crisp neon fresnel rim
      ctx.strokeStyle = `rgba(56, 224, 255, ${0.55 * alpha})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(244, 63, 210, ${0.24 * alpha})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.03, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalCompositeOperation = "lighter";

      // Wireframe latitude & longitude grid lines
      ctx.lineWidth = 0.7;
      for (let lat = -60; lat <= 60; lat += 30) {
        const phi = (lat * Math.PI) / 180;
        const cr = Math.cos(phi);
        const sy = Math.sin(phi);
        ctx.beginPath();
        let started = false;
        for (let s = 0; s <= 48; s++) {
          const theta = (s / 48) * Math.PI * 2;
          const p = project(rotate({ x: cr * Math.cos(theta), y: sy, z: cr * Math.sin(theta) }, rx, ry, 0), cx, cy, R, fov);
          if (p.z < 0.08) {
            if (!started) { ctx.moveTo(p.x, p.y); started = true; }
            else ctx.lineTo(p.x, p.y);
          } else {
            started = false;
          }
        }
        ctx.strokeStyle = `rgba(56, 189, 248, ${0.18 * alpha})`;
        ctx.stroke();
      }
      for (let lon = 0; lon < 12; lon++) {
        const theta = (lon / 12) * Math.PI * 2;
        ctx.beginPath();
        let started = false;
        for (let s = 0; s <= 36; s++) {
          const phi = -Math.PI / 2 + (s / 36) * Math.PI;
          const p = project(
            rotate({ x: Math.cos(phi) * Math.cos(theta), y: Math.sin(phi), z: Math.cos(phi) * Math.sin(theta) }, rx, ry, 0),
            cx, cy, R, fov
          );
          if (p.z < 0.08) {
            if (!started) { ctx.moveTo(p.x, p.y); started = true; }
            else ctx.lineTo(p.x, p.y);
          } else {
            started = false;
          }
        }
        ctx.strokeStyle = `rgba(99, 102, 241, ${0.16 * alpha})`;
        ctx.stroke();
      }

      // Real continent holographic points
      for (let i = 0; i < earthPoints.length; i++) {
        const pt = earthPoints[i];
        const rot = rotate(pt, rx, ry, 0);
        const p = project(rot, cx, cy, R, fov);
        const depthFade = Math.max(0.06, Math.min(1, (-rot.z + 0.75) / 1.45));
        const pulse = pt.isKerala ? 0.75 + Math.sin(t * 4.2) * 0.25 : 0.72 + Math.sin(t * 2.1 + pt.phase) * 0.28;
        const sprite = pt.isKerala
          ? spriteMagenta
          : pt.isLand
            ? (i % 5 === 0 ? spriteWhite : spriteCyan)
            : spriteBlue;
        drawSprite(
          sprite,
          p.x,
          p.y,
          pt.size * (pt.isLand ? 3.2 : 1.9) * p.scale * (pt.isKerala ? 1.45 : 1),
          alpha * depthFade * pulse * (pt.isLand ? 0.92 : 0.34)
        );
      }

      // Glowing great-circle arcs (Kerala -> Global IEEE hubs)
      arcs.forEach((arc) => {
        const p1 = latLonToVec3(arc.lat1, arc.lon1, 1);
        const p2 = latLonToVec3(arc.lat2, arc.lon2, 1);
        const steps = 32;
        ctx.beginPath();
        let started = false;
        const pulsePos = ((t * 0.32 + arc.phase) % 1);
        let pulseX = 0, pulseY = 0, pulseVisible = false;

        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          // Spherical lerp + altitude boost
          const mx = p1.x * (1 - u) + p2.x * u;
          const my = p1.y * (1 - u) + p2.y * u;
          const mz = p1.z * (1 - u) + p2.z * u;
          const len = Math.hypot(mx, my, mz) || 1;
          const alt = 1 + Math.sin(u * Math.PI) * 0.42;
          const rp = rotate({ x: (mx / len) * alt, y: (my / len) * alt, z: (mz / len) * alt }, rx, ry, 0);
          const pr = project(rp, cx, cy, R, fov);
          if (Math.abs(u - pulsePos) < 0.04 && rp.z < 0.4) {
            pulseX = pr.x;
            pulseY = pr.y;
            pulseVisible = true;
          }
          if (!started) { ctx.moveTo(pr.x, pr.y); started = true; }
          else ctx.lineTo(pr.x, pr.y);
        }
        ctx.strokeStyle = arc.color;
        ctx.globalAlpha = 0.45 * alpha;
        ctx.lineWidth = 1.4;
        ctx.stroke();

        if (pulseVisible) {
          drawSprite(arc.color === "#f43fd2" ? spriteMagenta : spriteWhite, pulseX, pulseY, 10, 0.95 * alpha);
        }
      });

      // Continuous glowing orbital rings (cyan + magenta + white plasma streams)
      const ringSpecs = [
        { rad: 1.38, tiltX: 0.48, tiltZ: 0.32, color: "rgba(34, 224, 255,", lw: 1.8, dash: [180, 90], speed: 0.45 },
        { rad: 1.56, tiltX: -0.58, tiltZ: -0.25, color: "rgba(244, 63, 210,", lw: 1.6, dash: [120, 110], speed: -0.34 },
        { rad: 1.72, tiltX: 0.22, tiltZ: 0.72, color: "rgba(186, 230, 255,", lw: 1.1, dash: [70, 80], speed: 0.25 },
      ];
      ringSpecs.forEach((ring, idx) => {
        ctx.beginPath();
        for (let s = 0; s <= 90; s++) {
          const a = (s / 90) * Math.PI * 2 + t * ring.speed;
          const v = { x: Math.cos(a) * ring.rad, y: 0, z: Math.sin(a) * ring.rad };
          const rv = rotate(v, ring.tiltX + rx * 0.25, ry * 0.12 + idx * 0.5, ring.tiltZ);
          const pr = project(rv, cx, cy, R, fov);
          if (s === 0) ctx.moveTo(pr.x, pr.y);
          else ctx.lineTo(pr.x, pr.y);
        }
        ctx.setLineDash(ring.dash);
        ctx.lineDashOffset = -t * 48 * (idx % 2 === 0 ? 1 : -1);
        ctx.strokeStyle = `${ring.color} ${0.65 * alpha})`;
        ctx.lineWidth = ring.lw;
        ctx.stroke();
      });
      ctx.setLineDash([]);

      // Orbiting particles & floating hexagonal tech node icons
      for (let i = 0; i < ringParticles.length; i++) {
        const rp = ringParticles[i];
        const a = rp.angle + t * rp.speed;
        const v = { x: Math.cos(a) * rp.radius, y: rp.yOffset, z: Math.sin(a) * rp.radius };
        const rv = rotate(v, rp.tiltX + rx * 0.25, ry * 0.12, rp.tiltZ);
        const pr = project(rv, cx, cy, R, fov);
        const depth = Math.max(0.18, Math.min(1, (-rv.z + 1.8) / 3.2));
        const sp = rp.color === "magenta" ? spriteMagenta : rp.color === "white" ? spriteWhite : spriteCyan;
        drawSprite(sp, pr.x, pr.y, rp.size * 3.1 * pr.scale, alpha * depth * 0.85);
      }

      // Floating hexagonal node beacons (PYTIA / CLARE MAZZETTI inspired)
      for (let h = 0; h < 6; h++) {
        const a = (h / 6) * Math.PI * 2 + t * 0.22;
        const v = { x: Math.cos(a) * 1.56, y: Math.sin(a * 2 + t) * 0.14, z: Math.sin(a) * 1.56 };
        const rv = rotate(v, h % 2 === 0 ? 0.42 : -0.52, ry * 0.15, h % 2 === 0 ? 0.28 : -0.22);
        const pr = project(rv, cx, cy, R, fov);
        const isFront = rv.z < 0.25;
        drawHexagon(
          pr.x,
          pr.y,
          (isFront ? 10.5 : 7.5) * pr.scale,
          h % 2 === 0 ? "#22e0ff" : "#f43fd2",
          "rgba(8, 22, 52, 0.72)",
          alpha * (isFront ? 0.92 : 0.4)
        );
      }

      ctx.restore();
    };

    const renderSphere = (alpha: number, cx: number, cy: number, R: number, fov: number, t: number, rx: number, ry: number) => {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      const bgGlow = ctx.createRadialGradient(cx, cy, R * 0.08, cx, cy, R * 1.85);
      bgGlow.addColorStop(0, `rgba(124, 58, 237, ${0.32 * alpha})`);
      bgGlow.addColorStop(0.42, `rgba(0, 180, 255, ${0.18 * alpha})`);
      bgGlow.addColorStop(0.75, `rgba(244, 63, 210, ${0.08 * alpha})`);
      bgGlow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = bgGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.85, 0, Math.PI * 2);
      ctx.fill();

      // Translucent swirling energy ribbons wrapped around the sphere (PYTIA style)
      for (let rb = 0; rb < 5; rb++) {
        ctx.beginPath();
        const ribbonTiltX = -0.9 + rb * 0.42 + Math.sin(t * 0.35 + rb) * 0.2;
        const ribbonTiltZ = 0.2 + rb * 0.55;
        for (let s = 0; s <= 120; s++) {
          const a = (s / 120) * Math.PI * 2;
          const wave = Math.sin(a * 5 + t * 2.1 + rb * 1.4) * 0.14;
          const rr = 1.18 + rb * 0.11 + wave;
          const v = {
            x: Math.cos(a) * rr,
            y: Math.sin(a * 3 + t * 1.2 + rb) * 0.24,
            z: Math.sin(a) * rr,
          };
          const rv = rotate(v, ribbonTiltX + rx * 0.35, ry * 0.5 + t * 0.18 * (rb % 2 === 0 ? 1 : -1), ribbonTiltZ);
          const pr = project(rv, cx, cy, R, fov);
          if (s === 0) ctx.moveTo(pr.x, pr.y);
          else ctx.lineTo(pr.x, pr.y);
        }
        const grad = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
        grad.addColorStop(0, `rgba(34, 224, 255, ${(0.42 - rb * 0.05) * alpha})`);
        grad.addColorStop(0.5, `rgba(147, 51, 234, ${(0.52 - rb * 0.05) * alpha})`);
        grad.addColorStop(1, `rgba(244, 63, 210, ${(0.42 - rb * 0.05) * alpha})`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.6 - rb * 0.35;
        ctx.stroke();
      }

      // Rippling 3D harmonic particle cloud
      for (let i = 0; i < sphereParticles.length; i++) {
        const sp = sphereParticles[i];
        const disp =
          Math.sin(sp.phi * 6 + t * 2.3) * 0.07 +
          Math.cos(sp.theta * 4 - t * 1.7) * 0.065;
        const rr = sp.baseR + disp;
        const sinP = Math.sin(sp.phi);
        const v: Vec3 = {
          x: rr * sinP * Math.cos(sp.theta),
          y: rr * Math.cos(sp.phi),
          z: rr * sinP * Math.sin(sp.theta),
        };
        const rv = rotate(v, rx, ry * 1.15, 0.12);
        const pr = project(rv, cx, cy, R, fov);
        const depth = Math.max(0.1, Math.min(1, (-rv.z + 1.2) / 2.2));
        const sprite =
          sp.hue < 0.33 ? spriteCyan : sp.hue < 0.66 ? spriteViolet : spriteMagenta;
        drawSprite(sprite, pr.x, pr.y, sp.size * 3.1 * pr.scale, alpha * depth * 0.92);
      }

      // Luminous inner core orb
      drawSprite(spriteWhite, cx, cy, R * 0.32, 0.32 * alpha);
      drawSprite(spriteCyan, cx, cy, R * 0.56, 0.25 * alpha);

      ctx.restore();
    };

    const renderCube = (alpha: number, cx: number, cy: number, R: number, fov: number, t: number, rx: number, ry: number) => {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      const bgGlow = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.8);
      bgGlow.addColorStop(0, `rgba(34, 224, 255, ${0.24 * alpha})`);
      bgGlow.addColorStop(0.5, `rgba(139, 92, 246, ${0.18 * alpha})`);
      bgGlow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = bgGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Floor neon reflection shimmer (CRYPTIO style)
      const floorY = cy + R * 1.48;
      const refGrad = ctx.createRadialGradient(cx, floorY, 6, cx, floorY, R * 1.35);
      refGrad.addColorStop(0, `rgba(34, 224, 255, ${0.32 * alpha})`);
      refGrad.addColorStop(0.45, `rgba(244, 63, 210, ${0.16 * alpha})`);
      refGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = refGrad;
      ctx.save();
      ctx.translate(cx, floorY);
      ctx.scale(1, 0.22);
      ctx.beginPath();
      ctx.arc(0, 0, R * 1.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const verts: Vec3[] = [
        { x: -1, y: -1, z: -1 }, { x: 1, y: -1, z: -1 },
        { x: 1, y: 1, z: -1 }, { x: -1, y: 1, z: -1 },
        { x: -1, y: -1, z: 1 }, { x: 1, y: -1, z: 1 },
        { x: 1, y: 1, z: 1 }, { x: -1, y: 1, z: 1 },
      ];
      const edges: [number, number][] = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7],
      ];
      const faces: [number, number, number, number][] = [
        [0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4],
        [2, 3, 7, 6], [0, 3, 7, 4], [1, 2, 6, 5],
      ];

      const drawCubeLayer = (scale: number, rotOffX: number, rotOffY: number, rotOffZ: number, fillA: number, edgeColor: string, showNodes: boolean) => {
        const floatY = Math.sin(t * 1.3) * 0.08;
        const proj = verts.map((v) => {
          const rv = rotate(
            { x: v.x * scale, y: v.y * scale + floatY, z: v.z * scale },
            rx + rotOffX,
            ry + rotOffY,
            rotOffZ
          );
          return project(rv, cx, cy, R, fov);
        });

        // Translucent glowing glass faces
        const sortedFaces = faces
          .map((f, idx) => ({ f, idx, z: (proj[f[0]].z + proj[f[1]].z + proj[f[2]].z + proj[f[3]].z) / 4 }))
          .sort((a, b) => b.z - a.z);

        sortedFaces.forEach(({ f, idx }) => {
          const p0 = proj[f[0]], p1 = proj[f[1]], p2 = proj[f[2]], p3 = proj[f[3]];
          const fg = ctx.createLinearGradient(p0.x, p0.y, p2.x, p2.y);
          if (idx % 2 === 0) {
            fg.addColorStop(0, `rgba(0, 212, 255, ${fillA * alpha})`);
            fg.addColorStop(1, `rgba(124, 58, 237, ${fillA * 0.85 * alpha})`);
          } else {
            fg.addColorStop(0, `rgba(244, 63, 210, ${fillA * 0.9 * alpha})`);
            fg.addColorStop(1, `rgba(37, 99, 235, ${fillA * alpha})`);
          }
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.lineTo(p3.x, p3.y);
          ctx.closePath();
          ctx.fillStyle = fg;
          ctx.fill();
        });

        // Neon edges
        edges.forEach(([a, b]) => {
          ctx.beginPath();
          ctx.moveTo(proj[a].x, proj[a].y);
          ctx.lineTo(proj[b].x, proj[b].y);
          ctx.strokeStyle = edgeColor;
          ctx.globalAlpha = alpha * 0.88;
          ctx.lineWidth = showNodes ? 2.2 : 1.3;
          ctx.stroke();

          if (showNodes) {
            // Dotted iridescent particles along each cube edge (BLACKBOX style)
            for (let s = 1; s < 7; s++) {
              const u = s / 7;
              const px = proj[a].x * (1 - u) + proj[b].x * u;
              const py = proj[a].y * (1 - u) + proj[b].y * u;
              drawSprite(s % 2 === 0 ? spriteCyan : spriteMagenta, px, py, 6.5, alpha * 0.72);
            }
          }
        });

        if (showNodes) {
          proj.forEach((p, idx) => {
            drawSprite(idx % 2 === 0 ? spriteWhite : spriteCyan, p.x, p.y, 15 * p.scale, alpha * 0.95);
          });
        }
      };

      // Outer wireframe particle cube + mid glossy glass cube + inner counter-rotating core
      drawCubeLayer(0.95, 0.25, t * 0.2, 0.12, 0.08, "#22e0ff", true);
      drawCubeLayer(0.66, -0.35 + t * 0.18, -t * 0.34, 0.4, 0.22, "#f43fd2", false);
      drawCubeLayer(0.36, t * 0.55, t * 0.42, -0.28, 0.34, "#ffffff", true);

      // Orbiting geometric dust around the cube
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * Math.PI * 2 + t * 0.25;
        const rr = 1.42 + (i % 5) * 0.09;
        const rv = rotate({ x: Math.cos(a) * rr, y: Math.sin(a * 3 + t) * 0.55, z: Math.sin(a) * rr }, rx * 0.5, ry * 0.4, 0.2);
        const pr = project(rv, cx, cy, R, fov);
        drawSprite(i % 3 === 0 ? spriteMagenta : spriteCyan, pr.x, pr.y, 5.2 * pr.scale, alpha * 0.75);
      }

      ctx.restore();
    };

    const renderRibbon = (alpha: number, cx: number, cy: number, R: number, fov: number, t: number, rx: number, ry: number) => {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      const bgGlow = ctx.createRadialGradient(cx, cy, R * 0.05, cx, cy, R * 1.9);
      bgGlow.addColorStop(0, `rgba(147, 197, 253, ${0.28 * alpha})`);
      bgGlow.addColorStop(0.45, `rgba(167, 139, 250, ${0.22 * alpha})`);
      bgGlow.addColorStop(0.75, `rgba(244, 114, 182, ${0.14 * alpha})`);
      bgGlow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = bgGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Procedural twisted/ribbed harmonic sphere (sculptural Arthean ribbon form)
      const strands = 18;
      for (let st = 0; st < strands; st++) {
        const phase = (st / strands) * Math.PI * 2;
        ctx.beginPath();
        const segs = 140;
        for (let i = 0; i <= segs; i++) {
          const u = (i / segs) * Math.PI * 2;
          const p = 2;
          const q = 3;
          const rTor = 0.85 + Math.cos(q * u + phase + t * 0.65) * 0.34;
          const v: Vec3 = {
            x: rTor * Math.cos(p * u + phase * 0.35),
            y: rTor * Math.sin(p * u + phase * 0.35),
            z: Math.sin(q * u + phase + t * 0.65) * 0.62,
          };
          const rv = rotate(v, rx + 0.15, ry * 0.85 + t * 0.18, Math.sin(t * 0.2) * 0.2);
          const pr = project(rv, cx, cy, R * 0.96, fov);
          if (i === 0) ctx.moveTo(pr.x, pr.y);
          else ctx.lineTo(pr.x, pr.y);
        }
        const hue = 195 + (st / strands) * 125;
        ctx.strokeStyle = `hsla(${hue}, 95%, 72%, ${0.42 * alpha})`;
        ctx.lineWidth = 2.0 + Math.sin(st * 1.3 + t) * 0.7;
        ctx.stroke();
      }

      // Specular floating shimmer beads along primary knot
      for (let i = 0; i < 120; i++) {
        const u = (i / 120) * Math.PI * 2 + t * 0.28;
        const rTor = 0.85 + Math.cos(3 * u + t * 0.65) * 0.34;
        const v: Vec3 = {
          x: rTor * Math.cos(2 * u),
          y: rTor * Math.sin(2 * u),
          z: Math.sin(3 * u + t * 0.65) * 0.62,
        };
        const rv = rotate(v, rx + 0.15, ry * 0.85 + t * 0.18, Math.sin(t * 0.2) * 0.2);
        const pr = project(rv, cx, cy, R * 0.96, fov);
        drawSprite(i % 2 === 0 ? spriteWhite : spriteViolet, pr.x, pr.y, 7.5 * pr.scale, alpha * 0.72);
      }

      ctx.restore();
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      if (!pausedRef.current && !reduceMotion) {
        elapsed += dt;
        if (!dragActive) {
          userYaw += dt * 0.22;
        }
      }
      if (!dragActive) {
        userYaw += velYaw;
        userPitch = Math.max(-1.1, Math.min(1.1, userPitch + velPitch));
        velYaw *= 0.93;
        velPitch *= 0.93;
      }

      // Smooth mouse parallax easing
      mouseNX += (targetMouseNX - mouseNX) * 0.06;
      mouseNY += (targetMouseNY - mouseNY) * 0.06;

      // Cross-fade weights smoothly
      (["globe", "sphere", "cube", "ribbon"] as SceneMode[]).forEach((k) => {
        const target = modeRef.current === k ? 1 : 0;
        weights[k] += (target - weights[k]) * Math.min(1, dt * 6.5);
        if (Math.abs(target - weights[k]) < 0.002) weights[k] = target;
      });

      ctx.clearRect(0, 0, width, height);

      // Draw deep ambient space dust field
      const cx = width * 0.5;
      const cy = height * 0.5;
      const radius = Math.min(width, height) * 0.285;
      const fov = 920;

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        const sx = cx + (st.x * width * 0.5) + mouseNX * (14 + st.z * 26);
        const sy = cy + (st.y * height * 0.5) + mouseNY * (12 + st.z * 22);
        const tw = 0.45 + Math.sin(elapsed * (1.2 + st.speed) + st.twinkle) * 0.55;
        const sp = st.color === "magenta" ? spriteMagenta : st.color === "white" ? spriteWhite : spriteCyan;
        drawSprite(sp, sx, sy, st.size * 2.8, tw * 0.55);
      }
      ctx.restore();

      const rx = userPitch + mouseNY * 0.16;
      const ry = userYaw + mouseNX * 0.24;

      if (weights.globe > 0.01) renderGlobe(weights.globe, cx, cy, radius, fov, elapsed, rx, ry);
      if (weights.sphere > 0.01) renderSphere(weights.sphere, cx, cy, radius, fov, elapsed, rx, ry);
      if (weights.cube > 0.01) renderCube(weights.cube, cx, cy, radius * 0.94, fov, elapsed, rx, ry);
      if (weights.ribbon > 0.01) renderRibbon(weights.ribbon, cx, cy, radius * 1.02, fov, elapsed, rx, ry);
    };

    drawScene = renderFrame;
    const tick = (now: number) => {
      renderFrame(now);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  return (
    <div className={`arthean-canvas-wrap ${className}`}>
      <canvas
        ref={canvasRef}
        className="arthean-canvas"
        role="img"
        aria-label={`Interactive 3D animation showcase in ${mode} mode. Drag to rotate.`}
      />
    </div>
  );
}
