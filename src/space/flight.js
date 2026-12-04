import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import shipUrl from '../models/space_ship.glb';
import { destinations } from './destinations';
import { disposeScene, glowTexture, makePlanet, seededRandom } from './spaceArt';

const arrowKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
const speed = 355;
const shipDepth = 110;
const inputDeadZone = 0.08;
const acceleration = 3.6;
const driftDrag = 3.1;

function steerAngle(axis, target, dt) {
  if (target === null) {
    axis.spin *= Math.exp(-dt * 5.1);
    if (Math.abs(axis.spin) < 0.012) axis.spin = 0;
  } else {
    const difference = target - axis.angle;
    const turn = Math.atan2(Math.sin(difference), Math.cos(difference));
    axis.spin += (turn * 48 - axis.spin * 13) * dt;
  }
  axis.angle += axis.spin * dt;
}

export function launchFlight({ host, input, onFailure }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  } catch {
    onFailure();
    return undefined;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 1200);
  const light = new THREE.DirectionalLight('#e1f4ff', 3.1);
  light.position.set(-3, 4, 8);
  scene.add(light, new THREE.HemisphereLight('#eeeeff', '#6885ab', 2.4));

  const planets = destinations.map((destination, index) => ({
    ...makePlanet(destination),
    radius: destination.radius,
    slot: document.querySelector('[data-space-planet="' + index + '"]'),
  }));
  scene.add(...planets.map(({ group }) => group));

  const ship = new THREE.Group();
  const attitude = new THREE.Group();
  attitude.rotation.x = 0.22;
  attitude.rotation.y = -0.12;
  const hull = new THREE.Mesh(new THREE.ConeGeometry(10, 27, 4), new THREE.MeshStandardMaterial({
    color: '#b7eaff', emissive: '#2470a0', emissiveIntensity: 0.45, metalness: 0.25,
  }));
  hull.rotation.y = Math.PI / 4;
  attitude.add(hull);
  ship.add(attitude);
  scene.add(ship);

  let disposed = false;
  new GLTFLoader().load(shipUrl, ({ scene: model }) => {
    if (disposed) {
      disposeScene(model);
      return;
    }
    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    model.position.sub(center);

    const modelRoot = new THREE.Group();
    modelRoot.add(model);
    modelRoot.scale.setScalar(42 / Math.max(size.x, size.y, size.z));
    // The GLB points along +Z. Bring its nose to +Y and its top toward the camera.
    modelRoot.rotation.set(Math.PI / 2, Math.PI, 0, 'XYZ');
    attitude.add(modelRoot);
    hull.visible = false;
  }, undefined, () => {
    // The simple hull remains available when the GLB cannot be loaded.
  });

  const random = seededRandom(2513);
  const glow = glowTexture();
  const particles = Array.from({ length: 56 }, (_, index) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glow, color: index % 3 === 0 ? '#e6adff' : '#6bd9ff',
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    sprite.visible = false;
    scene.add(sprite);
    return { sprite, life: 0, vx: 0, vy: 0 };
  });
  const exhaust = new THREE.Vector3();
  const backward = new THREE.Vector3();
  const orientation = new THREE.Quaternion();
  let particleIndex = 0;
  let emission = 0;

  const keys = new Set();
  const direction = new THREE.Vector2();
  const velocity = new THREE.Vector2();
  const heading = { angle: 0, spin: 0 };
  const roll = { angle: -0.12, spin: 0 };
  const contact = new THREE.Vector2();
  let docked = null;
  let departing = null;
  let released = true;
  let width = 0;
  let height = 0;
  let frame;
  let previousTime;
  let elapsed = 0;

  function resize() {
    const firstResize = width === 0;
    width = Math.max(1, host.clientWidth);
    height = Math.max(1, host.clientHeight);
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    if (firstResize) ship.position.set(width / 2, -window.scrollY - height / 2, shipDepth);
  }

  function keyDown(event) {
    if (!arrowKeys.includes(event.key) || event.altKey || event.metaKey || event.ctrlKey ||
      event.target.closest?.('input, textarea, select, [contenteditable], [role="dialog"], .MuiDrawer-root')) return;
    event.preventDefault();
    keys.add(event.key);
  }

  function keyUp(event) {
    keys.delete(event.key);
  }

  function clearInput() {
    keys.clear();
    input.current.x = 0;
    input.current.y = 0;
  }

  function placePlanets(scroll) {
    planets.forEach((planet) => {
      const rect = planet.slot.getBoundingClientRect();
      const scale = Math.min(rect.width, rect.height) / (2 * planet.extent);
      planet.group.scale.setScalar(scale);
      planet.group.position.set(rect.left + rect.width / 2, -scroll - rect.top - rect.height / 2, 0);
      planet.visibleRadius = planet.radius * scale;
      planet.group.visible = rect.bottom >= 0 && rect.top <= height;
      if (planet.group.visible) planet.animate(elapsed);
    });
  }

  function orientShip(dt, thrust) {
    let targetHeading = null;
    let targetRoll = null;
    let pitch = attitude.rotation.x;
    if (docked) {
      targetHeading = Math.atan2(-contact.x, contact.y);
      targetRoll = 0;
      pitch = 0;
    } else if (thrust > 0) {
      targetHeading = Math.atan2(-direction.x, direction.y);
      // Roll around the nose axis: up shows the belly, down the top, and either side a profile.
      targetRoll = Math.atan2(direction.x, -direction.y);
      pitch = 0.10 + direction.y * 0.15;
    }

    steerAngle(heading, targetHeading, dt);
    steerAngle(roll, targetRoll, dt);
    ship.rotation.z = heading.angle;
    attitude.rotation.y = roll.angle;
    attitude.rotation.x = THREE.MathUtils.lerp(attitude.rotation.x, pitch, 1 - Math.exp(-dt * 5));
  }

  function moveShip(dt, scroll) {
    direction.set(
      Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft')) + input.current.x,
      Number(keys.has('ArrowUp')) - Number(keys.has('ArrowDown')) + input.current.y,
    );
    const magnitude = Math.min(direction.length(), 1);
    const thrust = Math.max(0, (magnitude - inputDeadZone) / (1 - inputDeadZone));
    if (thrust === 0) released = true;

    if (docked && !docked.group.visible) {
      docked = null;
    }
    if (docked) {
      const planetPosition = docked.group.position;
      const radius = docked.visibleRadius + 13;
      ship.position.set(planetPosition.x + contact.x * radius, planetPosition.y + contact.y * radius, shipDepth);
      if (!released || thrust === 0) return 0;

      departing = docked;
      docked = null;
    }

    // Keep the ship in view when the visitor scrolls with the page controls.
    ship.position.x = THREE.MathUtils.clamp(ship.position.x, 22, width - 22);
    ship.position.y = THREE.MathUtils.clamp(ship.position.y, -scroll - height + 22, -scroll - 22);
    if (thrust > 0) direction.normalize();
    if (departing) {
      const location = departing.group.position;
      const dx = ship.position.x - location.x;
      const dy = ship.position.y - location.y;
      const distance = Math.hypot(dx, dy);
      if (distance > departing.visibleRadius + 46 || !departing.group.visible) {
        departing = null;
      } else if (thrust > 0 && direction.x * dx + direction.y * dy < distance * 0.15) {
        direction.set(dx, dy).normalize();
      }
    }

    if (thrust > 0) {
      const blend = 1 - Math.exp(-dt * acceleration);
      velocity.x = THREE.MathUtils.lerp(velocity.x, direction.x * speed * thrust, blend);
      velocity.y = THREE.MathUtils.lerp(velocity.y, direction.y * speed * thrust, blend);
    } else {
      velocity.multiplyScalar(Math.exp(-dt * driftDrag));
      if (velocity.lengthSq() < 1) velocity.set(0, 0);
    }
    if (velocity.lengthSq() === 0) return thrust;

    const nextX = ship.position.x + velocity.x * dt;
    ship.position.x = THREE.MathUtils.clamp(nextX, 22, width - 22);
    if (nextX !== ship.position.x) velocity.x = 0;
    const pageHeight = document.documentElement.scrollHeight;
    const nextY = ship.position.y + velocity.y * dt;
    ship.position.y = THREE.MathUtils.clamp(nextY, -pageHeight + 22, -22);
    if (nextY !== ship.position.y) velocity.y = 0;

    // Following at the viewport edges scrolls the actual portfolio.
    const screenY = -ship.position.y - scroll;
    if (velocity.y < 0 && screenY > height * 0.72) {
      window.scrollTo({ top: -ship.position.y - height * 0.72, behavior: 'instant' });
    } else if (velocity.y > 0 && screenY < height * 0.25) {
      window.scrollTo({ top: -ship.position.y - height * 0.25, behavior: 'instant' });
    }

    for (const planet of planets) {
      if (!planet.group.visible || planet === departing) continue;
      const dx = ship.position.x - planet.group.position.x;
      const dy = ship.position.y - planet.group.position.y;
      if (Math.hypot(dx, dy) > planet.visibleRadius + 20) continue;

      contact.set(dx, dy);
      if (contact.lengthSq() === 0) contact.set(0, 1);
      contact.normalize();
      const radius = planet.visibleRadius + 13;
      ship.position.set(planet.group.position.x + contact.x * radius,
        planet.group.position.y + contact.y * radius, shipDepth);
      velocity.set(0, 0);
      heading.spin = 0;
      roll.spin = 0;
      docked = planet;
      released = false;
      return 0;
    }
    return thrust;
  }

  function drawExhaust(dt, thrust) {
    emission += dt * 62 * thrust;
    if (emission >= 1) {
      attitude.updateWorldMatrix(true, false);
      attitude.getWorldQuaternion(orientation);
      backward.set(0, -1, 0).applyQuaternion(orientation);
    }
    while (emission >= 1) {
      emission -= 1;
      const side = particleIndex % 2 === 0 ? -1 : 1;
      const particle = particles[particleIndex++ % particles.length];
      const spread = (random() - 0.5) * 4;
      exhaust.set(side * (hull.visible ? 1.8 : 6) + spread, hull.visible ? -12 : -18, 0);
      attitude.localToWorld(exhaust);
      particle.sprite.position.copy(exhaust);
      particle.sprite.position.z = Math.min(exhaust.z, shipDepth - 2);
      particle.life = 0.30;
      particle.vx = velocity.x * 0.35 + backward.x * 88 + spread * 4;
      particle.vy = velocity.y * 0.35 + backward.y * 88 + spread * 4;
    }
    particles.forEach((particle) => {
      particle.life = Math.max(0, particle.life - dt);
      const { sprite, life, vx, vy } = particle;
      sprite.visible = life > 0;
      if (!sprite.visible) return;
      sprite.position.x += vx * dt;
      sprite.position.y += vy * dt;
      sprite.scale.setScalar(8 + (0.30 - life) * 29);
      sprite.material.opacity = life * 2.45;
    });
  }

  function tick(time) {
    const dt = Math.min((time - (previousTime ?? time)) / 1000, 0.04);
    previousTime = time;
    elapsed += dt;
    const scroll = window.scrollY;
    placePlanets(scroll);
    const thrust = moveShip(dt, scroll);
    orientShip(dt, thrust);
    drawExhaust(dt, thrust);
    camera.position.set(width / 2, -window.scrollY - height / 2, 800);
    renderer.render(scene, camera);
    frame = requestAnimationFrame(tick);
  }

  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  window.addEventListener('blur', clearInput);
  renderer.domElement.addEventListener('webglcontextlost', onFailure);
  frame = requestAnimationFrame(tick);

  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener('keydown', keyDown);
    window.removeEventListener('keyup', keyUp);
    window.removeEventListener('blur', clearInput);
    renderer.domElement.removeEventListener('webglcontextlost', onFailure);
    disposeScene(scene);
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  };
}
