// A quiet sky for low views and for flight: haze at the horizon in the colour
// of the fog, a glow where the sun stands, a few stars in the evening.

import * as THREE from 'three';

export function buildSky(U) {
  const u = { uEve: U.uEve, uFogC: U.uFogC, uAmount: { value: 0 }, uSun: { value: new THREE.Vector3(0, 0.3, -1) }, uWinter: U.uSnow };
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(70, 32, 24), new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: true,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uEve, uAmount, uWinter; uniform vec3 uFogC, uSun; varying vec3 d;
      float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      void main(){
        vec3 n = normalize(d); float up = max(n.y, 0.);
        vec3 top = mix(mix(vec3(.13,.24,.38), vec3(.24,.33,.43), uWinter * .6), vec3(.010,.018,.040), uEve);
        vec3 band = mix(vec3(.50,.57,.60), vec3(.115,.105,.13), uEve);
        vec3 c = mix(uFogC, band, smoothstep(0., .10, up)); c = mix(c, top, smoothstep(.05, .55, up));
        float s = max(dot(normalize(vec3(n.x, max(n.y, 0.) * 1.6, n.z)), normalize(vec3(uSun.x, .05, uSun.z))), 0.);
        c += mix(vec3(.16,.14,.10), vec3(.52,.21,.06), uEve) * pow(s, mix(18., 7., uEve)) * smoothstep(.42, .0, up) * smoothstep(-.06, .02, n.y);
        vec3 q = floor(n * 190.); float st = step(.9982, h(q)) * smoothstep(.12, .4, up); c += vec3(.55,.58,.65) * st * uEve * h(q + 3.);
        gl_FragColor = vec4(c, uAmount);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = -10; mesh.frustumCulled = false; mesh.visible = false;
  return {
    mesh,
    mood(e, w, sun, target) { u.uSun.value.copy(sun).sub(target).normalize(); },
    set(v, eye) { u.uAmount.value = v; mesh.visible = v > 0.004; mesh.position.set(eye.x, 0, eye.z); },
  };
}
