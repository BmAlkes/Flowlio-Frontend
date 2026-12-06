import { useEffect, useRef } from "react";

/**
 * The hero's background: streams of teal particles flowing from the page edge into the product,
 * "everything flows into one place". three.js loads only when WebGL works; the loop pauses off screen,
 * in a hidden tab, and never runs for people who asked for reduced motion (one still frame instead).
 */
export function FlowScene({ className }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = host.current;
    if (!element || !webglAvailable()) return;
    let stop = () => {};
    let cancelled = false;
    void import("three").then(THREE => { if (!cancelled) stop = mount(THREE, element); }).catch(() => undefined);
    return () => { cancelled = true; stop(); };
  }, []);
  return <div ref={host} className={className} aria-hidden="true" />;
}

function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (canvas.getContext("webgl2") || canvas.getContext("webgl")));
  } catch { return false; }
}

type Three = typeof import("three");

function mount(THREE: Three, element: HTMLDivElement) {
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const small = window.innerWidth < 760;
  const rtl = document.documentElement.dir === "rtl";
  const side = rtl ? -1 : 1;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x000000, 0);
  element.appendChild(renderer.domElement);
  renderer.domElement.style.cssText = "width:100%;height:100%;display:block";

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0, 14);
  const group = new THREE.Group();
  scene.add(group);

  // Streams start around the page edge and meet where the product sits.
  const target = new THREE.Vector3(3.6 * side, 0.3, 0);
  const STREAMS = small ? 5 : 8;
  const PER = small ? 70 : 160;
  const SAMPLES = 220;
  const random = seeded(7);
  const lut: Float32Array[] = [];
  const lineMaterial = new THREE.LineBasicMaterial({ color: 0x1797b9, transparent: true, opacity: 0.16 });
  const disposables: { dispose: () => void }[] = [lineMaterial];

  for (let s = 0; s < STREAMS; s++) {
    const angle = (s / STREAMS) * Math.PI * 1.3 - Math.PI * 0.65;
    const start = new THREE.Vector3(-11 * side, Math.sin(angle) * 7, -2 + random() * 3);
    const mid1 = new THREE.Vector3(-5 * side + random() * 2, start.y * 0.55 + (random() - 0.5) * 2.5, random() * 2 - 1);
    const mid2 = new THREE.Vector3(0.5 * side, start.y * 0.2 + (random() - 0.5) * 1.6, random() - 0.5);
    const curve = new THREE.CatmullRomCurve3([start, mid1, mid2, target]);
    const points = curve.getSpacedPoints(SAMPLES - 1);
    const table = new Float32Array(SAMPLES * 3);
    points.forEach((p, i) => table.set([p.x, p.y, p.z], i * 3));
    lut.push(table);
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    disposables.push(geometry);
    group.add(new THREE.Line(geometry, lineMaterial));
  }

  const count = STREAMS * PER;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const stream = new Uint8Array(count);
  const offset = new Float32Array(count);
  const speed = new Float32Array(count);
  const jitter = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    stream[i] = i % STREAMS;
    offset[i] = random();
    speed[i] = 0.035 + random() * 0.05;
    jitter.set([(random() - 0.5) * 1.4, (random() - 0.5) * 1.4, (random() - 0.5) * 1.4], i * 3);
  }
  const far = new THREE.Color("#9fe0f0"), near = new THREE.Color("#1797b9"), mixed = new THREE.Color();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const sprite = dotTexture(THREE);
  const material = new THREE.PointsMaterial({ size: small ? 0.16 : 0.13, map: sprite, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.NormalBlending, opacity: 0.9 });
  disposables.push(geometry, material, sprite);
  group.add(new THREE.Points(geometry, material));

  function place(time: number) {
    for (let i = 0; i < count; i++) {
      const t = (offset[i] + time * speed[i]) % 1;
      const table = lut[stream[i]];
      const k = Math.min(SAMPLES - 1, Math.floor(t * (SAMPLES - 1))) * 3;
      const spread = (1 - t) * (1 - t);
      positions[i * 3] = table[k] + jitter[i * 3] * spread;
      positions[i * 3 + 1] = table[k + 1] + jitter[i * 3 + 1] * spread;
      positions[i * 3 + 2] = table[k + 2] + jitter[i * 3 + 2] * spread;
      mixed.copy(far).lerp(near, t);
      colors.set([mixed.r, mixed.g, mixed.b], i * 3);
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.color.needsUpdate = true;
  }

  const pointer = { x: 0, y: 0 };
  const onPointer = (event: PointerEvent) => {
    pointer.x = (event.clientX / window.innerWidth - 0.5) * 2;
    pointer.y = (event.clientY / window.innerHeight - 0.5) * 2;
  };

  function resize() {
    const { width, height } = element.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  let frame = 0, visible = true, last = performance.now(), clock = 0;
  function render() {
    // Scrolling past the hero tilts the streams away.
    const scrolled = Math.min(1, window.scrollY / Math.max(1, element.offsetHeight));
    group.rotation.y += ((pointer.x * 0.12) - group.rotation.y) * 0.05;
    group.rotation.x += ((pointer.y * 0.06 + scrolled * 0.35) - group.rotation.x) * 0.05;
    renderer.render(scene, camera);
  }
  function loop(now: number) {
    frame = 0;
    if (!visible || document.hidden) return;
    clock += Math.min(0.05, (now - last) / 1000);
    last = now;
    place(clock);
    render();
    frame = requestAnimationFrame(loop);
  }
  function start() { if (!frame && !reduce) { last = performance.now(); frame = requestAnimationFrame(loop); } }

  const resizeObserver = new ResizeObserver(() => { resize(); if (reduce) render(); });
  resizeObserver.observe(element);
  const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) start(); });
  intersection.observe(element);
  const onVisibility = () => { if (!document.hidden) start(); };
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pointermove", onPointer, { passive: true });

  resize();
  place(reduce ? 0.5 : 0);
  render();
  start();

  return () => {
    cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    intersection.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("pointermove", onPointer);
    disposables.forEach(item => item.dispose());
    renderer.dispose();
    renderer.domElement.remove();
  };
}

/** A soft round dot, drawn once, so particles aren't squares. */
function dotTexture(THREE: Three) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const context = canvas.getContext("2d")!;
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.45, "rgba(255,255,255,0.85)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Same layout on every visit, so the hero doesn't jump between reloads. */
function seeded(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}
