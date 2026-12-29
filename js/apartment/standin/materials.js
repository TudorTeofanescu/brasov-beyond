// The stand-in's material palette: warm oak, wool, linen, dark stone, brass.
import * as THREE from 'three';
import * as T from './textures.js';
import { mirrorMaterial } from './mirrors.js';

/**
 * Adds the "room focus" dimmer to a material. All materials share the same
 * uniform objects, so focusing a room is a uniform write, not a scene walk.
 */
export function addFocus(material, focus) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uFocusBox = focus.box;
    shader.uniforms.uFocusAmount = focus.amount;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFocusXZ;')
      .replace('#include <project_vertex>',
        '#include <project_vertex>\nvFocusXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>',
        '#include <common>\nvarying vec2 vFocusXZ;\nuniform vec4 uFocusBox;\nuniform float uFocusAmount;')
      .replace('#include <opaque_fragment>', `
        {
          vec2 d2 = max(uFocusBox.xy - vFocusXZ, vFocusXZ - uFocusBox.zw);
          float outside = smoothstep(0.0, 0.12, max(d2.x, d2.y));
          outgoingLight *= 1.0 - 0.72 * outside * uFocusAmount;
        }
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => 'c11-focus';
  return material;
}

export function createFocus() {
  return { box: { value: new THREE.Vector4(-99, -99, 99, 99) }, amount: { value: 0 }, target: 0 };
}

export function createMaterials(quality, focus) {
  const big = quality === 'low' ? 512 : 1024;
  const small = quality === 'low' ? 256 : 512;
  const tex = {
    herringbone: T.herringbone(big),
    veneer: T.veneer(small),
    limestone: T.limestone(big),
    wallTile: T.limestone(big, { base: [34, 10, 74], grout: '#9b9285', tile: 0.8, seed: 9 }),
    stone: T.darkStone(small),
    weave: T.weave(256),
    wool: T.wool(256),
    plaster: T.plaster(small),
    rug: T.rug(),
    disc: T.softDisc(),
    printA: T.ridgePrint(3, ['#e9e0cf', '#c98f4b', '#b9b7a4', '#8c9a8d', '#566b62', '#2c3d38']),
    printB: T.ridgePrint(8, ['#dfd8ca', '#b5553a', '#c6b79d', '#a08b6d', '#6d5a46', '#3a322b']),
  };
  tex.herringbone.rotation = Math.PI / 4;

  const std = (o) => addFocus(new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...o }), focus);
  const bump = (map, scale) => (quality === 'low' ? {} : { bumpMap: map, bumpScale: scale });

  const mats = {
    // shell
    plaster: std({ color: 0xe6dac6, map: tex.plaster, roughness: 0.94 }),
    ceiling: std({ color: 0xeee6d8, roughness: 0.96 }),
    cap: std({ color: 0x1b2724, roughness: 0.9 }),
    floorWood: std({ color: 0xffffff, map: tex.herringbone, roughness: 0.52, ...bump(tex.herringbone, 0.6) }),
    floorTile: std({ color: 0xf4efe6, map: tex.limestone, roughness: 0.42 }),
    wallTile: std({ color: 0xf2ece2, map: tex.wallTile, roughness: 0.36 }),
    trim: std({ color: 0xe6dfd1, roughness: 0.62 }),
    slab: std({ color: 0x232f2b, roughness: 0.9 }),
    decking: std({ color: 0x9c7f60, map: tex.veneer, roughness: 0.75 }),
    // timber, stone, metal
    oak: std({ color: 0xc79a69, map: tex.veneer, roughness: 0.55 }),
    smoked: std({ color: 0x6a4b35, map: tex.veneer, roughness: 0.55 }),
    lacquer: std({ color: 0x46534b, roughness: 0.5 }),
    pale: std({ color: 0xe2dacb, roughness: 0.55 }),
    stone: std({ color: 0xffffff, map: tex.stone, roughness: 0.34 }),
    brass: std({ color: 0xc59a52, metalness: 0.92, roughness: 0.3 }),
    black: std({ color: 0x1c1e1e, metalness: 0.35, roughness: 0.42 }),
    screen: std({ color: 0x0b0d0f, metalness: 0.2, roughness: 0.12 }),
    steel: std({ color: 0xc2c5c4, metalness: 0.95, roughness: 0.26 }),
    ceramic: std({ color: 0xf6f4ef, roughness: 0.16 }),
    clay: std({ color: 0xa8674a, roughness: 0.8 }),
    // textiles
    linen: std({ color: 0xe3d8c5, map: tex.weave, roughness: 0.96, ...bump(tex.weave, 0.5) }),
    sheet: std({ color: 0xf5f1ea, map: tex.weave, roughness: 0.95 }),
    boucle: std({ color: 0xeee6d8, map: tex.wool, roughness: 1, ...bump(tex.wool, 1.6) }),
    moss: std({ color: 0x5f6d5c, map: tex.weave, roughness: 0.96, ...bump(tex.weave, 0.5) }),
    rust: std({ color: 0xa45a40, map: tex.weave, roughness: 0.96, ...bump(tex.weave, 0.5) }),
    taupe: std({ color: 0x9a8a76, map: tex.weave, roughness: 0.96, ...bump(tex.weave, 0.5) }),
    leather: std({ color: 0x8a5a38, roughness: 0.5 }),
    curtain: std({ color: 0xe8dfcf, map: tex.weave, roughness: 0.97, side: THREE.DoubleSide }),
    towel: std({ color: 0xf0eadf, map: tex.wool, roughness: 1 }),
    rug: std({ map: tex.rug, roughness: 1 }),
    // small things
    leaf: std({ color: 0x55694a, roughness: 0.65, side: THREE.DoubleSide }),
    soil: std({ color: 0x33281f, roughness: 1 }),
    printA: std({ map: tex.printA, roughness: 0.7 }),
    printB: std({ map: tex.printB, roughness: 0.7 }),
    // light sources: emissiveIntensity is driven by the time of day
    shade: std({ color: 0xf0e2c8, roughness: 0.9, emissive: 0xffb866, emissiveIntensity: 0 }),
    bulb: std({ color: 0xfff4e0, roughness: 0.6, emissive: 0xffc27a, emissiveIntensity: 0 }),
    // glass
    glass: std({ color: 0xdfeaec, transparent: true, opacity: 0.1, roughness: 0.04, metalness: 0.1, depthWrite: false }),
    showerGlass: std({ color: 0xcfe0de, transparent: true, opacity: 0.17, roughness: 0.05, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide }),
  };
  for (const [name, m] of Object.entries(mats)) m.name = name;

  // Materials that differ only in colour are drawn as one, with the colour in
  // the vertices. This roughly halves the draw calls.
  const families = {
    paint: ['trim', 'slab', 'cap', 'lacquer', 'pale', 'clay', 'soil', 'leather'],
    cloth: ['linen', 'sheet', 'moss', 'rust', 'taupe'],
    timber: ['oak', 'smoked', 'decking'],
  };
  const family = {};
  for (const [name, members] of Object.entries(families)) {
    const lead = mats[members[1]];
    const m = std({
      color: 0xffffff, vertexColors: true, map: lead.map, roughness: name === 'paint' ? 0.62 : lead.roughness,
      ...(name === 'cloth' ? bump(tex.weave, 0.5) : {}),
    });
    m.name = name;
    for (const k of members) family[k] = { name, color: mats[k].color };
    mats[name] = m;
  }

  // One mirror material per mirrored room (see mirrors.js).
  mats.mirrorBath = mirrorMaterial({ eye: [4.6, 1.5, 1.6], min: [3.4, 0, 0.25], max: [5.85, 2.5, 2.51] });
  mats.mirrorHall = mirrorMaterial({ eye: [4.9, 1.5, 3.2], min: [4.18, 0, 2.61], max: [5.85, 2.5, 3.9] });
  mats.mirrorEntry = mirrorMaterial({ eye: [4.9, 1.4, 7.9], min: [4.18, 0, 6.51], max: [5.85, 2.5, 9.75] });
  mats.mirrorWc = mirrorMaterial({ eye: [3.1, 1.5, 7.2], min: [1.98, 0, 6.74], max: [4.08, 2.5, 7.57] });
  const mirrors = [mats.mirrorBath, mats.mirrorHall, mats.mirrorEntry, mats.mirrorWc];
  mirrors.forEach((m, i) => { m.name = `mirror${i}`; });

  // Soft contact shadows and corner darkening (vertex alpha), and warm light
  // pools on walls (additive). They stand in for baked light.
  const shadow = new THREE.MeshBasicMaterial({
    color: 0x120c06, vertexColors: true, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide,
  });
  const glow = new THREE.MeshBasicMaterial({
    color: 0xffa850, map: tex.disc, transparent: true, depthWrite: false, opacity: 0,
    blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  });
  shadow.name = 'softShadow';
  glow.name = 'lightPool';
  mats.shadow = shadow;
  mats.glow = glow;

  return {
    mats,
    family,
    mirrors,
    dispose() {
      for (const m of Object.values(mats)) m.dispose();
      for (const t of Object.values(tex)) t.dispose();
    },
  };
}
