'use client';
/**
 * WebGL gallery corridor. Room photos float as panels in depth; the camera dollies forward with
 * scroll progress (fed from GSAP ScrollTrigger via `progress` ref). Out-of-focus panels are blurred
 * cheaply by sampling a lower mip level (texture LOD bias) — real depth-of-field look with no
 * post-processing pass, so it stays at 60fps on mid-range phones.
 */
import { Suspense, useMemo, useRef, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import type { Room } from '@/lib/types';

export const SPACING = 7;
const START_Z = 5.2;
const FOCUS = 5; // focal distance in front of the camera
const PANEL_H = 3.1;
const BG = '#161c10';

const vertex = /* glsl */ `
  varying vec2 vUv;
  uniform float uBend;
  void main() {
    vUv = uv;
    vec3 p = position;
    // slight page-like curl while the panel flies in
    p.z += sin(uv.x * 3.14159) * uBend;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D map;
  uniform float uBlur;
  uniform float uOpacity;
  uniform float uAspect;
  uniform float uFocus;
  uniform vec3 uFog;
  uniform vec3 uGold;
  varying vec2 vUv;
  void main() {
    vec4 c = texture2D(map, vUv, uBlur);
    // soft vignette
    float v = smoothstep(0.95, 0.35, distance(vUv, vec2(0.5)));
    c.rgb *= mix(0.72, 1.0, v);
    // atmospheric fog for distant / blurred panels
    c.rgb = mix(c.rgb, uFog, clamp(uBlur / 7.0, 0.0, 0.55));
    // fine gold inner frame, brighter when in focus
    vec2 e = min(vUv, 1.0 - vUv);
    float d = min(e.x * uAspect, e.y);
    float line = smoothstep(0.006, 0.0, abs(d - 0.035));
    c.rgb = mix(c.rgb, uGold, line * (0.35 + 0.55 * uFocus));
    gl_FragColor = vec4(c.rgb, uOpacity);
    #include <colorspace_fragment>
  }
`;

export function textureUrl(url: string, mobile: boolean) {
  // Re-use Next's image optimiser: resized + AVIF/WebP compressed textures, smaller on phones.
  return `/_next/image?url=${encodeURIComponent(url)}&w=${mobile ? 640 : 1080}&q=${mobile ? 60 : 72}`;
}

function Panel({ room, index, url }: { room: Room; index: number; url: string }) {
  const texture = useTexture(url, (t) => {
    const tex = t as THREE.Texture;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.anisotropy = 4;
  }) as THREE.Texture;
  const img = texture.image as { width: number; height: number } | undefined;
  const aspect = img ? img.width / img.height : 4 / 3;
  const width = Math.min(PANEL_H * aspect, 4.6);
  const height = width / aspect;

  const mesh = useRef<THREE.Mesh>(null);
  const side = index % 2 === 0 ? -1 : 1;
  const baseZ = -index * SPACING;

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        transparent: true,
        uniforms: {
          map: { value: texture },
          uBlur: { value: 4 },
          uOpacity: { value: 0 },
          uAspect: { value: aspect },
          uFocus: { value: 0 },
          uBend: { value: 0 },
          uFog: { value: new THREE.Color(BG) },
          uGold: { value: new THREE.Color('#dde3cb') },
        },
      }),
    [texture, aspect],
  );

  useFrame((state, delta) => {
    const m = mesh.current;
    if (!m) return;
    const camZ = state.camera.position.z;
    const focusZ = camZ - FOCUS;
    const d = baseZ - focusZ; // >0: panel is between focus and camera (passing by), <0: still ahead
    const ad = Math.abs(d);
    const off = THREE.MathUtils.smoothstep(ad, 0.2, SPACING * 0.9); // 0 in focus → 1 far
    const focus = 1 - off;

    // Fly in from the side, square up in focus, then swing away as we pass.
    const tx = side * (0.35 + off * 2.4) * (d > 0 ? 1.4 : 1);
    const ty = Math.sin(index * 1.7) * 0.25 * off;
    const ry = -side * off * (d > 0 ? 0.9 : 0.55);
    const p = state.pointer;
    const tiltX = -p.y * 0.18 * focus;
    const tiltY = p.x * 0.22 * focus;

    const k = 1 - Math.pow(0.0015, delta); // frame-rate independent damping
    m.position.x += (tx - m.position.x) * k;
    m.position.y += (ty - m.position.y) * k;
    m.rotation.y += (ry + tiltY - m.rotation.y) * k;
    m.rotation.x += (tiltX - m.rotation.x) * k;
    m.position.z = baseZ;

    const u = material.uniforms;
    u.uBlur.value = Math.min(ad * 0.85, 5.5);
    u.uFocus.value = focus;
    u.uBend.value = off * 0.25 * side;
    const behind = THREE.MathUtils.smoothstep(d, FOCUS - 1.6, FOCUS - 0.4); // fade before hitting the lens
    const fadeIn = 1 - THREE.MathUtils.smoothstep(-d, SPACING * 1.4, SPACING * 2.6); // emerge from the fog
    u.uOpacity.value = (1 - behind) * fadeIn;
  });

  return (
    <mesh ref={mesh} position={[side * 2, 0, baseZ]} material={material} userData={{ slug: room.slug }}>
      <planeGeometry args={[width, height, 16, 1]} />
    </mesh>
  );
}

function Rig({ progress, count }: { progress: MutableRefObject<number>; count: number }) {
  const { camera } = useThree();
  const endZ = START_Z - (count - 1) * SPACING;
  useFrame((state, delta) => {
    const target = START_Z + (endZ - START_Z) * progress.current;
    const k = 1 - Math.pow(0.004, delta);
    camera.position.z += (target - camera.position.z) * k;
    camera.position.x += (state.pointer.x * 0.35 - camera.position.x) * k;
    camera.position.y += (state.pointer.y * 0.2 - camera.position.y) * k;
    camera.lookAt(camera.position.x * 0.3, 0, camera.position.z - 10);
  });
  return null;
}

export default function TourScene({
  rooms,
  progress,
  mobile,
  active,
}: {
  rooms: Room[];
  progress: MutableRefObject<number>;
  mobile: boolean;
  active: boolean;
}) {
  const depth = rooms.length * SPACING;
  return (
    <Canvas
      frameloop={active ? 'always' : 'never'}
      dpr={mobile ? [1, 1.5] : [1, 2]}
      gl={{ antialias: !mobile, powerPreference: 'high-performance', alpha: false, stencil: false }}
      camera={{ position: [0, 0, START_Z], fov: mobile ? 62 : 50, near: 0.1, far: 60 }}
      aria-hidden
    >
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 8, 26]} />
      <Rig progress={progress} count={rooms.length} />
      <Suspense fallback={null}>
        {rooms.map((r, i) => (
          <Panel key={r.id} room={r} index={i} url={textureUrl(r.imageUrl, mobile)} />
        ))}
      </Suspense>
      <Sparkles
        count={mobile ? 45 : 140}
        scale={[12, 7, depth + 10]}
        position={[0, 0, -depth / 2 + 4]}
        size={mobile ? 2.5 : 3}
        speed={0.35}
        opacity={0.7}
        color="#dde3cb"
      />
    </Canvas>
  );
}
