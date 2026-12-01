import * as THREE from 'three';

const base = './';

export interface TexSet {
  bg: THREE.Texture;
  floor: THREE.Texture;
  suit: THREE.Texture;
  skin: THREE.Texture;
  gold: THREE.Texture;
  stone: THREE.Texture;
  /** character renders cut from the key art (RGBA), projected onto the fighters' card meshes */
  heroPlate: THREE.Texture;
  champPlate: THREE.Texture;
}

export function loadTextures(): Promise<TexSet> {
  const loader = new THREE.TextureLoader();
  const names: Record<keyof TexSet, string> = {
    bg: 'arena_bg.jpg',
    floor: 'floor.jpg',
    suit: 'suit_red.jpg',
    skin: 'skin_blue.jpg',
    gold: 'gold.jpg',
    stone: 'stone.jpg',
    heroPlate: 'plate_hero.webp',
    champPlate: 'plate_champ.webp',
  };
  const entries = Object.entries(names) as [keyof TexSet, string][];
  return Promise.all(
    entries.map(
      ([k, file]) =>
        new Promise<[keyof TexSet, THREE.Texture]>((resolve) => {
          loader.load(
            `${base}tex/${file}`,
            (t) => {
              t.colorSpace = THREE.SRGBColorSpace;
              t.wrapS = t.wrapT = k === 'heroPlate' || k === 'champPlate' ? THREE.ClampToEdge : THREE.RepeatWrapping;
              t.anisotropy = 8;
              resolve([k, t]);
            },
            undefined,
            () => {
              const t = new THREE.Texture();
              resolve([k, t]);
            },
          );
        }),
    ),
  ).then((arr) => Object.fromEntries(arr) as unknown as TexSet);
}

let gradient: THREE.DataTexture | null = null;
export function toonGradient() {
  if (gradient) return gradient;
  const data = new Uint8Array([70, 70, 70, 255, 150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]);
  gradient = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  gradient.minFilter = THREE.NearestFilter;
  gradient.magFilter = THREE.NearestFilter;
  gradient.needsUpdate = true;
  return gradient;
}

export function toon(color: number, map?: THREE.Texture, emissive = 0x000000) {
  return new THREE.MeshToonMaterial({
    color,
    map: map ?? null,
    gradientMap: toonGradient(),
    emissive,
  });
}

const outlineCache = new Map<number, THREE.ShaderMaterial>();
/** Inverted-hull outline material (anime ink lines) */
export function outlineMat(thickness: number) {
  const key = Math.round(thickness * 10000);
  let m = outlineCache.get(key);
  if (m) return m;
  m = new THREE.ShaderMaterial({
    uniforms: { thickness: { value: thickness } },
    vertexShader: `
      uniform float thickness;
      void main(){
        vec3 p = position + normal * thickness;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `void main(){ gl_FragColor = vec4(0.04,0.02,0.05,1.0); }`,
    side: THREE.BackSide,
  });
  outlineCache.set(key, m);
  return m;
}

/**
 * Box / tri-planar style projection: projects the texture image directly onto the mesh
 * in the space of `root` (bind pose), so patterns flow continuously across body parts.
 */
export function projectTextureOnto(root: THREE.Object3D, scale: number) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.userData.project) return;
    const g = m.geometry.clone();
    const mat = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld);
    const nm = new THREE.Matrix3().getNormalMatrix(mat);
    const pos = g.attributes.position;
    const nor = g.attributes.normal;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mat);
      n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
      const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
      let u: number, w: number;
      if (az >= ax && az >= ay) { u = v.x; w = v.y; }
      else if (ax >= ay) { u = v.z; w = v.y; }
      else { u = v.x; w = v.z; }
      uv[i * 2] = u * scale + 0.5;
      uv[i * 2 + 1] = w * scale + 0.5;
    }
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    m.geometry = g;
  });
}

/** world-scaled box UVs for a single geometry (environment pieces) */
export function boxUV(g: THREE.BufferGeometry, scale: number) {
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i)), az = Math.abs(nor.getZ(i));
    let u, w;
    if (az >= ax && az >= ay) { u = x; w = y; } else if (ax >= ay) { u = z; w = y; } else { u = x; w = z; }
    uv[i * 2] = u * scale;
    uv[i * 2 + 1] = w * scale;
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

export function glowTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, inner);
  g.addColorStop(0.35, 'rgba(255,255,255,0.6)');
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function starTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.translate(64, 64);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  const spikes = 8;
  for (let i = 0; i <= spikes * 2; i++) {
    const r = i % 2 === 0 ? 64 : 14;
    const a = (i / (spikes * 2)) * Math.PI * 2;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
