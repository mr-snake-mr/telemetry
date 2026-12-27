// GLSL for the scene. Everything is hand-written; no post-processing pass, no textures.

export const barVert = /* glsl */ `
  varying vec3 vNormalW;
  varying vec2 vUv;
  varying float vDepth;

  void main() {
    vUv = uv;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`

export const barFrag = /* glsl */ `
  precision highp float;

  uniform vec3 uColor;
  uniform float uTime;
  uniform float uDim;
  uniform float uActive;
  uniform float uFail;

  varying vec3 vNormalW;
  varying vec2 vUv;
  varying float vDepth;

  void main() {
    vec3 base = uColor;
    vec3 col;

    if (vNormalW.y > 0.5) {
      col = base * 1.45;
    } else if (vNormalW.y < -0.5) {
      col = base * 0.06;
    } else {
      float grad = smoothstep(0.0, 1.0, vUv.y);
      col = mix(base * 0.14, base * 1.02, grad);

      float edge = min(vUv.x, 1.0 - vUv.x);
      col += base * (1.0 - smoothstep(0.0, 0.055, edge)) * 0.5;

      // faint horizontal engraving, moving very slowly
      col *= 0.955 + 0.045 * sin(vUv.y * 190.0 - uTime * 0.6);
    }

    // failures burn: whatever the lane colour is, a failed event goes red
    float pulse = 0.5 + 0.5 * sin(uTime * 3.4);
    col = mix(col, vec3(1.0, 0.23, 0.0) * (0.72 + 0.45 * pulse), uFail * 0.94);

    // hover / selection lifts the surface
    col += vec3(0.93, 0.95, 1.0) * uActive * 0.32;

    // filtered-out events recede rather than disappear
    col = mix(col, vec3(0.055, 0.055, 0.065), clamp(uDim, 0.0, 0.94));

    float fog = 1.0 - exp(-vDepth * 0.021);
    col = mix(col, vec3(0.031, 0.031, 0.039), clamp(fog, 0.0, 0.86));

    gl_FragColor = vec4(col, 1.0);
  }
`

export const floorVert = /* glsl */ `
  varying vec3 vWorld;

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

export const floorFrag = /* glsl */ `
  precision highp float;

  varying vec3 vWorld;

  void main() {
    vec2 p = vWorld.xz;

    vec2 g1 = p;
    vec2 d1 = max(fwidth(g1), vec2(0.0001));
    vec2 a1 = abs(fract(g1) - 0.5) / d1;
    float l1 = 1.0 - smoothstep(0.0, 1.3, min(a1.x, a1.y));

    vec2 g5 = p / 5.0;
    vec2 d5 = max(fwidth(g5), vec2(0.0001));
    vec2 a5 = abs(fract(g5) - 0.5) / d5;
    float l5 = 1.0 - smoothstep(0.0, 1.7, min(a5.x, a5.y));

    float dist = length(p);
    float fade = 1.0 - smoothstep(10.0, 36.0, dist);

    vec3 col = vec3(0.031, 0.031, 0.039);
    col += vec3(0.30, 0.32, 0.36) * l1 * 0.26 * fade;
    col += vec3(0.55, 0.57, 0.64) * l5 * 0.30 * fade;

    // the axis the days run along
    float axis = 1.0 - smoothstep(0.0, 0.045, abs(p.y));
    col += vec3(0.9, 0.9, 0.92) * axis * 0.16 * fade;

    gl_FragColor = vec4(col, 1.0);
  }
`

export const scanVert = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const scanFrag = /* glsl */ `
  precision highp float;

  uniform float uTime;
  varying vec2 vUv;

  void main() {
    float band = smoothstep(0.5, 0.0, abs(vUv.x - 0.5));
    band = pow(band, 3.2);
    float vfade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.7, vUv.y);
    float flicker = 0.85 + 0.15 * sin(uTime * 1.7);
    gl_FragColor = vec4(1.0, 0.23, 0.0, band * vfade * 0.46 * flicker);
  }
`
