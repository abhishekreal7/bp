import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const segments = 160;
const angleAt = (index: number) => (index * Math.PI * 2) / segments;
const tip = (angle: number) => ((1 + Math.cos(angle * 5)) / 2) ** 2;
const topRadius = (angle: number) => 0.93 + tip(angle) * 0.12;
const topHeight = (angle: number) => 0.02 + tip(angle) * 0.67;

function crownBody() {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let index = 0; index < segments; index++) {
    const angle = angleAt(index);
    for (const [radius, height] of [
      [0.76, -0.51],
      [topRadius(angle), topHeight(angle)],
      [topRadius(angle) - 0.065, topHeight(angle) - 0.025],
      [0.685, -0.51],
    ]) {
      positions.push(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
    }
    const first = index * 4;
    const next = ((index + 1) % segments) * 4;
    for (let edge = 0; edge < 4; edge++) {
      const upper = (edge + 1) % 4;
      indices.push(first + edge, first + upper, next + edge);
      indices.push(next + edge, first + upper, next + upper);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function mountClaimCrown(canvas: HTMLCanvasElement, motion: MediaQueryList) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const scene = new THREE.Scene();
  const environment = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const reflection = pmrem.fromScene(environment, 0.04);
  scene.environment = reflection.texture;
  environment.dispose();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(29, 1, 0.1, 30);
  camera.position.set(0, 1.55, 5.15);
  camera.lookAt(0, 0.03, 0);

  const crown = new THREE.Group();
  crown.rotation.set(-0.08, -0.42, -0.13);
  scene.add(crown);
  const gold = new THREE.MeshStandardMaterial({
    color: "#e4ad3d", metalness: 0.9, roughness: 0.23,
  });
  const rim = new THREE.MeshStandardMaterial({
    color: "#ffd277", metalness: 0.86, roughness: 0.19,
  });
  const sapphire = new THREE.MeshPhysicalMaterial({
    color: "#1949ac", metalness: 0.5, roughness: 0.17, clearcoat: 1,
  });
  const edge = new THREE.CatmullRomCurve3(
    Array.from({ length: segments }, (_, index) => {
      const angle = angleAt(index);
      return new THREE.Vector3(
        Math.cos(angle) * topRadius(angle),
        topHeight(angle),
        Math.sin(angle) * topRadius(angle),
      );
    }),
    true,
  );
  const body = new THREE.Mesh(crownBody(), gold);
  crown.add(body, new THREE.Mesh(new THREE.TubeGeometry(edge, segments * 2, 0.033, 8, true), rim));
  for (const [height, radius, thickness] of [
    [-0.5, 0.755, 0.043],
    [-0.39, 0.79, 0.023],
  ]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(radius, thickness, 12, 96), rim);
    band.position.y = height;
    band.rotation.x = Math.PI / 2;
    crown.add(band);
  }
  const gemShape = new THREE.OctahedronGeometry(1);
  const finialShape = new THREE.SphereGeometry(0.067, 16, 10);
  for (let index = 0; index < 5; index++) {
    const angle = (index * 2 * Math.PI) / 5;
    const finial = new THREE.Mesh(finialShape, rim);
    finial.position.set(Math.cos(angle) * 1.05, 0.69, Math.sin(angle) * 1.05);
    const jewel = new THREE.Mesh(gemShape, sapphire);
    jewel.position.set(Math.cos(angle) * 0.86, -0.18, Math.sin(angle) * 0.86);
    jewel.rotation.y = Math.PI / 2 - angle;
    jewel.scale.set(0.105, 0.15, 0.055);
    crown.add(finial, jewel);
  }

  const key = new THREE.DirectionalLight("#fff2d6", 2.4);
  key.position.set(-3, 4, 5);
  const fill = new THREE.DirectionalLight("#88baff", 2);
  fill.position.set(3, 2, -4);
  scene.add(key, fill);

  let visible = true;
  let active = true;
  let elapsed = 0;
  let previousTime: number | undefined;
  function render() {
    renderer.render(scene, camera);
    canvas.dataset.ready = "true";
  }
  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    render();
  }
  function updateAnimation() {
    previousTime = undefined;
    renderer.setAnimationLoop(
      active && visible && !motion.matches
        ? (time) => {
            if (previousTime !== undefined) elapsed += (time - previousTime) / 1000;
            previousTime = time;
            crown.rotation.y = -0.42 + elapsed * 0.72;
            crown.position.y = Math.sin(elapsed * 1.35) * 0.09;
            render();
          }
        : null,
    );
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateAnimation();
  });
  observer.observe(canvas);
  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(canvas);
  motion.addEventListener("change", updateAnimation);
  resize();
  updateAnimation();

  function dispose() {
    renderer.setAnimationLoop(null);
    observer.disconnect();
    sizeObserver.disconnect();
    motion.removeEventListener("change", updateAnimation);
    const geometries = new Set<THREE.BufferGeometry>();
    crown.traverse((part) => {
      if (part instanceof THREE.Mesh) geometries.add(part.geometry);
    });
    geometries.forEach((geometry) => geometry.dispose());
    gold.dispose();
    rim.dispose();
    sapphire.dispose();
    reflection.dispose();
    renderer.dispose();
    delete canvas.dataset.ready;
  }

  return {
    setActive(next: boolean) {
      if (active === next) return;
      active = next;
      updateAnimation();
    },
    dispose,
  };
}
