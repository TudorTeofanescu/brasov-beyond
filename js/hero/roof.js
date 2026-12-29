// The lid: Ceiling_ nodes rise under a skin of snow and thin out, then are
// switched off. They come back, in their own materials, once the camera is
// below them. Also the look of the shell and the panes seen from outside.
import * as THREE from 'three';

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// The delivered ceilings are baked for their undersides, so from above they
// wear this instead.
function snowSkin() {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { uOpacity: { value: 1 }, uEve: { value: 1 } },
    vertexShader: /* glsl */`
      varying vec3 vN; varying vec3 vP;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      uniform float uOpacity, uEve; varying vec3 vN; varying vec3 vP;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        float up = smoothstep(0.2, 0.8, vN.y), down = smoothstep(0.2, 0.8, -vN.y);
        float drift = vn(vP.xz * 0.55) * 0.65 + vn(vP.xz * 1.7 + 5.0) * 0.35;
        vec3 night = mix(vec3(0.085, 0.105, 0.110), vec3(0.150, 0.185, 0.190) + 0.075 * drift, up);
        vec3 day = mix(vec3(0.62, 0.64, 0.63), vec3(0.80, 0.84, 0.85) + 0.10 * drift, up);
        night = mix(night, vec3(0.62, 0.45, 0.27), down);
        day = mix(day, vec3(0.60, 0.57, 0.52), down);
        gl_FragColor = vec4(mix(day, night, uEve), uOpacity);
      }`,
  });
}

export function createRoof(model) {
  const skin = snowSkin();
  const parts = [];
  const shell = new Map(); // material -> its own colour
  const glass = [];
  const isLid = (o) => o.name.startsWith('Ceiling_');
  model.root.traverse((o) => {
    if (isLid(o) && !(o.parent && isLid(o.parent))) {
      const meshes = [];
      o.traverse((c) => { if (c.isMesh) meshes.push({ mesh: c, own: c.material }); });
      parts.push({ node: o, y: o.position.y, scale: o.parent.getWorldScale(new THREE.Vector3()).y || 1, meshes });
    }
    if (!o.isMesh) return;
    if (o.name.startsWith('Glass_')) glass.push(o);
    if (/^Shell_(shell|balcony)/.test(o.name)) {
      for (const m of [].concat(o.material)) if (m.color && !shell.has(m)) shell.set(m, m.color.clone());
    }
  });

  // A warm bloom on the panes, seen from outside in the evening.
  const warm = new THREE.MeshBasicMaterial({ color: 0xffa94a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const panes = glass.map((o) => {
    const m = new THREE.Mesh(o.geometry, warm);
    m.name = 'Hero_pane';
    m.raycast = () => {};
    o.add(m);
    return m;
  });

  // At night the shell is dark at first, so that the windows carry the
  // picture; it takes on its own colours as the lid comes off.
  const tint = new THREE.Color(1, 1, 1);
  const dusk = new THREE.Color(1, 0.88, 0.72);
  const next = new THREE.Color();
  const paint = (c) => {
    if (c.equals(tint)) return;
    tint.copy(c);
    shell.forEach((own, m) => m.color.copy(own).multiply(c));
  };

  let visible = null, skinned = false;
  const show = (v) => { if (v !== visible) { visible = v; model.setCeilingVisible(v); } };
  const wear = (v) => {
    if (v === skinned) return;
    skinned = v;
    for (const p of parts) for (const m of p.meshes) m.mesh.material = v ? skin : m.own;
  };
  const raise = (h) => { for (const p of parts) p.node.position.y = p.y + h / p.scale; };

  return {
    /** p: flight progress; below: the camera is under the ceiling. */
    set(p, below, evening) {
      const alpha = 1 - smooth(0.26, 0.44, p);
      const dark = evening * (1 - smooth(0.2, 0.44, p));
      const out = evening * (1 - smooth(0.6, 0.82, p));
      raise(below ? 0 : smooth(0.2, 0.46, p) * 5);
      wear(!below && p < 0.5);
      skin.uniforms.uOpacity.value = alpha;
      skin.uniforms.uEve.value = evening;
      paint(next.setRGB(1, 1, 1).lerp(dusk, out).multiplyScalar(1 - 0.72 * dark));
      warm.opacity = 0.26 * dark;
      for (const m of panes) m.visible = dark > 0.004;
      show(below || alpha > 0.004);
    },
    /** Wear the snow (or not) with the lid on, to compile ahead of time. */
    rehearse(v) { show(true); wear(v); },
    dispose() {
      raise(0); wear(false); paint(next.setRGB(1, 1, 1));
      panes.forEach((m) => m.removeFromParent());
      warm.dispose(); skin.dispose();
    },
  };
}
