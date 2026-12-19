"use client";

import { useEffect, useRef } from "react";

/**
 * Step 9: a minimal 3D scan of the user's suburb, drawn with Three.js (loaded only on this step).
 *
 * Choreography follows the same clock as the step (startRef; "Skip" moves it to the end):
 *   phase 0  reading:   camera glides in, a gold scan ring pulses out from the home
 *   phase 1  sources:   4 source nodes rise on the edge; arcs grow from each to the home, data packets travel
 *   phase 2  sales:     a warm value heatmap washes over the blocks; nearby sold homes rise in gold
 *   phase 3  checking:  arcs brighten and thicken in their source colour, packets speed up
 *   phase 4  writing:   scan calms, camera eases higher
 *   phase 5  done:      the home's ring settles
 * Palette: cream ground, white blocks, ink home, gold accents. Transparent canvas over the cream panel.
 * Reduced motion never mounts this (the step shows the report at once). If WebGL fails, onFail() is called.
 */

export type ScanTimeline = { total: number; phases: readonly number[] };

const GOLD = 0xee9f3a;
const INK = 0x1b1f26;
const BLOCK = 0xfdfbf7;
const GROUND = 0xf1ece3;

/** Seeded random, so the same suburb always builds the same streets. */
/** Gap between sources being read (ms). Shared with ai-report.tsx, so the list ticks and the 3D arcs stay in step. */
export const SOURCE_STAGGER = 700;

function rng(seedWord: string) {
  let a = 0;
  for (const c of seedWord) a = (a * 31 + c.charCodeAt(0)) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
const easeInOut = (x: number) => {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

export function SuburbScan3D({
  seed,
  sales,
  startRef,
  timeline,
  sourceColors,
  onFail,
}: {
  seed: string;
  sales: number;
  startRef: React.RefObject<number>;
  timeline: ScanTimeline;
  /** One colour per source (4), shared with the log so the scene reads like a legend. */
  sourceColors: string[];
  onFail: () => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import("three");
      if (disposed) return;

      let renderer: import("three").WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
      } catch {
        onFail();
        return;
      }
      // Capped pixel ratio: crisp enough, and much lighter on high-density screens.
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      host.appendChild(renderer.domElement);
      renderer.domElement.style.display = "block";

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
      const disposables: { dispose: () => void }[] = [];
      const track = <T extends { dispose: () => void }>(x: T) => (disposables.push(x), x);

      // Light: soft and even, so it reads as a clean model rather than a game.
      scene.add(new THREE.HemisphereLight(0xffffff, 0xe9e2d6, 2.2));
      const sun = new THREE.DirectionalLight(0xffffff, 1.6);
      sun.position.set(6, 12, 4);
      scene.add(sun);

      // Ground disc.
      const ground = new THREE.Mesh(
        track(new THREE.CircleGeometry(10.5, 72)),
        track(new THREE.MeshLambertMaterial({ color: GROUND })),
      );
      ground.rotation.x = -Math.PI / 2;
      scene.add(ground);

      // Buildings: one instanced mesh of white blocks on a street grid (every 4th row and column is a road).
      const rand = rng(seed);
      const cells: { x: number; z: number; h: number; d: number }[] = [];
      for (let i = -9; i <= 9; i++) {
        for (let j = -9; j <= 9; j++) {
          if (i % 4 === 0 || j % 4 === 0) continue; // streets
          const x = i * 1.0;
          const z = j * 1.0;
          const d = Math.hypot(x, z);
          if (d > 9.6 || d < 1.6) continue;
          if (rand() < 0.18) continue; // empty lots
          cells.push({ x, z, h: 0.25 + rand() * (d < 5 ? 0.7 : 1.1), d });
        }
      }
      const blockGeo = track(new THREE.BoxGeometry(0.78, 1, 0.78));
      blockGeo.translate(0, 0.5, 0);
      const blockMat = track(new THREE.MeshLambertMaterial({ color: 0xffffff }));
      const blocks = new THREE.InstancedMesh(blockGeo, blockMat, cells.length);
      const m = new THREE.Matrix4();
      const white = new THREE.Color(BLOCK);
      const gold = new THREE.Color(GOLD);
      const tmp = new THREE.Color();
      // Value heatmap: closer to the home and taller = warmer (cream to peach to amber).
      const heatLow = new THREE.Color(0xfbe9d0);
      const heatHigh = new THREE.Color(0xf2b46a);
      const heatOf = (c: { d: number; h: number }) => new THREE.Color().copy(heatLow).lerp(heatHigh, clamp01(0.85 - c.d / 11 + c.h * 0.25));
      const heat = cells.map(heatOf);
      cells.forEach((c, k) => {
        m.makeScale(1, c.h, 1).setPosition(c.x, 0, c.z);
        blocks.setMatrixAt(k, m);
        blocks.setColorAt(k, white);
      });
      scene.add(blocks);

      // "Sold" homes: the nearest few blocks within ~5 units, picked with the seed.
      const soldCount = Math.min(9, Math.max(5, Math.round(sales / 4)));
      const sold = cells
        .map((c, k) => ({ k, c, r: rand() }))
        .filter((x) => x.c.d < 6)
        .sort((a, b) => a.r - b.r)
        .slice(0, soldCount)
        .map((x, order) => ({ ...x, order }));

      // The home: an ink block with a gold ring on the ground.
      const home = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 1.5, 1.1)), track(new THREE.MeshLambertMaterial({ color: INK })));
      home.position.y = 0.75;
      scene.add(home);
      const roof = new THREE.Mesh(track(new THREE.ConeGeometry(0.86, 0.6, 4)), track(new THREE.MeshLambertMaterial({ color: INK })));
      roof.position.y = 1.8;
      roof.rotation.y = Math.PI / 4;
      scene.add(roof);
      const homeRing = new THREE.Mesh(
        track(new THREE.RingGeometry(1.05, 1.22, 64)),
        track(new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, side: THREE.DoubleSide })),
      );
      homeRing.rotation.x = -Math.PI / 2;
      homeRing.position.y = 0.02;
      scene.add(homeRing);

      // Scan pulses: thin gold rings that spread out from the home.
      const pulseMat = track(new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      const pulses = Array.from({ length: 2 }, () => {
        const p = new THREE.Mesh(track(new THREE.RingGeometry(0.96, 1, 96)), pulseMat.clone());
        track(p.material as import("three").Material);
        p.rotation.x = -Math.PI / 2;
        p.position.y = 0.03;
        scene.add(p);
        return p;
      });

      // Sources: one node per source on the edge, an arc from each to the roof, and data packets on each arc.
      const angles = [-0.9, 0.36, 1.61, 2.87, 4.13].slice(0, Math.max(1, sourceColors.length));
      const nodeGeo = track(new THREE.OctahedronGeometry(0.32, 0));
      const arcs = angles.map((a, i) => {
        const tint = new THREE.Color(sourceColors[i] ?? "#EE9F3A");
        const from = new THREE.Vector3(Math.cos(a) * 9.2, 2.6, Math.sin(a) * 9.2);
        const to = new THREE.Vector3(0, 2.1, 0);
        const mid = from.clone().lerp(to, 0.5).add(new THREE.Vector3(0, 3.2, 0));
        const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
        const pts = curve.getPoints(64);
        const geo = track(new THREE.BufferGeometry().setFromPoints(pts));
        geo.setDrawRange(0, 0);
        const mat = track(new THREE.LineBasicMaterial({ color: tint, transparent: true, opacity: 0.45 }));
        const line = new THREE.Line(geo, mat);
        scene.add(line);
        const node = new THREE.Mesh(nodeGeo, track(new THREE.MeshLambertMaterial({ color: tint, transparent: true })));
        node.position.copy(from);
        scene.add(node);
        const packet = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.11, 12, 12)),
          track(new THREE.MeshBasicMaterial({ color: tint, transparent: true })),
        );
        scene.add(packet);
        // A second, trailing packet makes the stream read as continuous data.
        const trail = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.07, 10, 10)),
          track(new THREE.MeshBasicMaterial({ color: tint, transparent: true })),
        );
        scene.add(trail);
        return { curve, geo, mat, node, packet, trail };
      });

      // Weather and environment: light rain drifting over the suburb while that source is read.
      const RAIN = 140;
      const rainPos = new Float32Array(RAIN * 3);
      const rainSpeed: number[] = [];
      for (let k = 0; k < RAIN; k++) {
        const ang = rand() * Math.PI * 2;
        const rad = Math.sqrt(rand()) * 9.5;
        rainPos[k * 3] = Math.cos(ang) * rad;
        rainPos[k * 3 + 1] = 0.5 + rand() * 6;
        rainPos[k * 3 + 2] = Math.sin(ang) * rad;
        rainSpeed.push(0.004 + rand() * 0.003);
      }
      const rainGeo = track(new THREE.BufferGeometry());
      rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
      const rainMat = track(new THREE.PointsMaterial({ color: 0x8c8478, size: 0.09, transparent: true, opacity: 0, depthWrite: false }));
      const rain = new THREE.Points(rainGeo, rainMat);
      scene.add(rain);
      let lastT = 0;

      // Size to the host.
      const resize = () => {
        const w = host.clientWidth;
        const h = host.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        renderer.domElement.style.width = `${w}px`;
        renderer.domElement.style.height = `${h}px`;
        camera.aspect = w / h;
        // Pull back a touch and lift the scene so the ground has room below it.
        camera.zoom = 0.88;
        camera.setViewOffset(w, h, 0, h * 0.07, w, h);
        camera.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(resize);
      ro.observe(host);
      resize();

      const { total, phases } = timeline;
      let raf = 0;

      const frame = () => {
        const t = Math.min(total, performance.now() - (startRef.current ?? 0));
        const p = (i: number, span?: number) => clamp01((t - phases[i]) / (span ?? phases[i + 1] - phases[i]));
        const done = t >= phases[5];

        // Camera: glide in, slow orbit, ease higher while writing.
        const intro = easeOut(t / 1800);
        const lift = easeInOut(p(4, 2400));
        const orbit = 0.55 + t * 0.00006;
        const radius = 33 - 8 * intro - 1.5 * lift;
        const height = 21 - 5 * intro + 5 * lift;
        camera.position.set(Math.cos(orbit) * radius, height, Math.sin(orbit) * radius);
        camera.lookAt(0, 0.2, 0);

        // Scan pulses: run until writing starts, then fade away.
        const calm = 1 - easeOut(p(4, 1200));
        pulses.forEach((ring, i) => {
          const cycle = ((t / 2200 + i * 0.5) % 1 + 1) % 1;
          const s = 0.6 + cycle * 10;
          ring.scale.set(s, s, s);
          (ring.material as import("three").MeshBasicMaterial).opacity = (1 - cycle) * 0.55 * calm * intro;
        });

        // Sources and arcs.
        const checked = easeOut(p(3, 900));
        arcs.forEach((a, i) => {
          const appear = easeOut((t - phases[1] - 150 - i * SOURCE_STAGGER) / 900);
          const grow = easeInOut((t - phases[1] - 400 - i * SOURCE_STAGGER) / 1200);
          // The moment this source is checked (its arc reaches home; matches the tick in the list): the node pulses.
          const hit = (t - phases[1] - 1600 - i * SOURCE_STAGGER) / 600;
          const pulse = hit > 0 && hit < 1 ? Math.sin(hit * Math.PI) : 0;
          a.node.position.y = 2.6 + (1 - appear) * -1.2;
          (a.node.material as import("three").MeshLambertMaterial).opacity = appear;
          a.node.rotation.y = t * 0.0012 + i;
          a.geo.setDrawRange(0, Math.floor(65 * grow));
          a.mat.opacity = 0.45 + 0.5 * checked;
          a.node.scale.setScalar((1 + 0.25 * checked) * (1 + 0.8 * pulse));

          // Packets travel home along finished arcs, faster once facts are being checked.
          const live = grow >= 1 && !done;
          const speed = 1500 - 600 * checked;
          const u = (((t + i * 377) / speed) % 1 + 1) % 1;
          a.packet.position.copy(a.curve.getPoint(u));
          (a.packet.material as import("three").MeshBasicMaterial).opacity = live ? Math.sin(u * Math.PI) * calm : 0;
          const u2 = (u + 0.88) % 1;
          a.trail.position.copy(a.curve.getPoint(u2));
          (a.trail.material as import("three").MeshBasicMaterial).opacity = live ? Math.sin(u2 * Math.PI) * calm * 0.6 : 0;
        });

        // Rain: fades in as the weather source is being read, falls softly, fades out once writing starts.
        const envAt = phases[1] + 1600 + 4 * SOURCE_STAGGER;
        const rainOn = sourceColors.length > 4 ? clamp01((t - envAt + 1400) / 600) * (1 - clamp01((t - phases[4]) / 800)) : 0;
        rainMat.opacity = rainOn * 0.55;
        if (rainOn > 0) {
          const dt = Math.min(50, t - lastT);
          for (let k = 0; k < RAIN; k++) {
            let y = rainPos[k * 3 + 1] - rainSpeed[k] * dt;
            if (y < 0.3) y += 6;
            rainPos[k * 3 + 1] = y;
          }
          rainGeo.attributes.position.needsUpdate = true;
        }
        lastT = t;

        // Heatmap: washes outward from the home during "comparing sales", then stays as a soft tint.
        const washR = easeOut(p(2, 1600)) * 11;
        cells.forEach((c, k) => {
          const w = clamp01((washR - c.d) / 1.5);
          blocks.setColorAt(k, tmp.copy(white).lerp(heat[k], w * 0.85));
        });

        // Sold homes rise and turn gold, one after another.
        sold.forEach((x) => {
          const q = easeOut((t - phases[2] - 200 - x.order * 300) / 800);
          const h = x.c.h * (1 + 0.25 * q);
          m.makeScale(1, h, 1).setPosition(x.c.x, 0, x.c.z);
          blocks.setMatrixAt(x.k, m);
          blocks.setColorAt(x.k, tmp.copy(white).lerp(heat[x.k], 0.85).lerp(gold, q));
        });
        blocks.instanceMatrix.needsUpdate = true;
        if (blocks.instanceColor) blocks.instanceColor.needsUpdate = true;

        // Home ring: gentle presence, settles bright when done.
        const ringPulse = done ? 1 : 0.55 + 0.25 * Math.sin(t / 420);
        (homeRing.material as import("three").MeshBasicMaterial).opacity = ringPulse * intro;
        const rs = done ? 1 + 0.25 * easeOut((t - phases[5]) / 500) : 1;
        homeRing.scale.set(rs, rs, rs);

        renderer.render(scene, camera);
        if (t < total) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);

      // Pause when off screen.
      const io = new IntersectionObserver(([e]) => {
        cancelAnimationFrame(raf);
        if (e.isIntersecting) raf = requestAnimationFrame(frame);
      });
      io.observe(host);

      cleanup = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        disposables.forEach((d) => d.dispose());
        blocks.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
    // The scene is built once per mount; the clock lives in startRef.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={hostRef} aria-hidden="true" className="absolute inset-0" />;
}
