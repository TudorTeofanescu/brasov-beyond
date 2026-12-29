// Mirrors that show the real room: each one samples a small cube picture taken
// from the middle of its room, corrected for the room's box so the reflection
// lines up. Two pictures are kept, day and evening, and blended.
import * as THREE from 'three';

export function mirrorMaterial(spot) {
  const m = new THREE.ShaderMaterial({
    uniforms: {
      uDay: { value: null }, uEveMap: { value: null }, uEve: { value: 0 }, uReady: { value: 0 },
      uSpot: { value: new THREE.Vector3(...spot.eye) },
      uMin: { value: new THREE.Vector3(...spot.min) },
      uMax: { value: new THREE.Vector3(...spot.max) },
    },
    vertexShader: /* glsl */`
      varying vec3 vPos; varying vec3 vNor; varying vec3 vEye;
      void main() {
        vPos = position; vNor = normal;
        vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vPos; varying vec3 vNor; varying vec3 vEye;
      uniform samplerCube uDay; uniform samplerCube uEveMap;
      uniform float uEve; uniform float uReady; uniform vec3 uSpot; uniform vec3 uMin; uniform vec3 uMax;
      void main() {
        vec3 r = reflect(normalize(vPos - vEye), normalize(vNor));
        vec3 a = (uMax - vPos) / r, b = (uMin - vPos) / r;
        vec3 f = max(a, b);
        float t = max(0.0, min(min(f.x, f.y), f.z));
        vec3 d = vPos + r * t - uSpot;
        vec3 col = mix(textureCube(uDay, d).rgb, textureCube(uEveMap, d).rgb, uEve);
        col = mix(mix(vec3(0.42, 0.43, 0.42), vec3(0.12, 0.09, 0.06), uEve), col, uReady) * 0.92;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  m.userData.spot = spot;
  return m;
}

/** Takes the pictures. `state(v)` sets the lighting, `v` is the current value. */
export function captureMirrors({ scene, renderer, root, materials, state, value, size }) {
  const targets = [];
  const mode = renderer.toneMapping;
  renderer.toneMapping = THREE.NoToneMapping;
  const hidden = [];
  // Neither the mirrors nor the light pools behind them belong in the picture.
  root.traverse((o) => { if (materials.includes(o.material) || o.material?.name === 'lightPool') { hidden.push(o); o.visible = false; } });
  for (const [v, slot] of [[0, 'uDay'], [1, 'uEveMap']]) {
    state(v);
    for (const m of materials) {
      const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
      const cam = new THREE.CubeCamera(0.05, 400, rt);
      cam.position.copy(m.uniforms.uSpot.value).applyMatrix4(root.matrixWorld);
      cam.update(renderer, scene);
      m.uniforms[slot].value = rt.texture;
      targets.push(rt);
    }
  }
  for (const m of materials) m.uniforms.uReady.value = 1;
  hidden.forEach((o) => { o.visible = true; });
  renderer.toneMapping = mode;
  state(value);
  return () => {
    for (const m of materials) { m.uniforms.uReady.value = 0; m.uniforms.uDay.value = null; m.uniforms.uEveMap.value = null; }
    targets.forEach((t) => t.dispose());
  };
}
