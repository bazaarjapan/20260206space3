import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// Setup Scene
const scene = new THREE.Scene();

// Camera
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 4000);
camera.position.set(0, 100, 240);

// Renderer
const canvas = document.querySelector('#bg');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  logarithmicDepthBuffer: true // Helps with z-fighting at large distances
});
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

// Post Processing (Bloom)
const renderScene = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.5, 0.4, 0.85);
bloomPass.threshold = 0.1; // Lower threshold to make more things glow
bloomPass.strength = 1.2;
bloomPass.radius = 0.5;

const composer = new EffectComposer(renderer);
composer.addPass(renderScene);
composer.addPass(bloomPass);

// Controls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minDistance = 20;
controls.maxDistance = 1000;

// Lighting -- UPDATED for visibility
const ambientLight = new THREE.AmbientLight(0x555555); // Brighter ambient
scene.add(ambientLight);

// Hemisphere light for better 3D definition (Sky color, Ground color, Intensity)
const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.6);
scene.add(hemiLight);

const pointLight = new THREE.PointLight(0xffffff, 3.0, 2000); // Brighter Sun
scene.add(pointLight);

// --- Content ---

// Stars
function addStar() {
  const geometry = new THREE.SphereGeometry(0.25, 24, 24);
  const material = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const star = new THREE.Mesh(geometry, material);

  const [x, y, z] = Array(3).fill().map(() => THREE.MathUtils.randFloatSpread(1000));

  star.position.set(x, y, z);
  scene.add(star);
}
Array(2000).fill().forEach(addStar);

// Sun (The glowing center)
const sunGeometry = new THREE.SphereGeometry(15, 64, 64);
const sunMaterial = new THREE.MeshBasicMaterial({
  color: 0xffaa00,
});
const sun = new THREE.Mesh(sunGeometry, sunMaterial);
scene.add(sun);


// Planet Configuration
// Updated colors and materials for better visibility
const planets = [];
const planetData = [
  { name: 'Mercury', color: 0x989898, size: 2, distance: 30, speed: 0.04 },
  { name: 'Venus', color: 0xE39C23, size: 3, distance: 45, speed: 0.015 },
  { name: 'Earth', color: 0x2255FF, size: 3.2, distance: 60, speed: 0.01 },
  { name: 'Mars', color: 0xFF2200, size: 2.5, distance: 75, speed: 0.008 },
  { name: 'Jupiter', color: 0xDDAA88, size: 8, distance: 110, speed: 0.002 },
  { name: 'Saturn', color: 0xDBC67A, size: 7, distance: 150, speed: 0.0018, rings: { inner: 9, outer: 14, color: 0xCDA570 } },
  { name: 'Uranus', color: 0x44FFFF, size: 5, distance: 190, speed: 0.001 },
  { name: 'Neptune', color: 0x3355FF, size: 5, distance: 220, speed: 0.0009 },
];

planetData.forEach((data) => {
  const planetGroup = new THREE.Group();

  // Create Mesh with Standard Material but added Emissive for visibility in dark
  const geometry = new THREE.SphereGeometry(data.size, 32, 32);
  const material = new THREE.MeshStandardMaterial({
    color: data.color,
    roughness: 0.5,
    metalness: 0.1,
    emissive: data.color,
    emissiveIntensity: 0.15 // Small glow so they aren't black
  });
  const planet = new THREE.Mesh(geometry, material);
  planet.castShadow = true;
  planet.receiveShadow = true;

  planetGroup.add(planet);

  // Rings
  if (data.rings) {
    const ringGeo = new THREE.RingGeometry(data.rings.inner, data.rings.outer, 64);
    const ringMat = new THREE.MeshStandardMaterial({
      color: data.rings.color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8,
      emissive: data.rings.color,
      emissiveIntensity: 0.1
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    planetGroup.add(ring);
  }

  // Create Orbit Path Visual - Brighter
  const orbitCurve = new THREE.EllipseCurve(
    0, 0,
    data.distance, data.distance,
    0, 2 * Math.PI,
    false,
    0
  );

  const points = orbitCurve.getPoints(100);
  const orbitGeometry = new THREE.BufferGeometry().setFromPoints(points);
  const orbitMaterial = new THREE.LineBasicMaterial({ color: 0x888888, transparent: true, opacity: 0.4 });
  const orbitLine = new THREE.Line(orbitGeometry, orbitMaterial);
  orbitLine.rotation.x = Math.PI / 2;
  scene.add(orbitLine);

  planets.push({
    mesh: planetGroup,
    distance: data.distance,
    speed: data.speed,
    angle: Math.random() * Math.PI * 2 // Random start pos
  });

  scene.add(planetGroup);
});

// Animation Loop
function animate() {
  requestAnimationFrame(animate);

  // Rotate Sun
  sun.rotation.y += 0.002;

  // Move Planets
  planets.forEach(p => {
    p.angle += p.speed;
    p.mesh.position.x = Math.cos(p.angle) * p.distance;
    p.mesh.position.z = Math.sin(p.angle) * p.distance;

    // Rotate planet itself
    p.mesh.rotation.y += 0.01;
  });

  controls.update();
  composer.render();
}

// Handle Resize
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

animate();
