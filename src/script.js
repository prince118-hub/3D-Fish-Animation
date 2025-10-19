import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as dat from "lil-gui";

// === Debug GUI ===
const gui = new dat.GUI();

// === Canvas & Scene ===
const canvas = document.querySelector("canvas.webgl");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
scene.fog = new THREE.Fog(0x000000, 5, 20); // subtle depth fade

// === Clock & Variables ===
const clock = new THREE.Clock();
const mixers = [];
let fishRoot = null;

// === Load 3D Model ===
const loader = new GLTFLoader();
const isElectron = window.location.protocol === 'file:' || window.navigator.userAgent.includes('Electron');
const modelPath = isElectron ? './models/koi_fish.glb' : '/models/koi_fish.glb';

console.log('Loading model from:', modelPath);
console.log('Is Electron:', isElectron);

loader.load(modelPath, (gltf) => {
  const fish = gltf.scene;
  fish.scale.set(0.5, 0.5, 0.5);

  fish.traverse((child) => {
    if (child.isMesh) child.frustumCulled = false;
  });

  fishRoot = new THREE.Group();
  fishRoot.add(fish);
  scene.add(fishRoot);

  // Play animation if available
  if (gltf.animations.length > 0) {
    const mixer = new THREE.AnimationMixer(fish);
    gltf.animations.forEach((clip) => mixer.clipAction(clip).play());
    mixers.push(mixer);
  }
}, (progress) => {
  console.log('Loading progress:', (progress.loaded / progress.total * 100) + '%');
}, (error) => {
  console.error('Error loading model:', error);
});

// === Lighting (Warm Deep Orange) ===
const ambientLight = new THREE.AmbientLight(0x8b4000, 0.4);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xcc5500, 0.9);
dirLight.position.set(5, 8, 4);
scene.add(dirLight);

const pointLight = new THREE.PointLight(0x663300, 1.5, 30);
pointLight.position.set(0, 3, 5);
scene.add(pointLight);

const backLight = new THREE.PointLight(0x8b4000, 0.5, 20);
backLight.position.set(-4, 2, -5);
scene.add(backLight);

// === Seaweed (spread across the entire scene) ===
const seaweedGeometry = new THREE.CylinderGeometry(0.05, 0.1, 1.5, 8);
const seaweedMaterial = new THREE.MeshStandardMaterial({
  color: 0x1a3a2a,
  roughness: 1,
  metalness: 0,
});

const seaweeds = [];
for (let i = 0; i < 1500; i++) {
  const seaweed = new THREE.Mesh(seaweedGeometry, seaweedMaterial);
  seaweed.position.x = (Math.random() - 0.5) * 40;
  seaweed.position.y = -1.5 + Math.random() * 0.3;
  seaweed.position.z = (Math.random() - 0.5) * 40;

  const heightScale = 0.5 + Math.random() * 1.5;
  seaweed.scale.set(1, heightScale, 1);

  seaweed.rotation.x = (Math.random() - 0.5) * 0.2;
  seaweed.rotation.z = (Math.random() - 0.5) * 0.2;
  seaweed.rotation.y = Math.random() * Math.PI * 2;

  scene.add(seaweed);
  seaweeds.push(seaweed);
}

// === Ground Plane (dark sand) ===
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(20, 64),
  new THREE.MeshStandardMaterial({ color: 0x3a1f0f, roughness: 1 })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -1.5;
scene.add(floor);

// === Floating Bubbles ===
const bubbleGeometry = new THREE.SphereGeometry(0.05, 8, 8);
const bubbleMaterial = new THREE.MeshStandardMaterial({
  color: 0x88ccff,
  transparent: true,
  opacity: 0.3,
  emissive: 0x113344,
});
const bubbles = [];

for (let i = 0; i < 1000; i++) {
  const bubble = new THREE.Mesh(bubbleGeometry, bubbleMaterial);
  bubble.position.set((Math.random() - 0.5) * 40, Math.random() * 4, (Math.random() - 0.5) * 40);
  bubbles.push(bubble);
  scene.add(bubble);
}

// === Camera ===
const sizes = { width: window.innerWidth, height: window.innerHeight };
const camera = new THREE.PerspectiveCamera(70, sizes.width / sizes.height, 0.1, 100);
camera.position.set(0, 1.2, 6);
scene.add(camera);

// === Renderer ===
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

// === Controls ===
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.target.set(0, 0.5, 0);
controls.update();

// === Handle Resize ===
window.addEventListener("resize", () => {
  sizes.width = window.innerWidth;
  sizes.height = window.innerHeight;
  camera.aspect = sizes.width / sizes.height;
  camera.updateProjectionMatrix();
  renderer.setSize(sizes.width, sizes.height);
});

// === Fullscreen on Double Click ===
window.addEventListener("dblclick", () => {
  const fullscreenElement =
    document.fullscreenElement || document.webkitFullscreenElement;

  if (!fullscreenElement) {
    if (canvas.requestFullscreen) {
      canvas.requestFullscreen();
    } else if (canvas.webkitRequestFullscreen) {
      canvas.webkitRequestFullscreen();
    }
  } else {
    if (document.exitFullscreen) {
      document.exitFullscreen();
    } else if (document.webkitExitFullscreen) {
      document.webkitExitFullscreen();
    }
  }
});

// === Motion Parameters ===
const orbit = {
  radius: 3,
  speed: 0.4,
  height: 0.5,
  bob: 0.15,
  tilt: 0.07,
  bobSpeed: 1.0,
};

// === GUI Controls ===
gui.add(orbit, "radius", 1, 6, 0.1).name("Orbit Radius");
gui.add(orbit, "speed", 0.1, 1.0, 0.05).name("Swim Speed");
gui.add(orbit, "height", 0, 2, 0.1).name("Swim Height");
gui.add(orbit, "bob", 0, 0.5, 0.05).name("Bob Intensity");
gui.add(orbit, "tilt", 0, 0.3, 0.02).name("Tilt Angle");
gui.add(orbit, "bobSpeed", 0.5, 3, 0.1).name("Bob Speed");

const parameters = { wireframe: false };
gui
  .add(parameters, "wireframe")
  .name("Wireframe Mode")
  .onChange((value) => {
    scene.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        if (Array.isArray(obj.material))
          obj.material.forEach((m) => (m.wireframe = value));
        else obj.material.wireframe = value;
      }
    });
  });

// === Animation Loop ===
function animate() {
  const delta = clock.getDelta();
  const elapsed = clock.getElapsedTime();

  mixers.forEach((m) => m.update(delta));

  // Fish movement
  if (fishRoot) {
    const angle = elapsed * orbit.speed;
    const x = Math.cos(angle) * orbit.radius;
    const z = Math.sin(angle) * orbit.radius;
    const y = orbit.height + Math.sin(elapsed * orbit.bobSpeed) * orbit.bob;

    fishRoot.position.set(x, y, z);
    fishRoot.rotation.y = -angle - Math.PI / 2;
    fishRoot.rotation.z = Math.sin(angle * 2) * orbit.tilt;
  }

  // Animate bubbles rising
  bubbles.forEach((b) => {
    b.position.y += 0.01;
    if (b.position.y > 3) b.position.y = -1.5;
  });

  // Animate seaweed sway
  seaweeds.forEach((s, i) => {
    s.rotation.z = Math.sin(elapsed * 1.5 + i * 0.2) * 0.15;
  });

  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

animate();
