import * as THREE from 'three';

export function seededRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const sphere = () => new THREE.SphereGeometry(1, 48, 32);

function surface(radius, base, detail, style) {
  const mesh = new THREE.Mesh(sphere(), new THREE.ShaderMaterial({
    uniforms: {
      base: { value: new THREE.Color(base) },
      detail: { value: new THREE.Color(detail) },
      style: { value: style },
    },
    vertexShader: `
      varying vec3 surfacePosition;
      varying vec3 viewNormal;
      void main() {
        surfacePosition = position;
        viewNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 base, detail;
      uniform int style;
      varying vec3 surfacePosition;
      varying vec3 viewNormal;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float noise(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
      }
      float terrain(vec3 p) {
        return noise(p)*0.55 + noise(2.13*p)*0.26 + noise(4.23*p)*0.13 + noise(9.35*p)*0.06;
      }
      float belt(float latitude, float center, float width) {
        return 1.0 - smoothstep(width * 0.5, width, abs(latitude - center));
      }
      float oval(vec3 p, float longitude, float latitude, float width, float height) {
        float lon = atan(p.x, p.z) - longitude;
        lon = atan(sin(lon), cos(lon));
        return length(vec2(lon / width, (p.y - latitude) / height));
      }
      void main() {
        vec3 p = normalize(surfacePosition);
        float land = terrain(p * 4.5);
        vec3 pigment = mix(base, detail, smoothstep(0.22, 0.78, land));
        if (style == 0) {
          float dust = terrain(p * vec3(4.5, 5.2, 4.5) + 12.0);
          pigment = mix(base * 0.64, detail, smoothstep(0.30, 0.71, dust + land * 0.18));
          pigment *= 0.86 + 0.23 * noise(p * 51.0);
          float ice = smoothstep(0.92, 0.985, abs(p.y) + (land - 0.5) * 0.07);
          pigment = mix(pigment, vec3(0.85, 0.80, 0.68), ice * 0.87);
        } else if (style == 1) {
          pigment = mix(base * 0.62, base, smoothstep(0.22, 0.56, land));
          pigment = mix(pigment, detail * (0.67 + land * 0.65), smoothstep(0.48, 0.525, land));
          float cloud = smoothstep(0.50, 0.75, terrain(p * vec3(9, 17, 9) + 23.0));
          pigment = mix(pigment, vec3(0.80, 0.91, 1.0), max(cloud * 0.72, smoothstep(0.86, 0.99, abs(p.y))));
        } else if (style == 2) {
          float flow = terrain(p * vec3(9, 32, 9));
          float latitude = p.y + (flow - 0.5) * 0.095;
          float dark = max(belt(latitude, 0.29, 0.20), belt(latitude, -0.22, 0.13));
          dark += 0.43 * belt(latitude, 0.67, 0.14) + 0.46 * belt(latitude, -0.61, 0.22);
          float streaks = sin(latitude * 116.0 + flow * 7.0) * 0.045 + (flow - 0.5) * 0.34;
          pigment = mix(detail, base, clamp(0.19 + dark * 0.73 + streaks, 0.0, 1.0));
          float storm = oval(p, -0.37, -0.39, 0.28, 0.12);
          float swirls = 0.5 + 0.5 * sin(storm * 14.0 + flow * 5.0);
          vec3 red = mix(base * vec3(1.18, 0.53, 0.32), base * vec3(1.55, 0.92, 0.57), swirls * 0.7);
          pigment = mix(pigment, red, 1.0 - smoothstep(0.75, 1.10, storm));
        } else if (style == 3) {
          float haze = belt(p.y, 0.03, 0.34);
          float bands = sin(p.y * 37.0 + land * 0.55) * 0.064 + sin(p.y * 78.0) * 0.024;
          pigment = mix(base, detail, 0.49 + haze * 0.29 + bands);
          pigment = mix(pigment, base * vec3(0.86, 0.89, 0.89), smoothstep(0.59, 0.99, abs(p.y)) * 0.44);
        } else if (style == 4) {
          float polarHaze = smoothstep(0.23, 0.94, p.y);
          pigment = mix(base, detail, 0.39 + polarHaze * 0.49 + 0.028 * sin(p.y * 22.0));
        } else if (style == 5) {
          float flow = terrain(p * vec3(8, 30, 8));
          float latitude = p.y + (flow - 0.5) * 0.08;
          float clouds = smoothstep(0.52, 0.74, flow);
          float streaks = belt(latitude, 0.45, 0.11) + belt(latitude, -0.57, 0.16);
          pigment = mix(base, detail, 0.21 + 0.16 * streaks + 0.29 * clouds * streaks);
          float vortex = oval(p, 0.40, -0.23, 0.25, 0.13);
          pigment = mix(pigment, base * vec3(0.54, 0.62, 0.78), 0.82 * (1.0 - smoothstep(0.62, 1.13, vortex)));
          float companion = oval(p, 0.37, -0.39, 0.27, 0.057);
          pigment = mix(pigment, detail, 0.65 * (1.0 - smoothstep(0.4, 1.1, companion)));
        } else {
          pigment *= 0.84 + 0.28 * terrain(p * 39.0);
        }
        vec3 normal = normalize(viewNormal);
        float light = max(dot(normal, normalize(vec3(-0.55, 0.7, 0.60))), 0.0);
        float rim = pow(1.0 - max(normal.z, 0.0), 3.0);
        float atmosphere = style == 0 || style == 6 ? 0.06 : 0.19;
        gl_FragColor = vec4(pigment * (0.21 + light * 0.96) + detail * rim * atmosphere, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.scale.setScalar(radius);
  return mesh;
}

function makeRings(radius, isSaturn) {
  const bands = isSaturn
    ? [
      [1.18, 1.43, '#b29e88', 0.58],
      [1.43, 1.61, '#ddc8a9', 0.90],
      [1.61, 1.88, '#f2dec0', 1],
      [1.96, 2.10, '#bba991', 0.96],
      [2.10, 2.24, '#d5c1a3', 0.96],
    ]
    : [
      [1.47, 1.51, '#839f9f', 0.38],
      [1.55, 1.58, '#abbbba', 0.46],
      [1.64, 1.68, '#a0b8b8', 0.41],
    ];

  const rings = new THREE.Group();
  rings.rotation.x = Math.PI / 2;
  bands.forEach(([inner, outer, color, opacity]) => {
    const material = new THREE.MeshBasicMaterial({
      color, side: THREE.DoubleSide, opacity, transparent: opacity < 1,
      depthTest: true, depthWrite: opacity === 1,
    });
    rings.add(new THREE.Mesh(new THREE.RingGeometry(radius * inner, radius * outer, 100), material));
  });
  return rings;
}

export function makePlanet(destination) {
  const { radius, base, detail, style, rings, moons } = destination;
  const group = new THREE.Group();
  const axis = new THREE.Group();
  const isSaturn = style === 3;
  axis.rotation.set(isSaturn ? 0.48 : style === 4 ? 0.36 : 0.08, 0,
    isSaturn ? -0.26 : style === 4 ? -1.30 : -0.13, 'ZXY');
  const globe = surface(radius, base, detail, style);
  if (isSaturn) globe.scale.y *= 0.91;
  axis.add(globe);
  if (rings) axis.add(makeRings(radius, isSaturn));
  group.add(axis);

  const satellites = moons.map((name, index) => {
    const distance = radius * (isSaturn ? 2.30 : rings ? 1.84 : 1.36) + index * 14;
    const plane = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.86 + index * 0.12, 0.15, 0.36));
    const moon = surface(5 + (moons.length - index) * 1.6, '#777b91',
      ['#d8cbb6', '#c3d8e7', '#b69e89', '#a3aec4'][index], 6);
    moon.name = name;
    group.add(moon);
    return { moon, plane, distance };
  });

  const point = new THREE.Vector3();
  return {
    group,
    extent: satellites[satellites.length - 1].distance + 12,
    animate(time) {
      globe.rotation.y = (time * 0.065) % (Math.PI * 2);
      satellites.forEach(({ moon, plane, distance }, index) => {
        const phase = time * (0.29 - index * 0.037) + index * 2.24 + radius * 0.1;
        moon.position.copy(point.set(Math.cos(phase) * distance, Math.sin(phase) * distance, 0).applyQuaternion(plane));
      });
    },
  };
}

export function glowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'white');
  gradient.addColorStop(0.24, 'rgba(255,255,255,.82)');
  gradient.addColorStop(0.55, 'rgba(255,255,255,.23)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export function disposeScene(root) {
  const resources = new Set();
  const images = new Set();
  root.traverse(({ geometry, material }) => {
    if (geometry) resources.add(geometry);
    if (!material) return;
    (Array.isArray(material) ? material : [material]).forEach((entry) => {
      resources.add(entry);
      Object.values(entry).forEach((value) => {
        if (!value?.isTexture) return;
        resources.add(value);
        if (value.image?.close) images.add(value.image);
      });
    });
  });
  resources.forEach((resource) => resource.dispose());
  images.forEach((bitmap) => bitmap.close());
}
