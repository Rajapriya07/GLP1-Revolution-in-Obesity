import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Eye,
  Layers,
  RefreshCw,
  RotateCcw,
  RotateCw,
  SplitSquareHorizontal,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AvatarViewMode, BiologicalSex, BmiCategory } from '../types/simulation';

interface VirtualPatient3DProps {
  heightCm: number;
  age: number;
  sex: BiologicalSex;
  baselineWeightKg: number;
  baselineBmi: number;
  currentWeightKg: number;
  currentBmi: number;
  currentBmiCategory: BmiCategory;
  currentWeek: number;
  totalWeeks: number;
  viewMode: AvatarViewMode;
  onViewModeChange: (mode: AvatarViewMode) => void;
}

interface AvatarRefs {
  root: THREE.Group;
  bodyScaleGroup: THREE.Group;
  torsoMesh: THREE.Mesh;
  abdomenMesh: THREE.Mesh;
  pelvisMesh: THREE.Mesh;
  upperChestMesh: THREE.Mesh;
  leftUpperArm: THREE.Group;
  rightUpperArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  headGroup: THREE.Group;
  hairMesh: THREE.Mesh;
  shoulderWidthBase: number;
  currentVolume: number;
  targetVolume: number;
  currentHeightScale: number;
  targetHeightScale: number;
  currentShoulderScale: number;
  targetShoulderScale: number;
  currentHipScale: number;
  targetHipScale: number;
}

function createPlinthTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 512);

    const cx = 256;
    const cy = 256;

    // Subtle radial clinical scan rings
    const ringRadii = [65, 115, 165, 215, 240];
    ringRadii.forEach((r, idx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = idx === 3 ? '#0891b2' : '#cbd5e1';
      ctx.lineWidth = idx === 3 ? 2.5 : 1.5;
      ctx.stroke();
    });

    // Degree tick marks around outer ring
    for (let deg = 0; deg < 360; deg += 15) {
      const rad = (deg * Math.PI) / 180;
      const r1 = deg % 45 === 0 ? 202 : 209;
      const r2 = 222;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(rad) * r1, cy + Math.sin(rad) * r1);
      ctx.lineTo(cx + Math.cos(rad) * r2, cy + Math.sin(rad) * r2);
      ctx.strokeStyle = deg % 90 === 0 ? '#2563eb' : '#94a3b8';
      ctx.lineWidth = deg % 90 === 0 ? 2 : 1;
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createRadialShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 120);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
    grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.12)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildHumanAvatar(options: {
  isGhost: boolean;
  tunicColor: number;
  shortColor: number;
  skinColor: number;
}): AvatarRefs {
  const { isGhost, tunicColor, shortColor, skinColor } = options;

  const skinMat = isGhost
    ? new THREE.MeshStandardMaterial({
        color: 0x06b6d4,
        transparent: true,
        opacity: 0.24,
        roughness: 0.3,
        depthWrite: false,
      })
    : new THREE.MeshStandardMaterial({
        color: skinColor,
        roughness: 0.56,
        metalness: 0.02,
      });

  const tunicMat = isGhost
    ? new THREE.MeshStandardMaterial({
        color: 0x06b6d4,
        transparent: true,
        opacity: 0.2,
        roughness: 0.35,
        depthWrite: false,
        wireframe: false,
      })
    : new THREE.MeshStandardMaterial({
        color: tunicColor,
        roughness: 0.72,
        metalness: 0.04,
      });

  const shortMat = isGhost
    ? new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        transparent: true,
        opacity: 0.2,
        roughness: 0.35,
        depthWrite: false,
      })
    : new THREE.MeshStandardMaterial({
        color: shortColor,
        roughness: 0.78,
        metalness: 0.05,
      });

  const shoeMat = isGhost
    ? new THREE.MeshStandardMaterial({
        color: 0x06b6d4,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      })
    : new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.45,
        metalness: 0.08,
      });

  const hairMat = isGhost
    ? new THREE.MeshStandardMaterial({
        color: 0x06b6d4,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      })
    : new THREE.MeshStandardMaterial({
        color: 0x2b2623,
        roughness: 0.8,
        metalness: 0.05,
      });

  const root = new THREE.Group();
  const bodyScaleGroup = new THREE.Group();
  root.add(bodyScaleGroup);

  // 1. Torso lathe profile (height 0.54, centered from pelvis y=0.86 to shoulder y=1.40)
  const torsoProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.145, 0.03),
    new THREE.Vector2(0.16, 0.11), // hip base
    new THREE.Vector2(0.138, 0.24), // waist
    new THREE.Vector2(0.155, 0.38), // ribcage
    new THREE.Vector2(0.172, 0.48), // upper chest
    new THREE.Vector2(0.095, 0.54), // shoulder top
    new THREE.Vector2(0.005, 0.55),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoProfile, 28);
  const torsoMesh = new THREE.Mesh(torsoGeo, tunicMat);
  torsoMesh.position.y = 0.84;
  torsoMesh.scale.set(1.08, 1, 0.74);
  torsoMesh.castShadow = !isGhost;
  torsoMesh.receiveShadow = !isGhost;
  bodyScaleGroup.add(torsoMesh);

  // 2. Sculpted upper chest / pectoral contour
  const upperChestGeo = new THREE.SphereGeometry(0.165, 24, 18);
  const upperChestMesh = new THREE.Mesh(upperChestGeo, tunicMat);
  upperChestMesh.position.set(0, 1.25, 0.018);
  upperChestMesh.scale.set(1.06, 0.85, 0.74);
  upperChestMesh.castShadow = !isGhost;
  bodyScaleGroup.add(upperChestMesh);

  // 3. Sculpted abdomen / mid-section volume responsive to BMI
  const abdomenGeo = new THREE.SphereGeometry(0.145, 24, 18);
  const abdomenMesh = new THREE.Mesh(abdomenGeo, tunicMat);
  abdomenMesh.position.set(0, 1.03, 0.024);
  abdomenMesh.scale.set(1.04, 1.02, 0.82);
  abdomenMesh.castShadow = !isGhost;
  bodyScaleGroup.add(abdomenMesh);

  // 4. Pelvis & athletic shorts
  const pelvisGeo = new THREE.CylinderGeometry(0.162, 0.175, 0.16, 24);
  const pelvisMesh = new THREE.Mesh(pelvisGeo, shortMat);
  pelvisMesh.position.set(0, 0.81, 0);
  pelvisMesh.scale.set(1.06, 1, 0.78);
  pelvisMesh.castShadow = !isGhost;
  pelvisMesh.receiveShadow = !isGhost;
  bodyScaleGroup.add(pelvisMesh);

  // 5. Head & Neck group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.38, 0);
  bodyScaleGroup.add(headGroup);

  const neckGeo = new THREE.CylinderGeometry(0.052, 0.06, 0.1, 18);
  const neckMesh = new THREE.Mesh(neckGeo, skinMat);
  neckMesh.position.y = 0.04;
  neckMesh.castShadow = !isGhost;
  headGroup.add(neckMesh);

  const craniumGeo = new THREE.SphereGeometry(0.112, 24, 20);
  const craniumMesh = new THREE.Mesh(craniumGeo, skinMat);
  craniumMesh.position.y = 0.19;
  craniumMesh.scale.set(0.92, 1.08, 0.98);
  craniumMesh.castShadow = !isGhost;
  headGroup.add(craniumMesh);

  // Hair cap
  const hairGeo = new THREE.SphereGeometry(0.117, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.58);
  const hairMesh = new THREE.Mesh(hairGeo, hairMat);
  hairMesh.position.set(0, 0.2, -0.008);
  hairMesh.rotation.x = -0.18;
  hairMesh.scale.set(0.94, 1.06, 1.01);
  hairMesh.castShadow = !isGhost;
  headGroup.add(hairMesh);

  if (!isGhost) {
    // Subtle nose bridge & brow definition for realistic readability
    const noseGeo = new THREE.ConeGeometry(0.014, 0.042, 8);
    const noseMesh = new THREE.Mesh(noseGeo, skinMat);
    noseMesh.position.set(0, 0.182, 0.112);
    noseMesh.rotation.x = Math.PI * 0.42;
    headGroup.add(noseMesh);

    // Subtle clinical chest emblem / seam on tunic
    const trimGeo = new THREE.BoxGeometry(0.065, 0.012, 0.01);
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.35,
      metalness: 0.2,
    });
    const trimMesh = new THREE.Mesh(trimGeo, trimMat);
    trimMesh.position.set(0.06, 1.29, 0.132);
    bodyScaleGroup.add(trimMesh);
  }

  // 6. Helper to build articulated arms
  const buildArm = (side: -1 | 1): THREE.Group => {
    const shoulderGroup = new THREE.Group();
    shoulderGroup.position.set(side * 0.215, 1.33, 0);

    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 14), tunicMat);
    shoulderCap.castShadow = !isGhost;
    shoulderGroup.add(shoulderCap);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.27, 16), skinMat);
    upperArm.position.y = -0.14;
    upperArm.castShadow = !isGhost;
    shoulderGroup.add(upperArm);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.052, 0.12, 16), tunicMat);
    sleeve.position.y = -0.055;
    sleeve.castShadow = !isGhost;
    shoulderGroup.add(sleeve);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.041, 14, 12), skinMat);
    elbow.position.y = -0.275;
    shoulderGroup.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.031, 0.25, 16), skinMat);
    forearm.position.set(0, -0.4, 0.015);
    forearm.rotation.x = -0.08;
    forearm.castShadow = !isGhost;
    shoulderGroup.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), skinMat);
    hand.position.set(0, -0.535, 0.025);
    hand.scale.set(0.8, 1.15, 0.65);
    hand.castShadow = !isGhost;
    shoulderGroup.add(hand);

    shoulderGroup.rotation.z = side * 0.09;
    return shoulderGroup;
  };

  const leftUpperArm = buildArm(-1);
  const rightUpperArm = buildArm(1);
  bodyScaleGroup.add(leftUpperArm, rightUpperArm);

  // 7. Helper to build articulated legs grounded flush at y = 0
  const buildLeg = (side: -1 | 1): THREE.Group => {
    const hipGroup = new THREE.Group();
    hipGroup.position.set(side * 0.098, 0.77, 0);

    const shortLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.072, 0.18, 18), shortMat);
    shortLeg.position.y = -0.08;
    shortLeg.castShadow = !isGhost;
    hipGroup.add(shortLeg);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.073, 0.056, 0.36, 18), skinMat);
    thigh.position.y = -0.18;
    thigh.castShadow = !isGhost;
    hipGroup.add(thigh);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.054, 14, 12), skinMat);
    knee.position.y = -0.36;
    hipGroup.add(knee);

    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.038, 0.35, 16), skinMat);
    calf.position.y = -0.54;
    calf.castShadow = !isGhost;
    hipGroup.add(calf);

    const shoeBase = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.06, 0.195), shoeMat);
    shoeBase.position.set(0, -0.74, 0.035);
    shoeBase.castShadow = !isGhost;
    shoeBase.receiveShadow = !isGhost;
    hipGroup.add(shoeBase);

    return hipGroup;
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  bodyScaleGroup.add(leftLeg, rightLeg);

  return {
    root,
    bodyScaleGroup,
    torsoMesh,
    abdomenMesh,
    pelvisMesh,
    upperChestMesh,
    leftUpperArm,
    rightUpperArm,
    leftLeg,
    rightLeg,
    headGroup,
    hairMesh,
    shoulderWidthBase: 0.215,
    currentVolume: 1,
    targetVolume: 1,
    currentHeightScale: 1,
    targetHeightScale: 1,
    currentShoulderScale: 1,
    targetShoulderScale: 1,
    currentHipScale: 1,
    targetHipScale: 1,
  };
}

function applyAvatarProportions(
  avatar: AvatarRefs,
  bmi: number,
  heightCm: number,
  sex: BiologicalSex,
  age: number,
  immediate: boolean
) {
  // Map BMI (17..45) to realistic torso/limb girth multiplier (0.84..1.48)
  const clampedBmi = THREE.MathUtils.clamp(bmi, 16, 48);
  const volumeTarget = 0.82 + ((clampedBmi - 16) / (48 - 16)) * 0.72;
  const heightTarget = THREE.MathUtils.clamp(heightCm / 168, 0.83, 1.25);

  const shoulderTarget = sex === 'male' ? 1.07 : sex === 'female' ? 0.94 : 1.0;
  const hipTarget = sex === 'female' ? 1.07 : sex === 'male' ? 0.96 : 1.0;

  avatar.targetVolume = volumeTarget;
  avatar.targetHeightScale = heightTarget;
  avatar.targetShoulderScale = shoulderTarget;
  avatar.targetHipScale = hipTarget;

  // Hair subtle silvering with age (above 50)
  if (!Array.isArray(avatar.hairMesh.material)) {
    const mat = avatar.hairMesh.material as THREE.MeshStandardMaterial;
    if (!mat.transparent) {
      const silverBlend = THREE.MathUtils.clamp((age - 48) / 35, 0, 0.75);
      const darkHair = new THREE.Color(0x2b2623);
      const silverHair = new THREE.Color(0x94a3b8);
      mat.color.copy(darkHair).lerp(silverHair, silverBlend);
    }
  }

  if (immediate) {
    avatar.currentVolume = volumeTarget;
    avatar.currentHeightScale = heightTarget;
    avatar.currentShoulderScale = shoulderTarget;
    avatar.currentHipScale = hipTarget;
    syncAvatarMeshes(avatar);
  }
}

function syncAvatarMeshes(avatar: AvatarRefs) {
  const v = avatar.currentVolume;
  const sh = avatar.currentShoulderScale;
  const hp = avatar.currentHipScale;

  // Overall stature scaling from ground plane y=0
  avatar.bodyScaleGroup.scale.set(
    avatar.currentHeightScale * 0.98 + 0.02,
    avatar.currentHeightScale,
    avatar.currentHeightScale * 0.98 + 0.02
  );

  // Volumetric waist & torso expansion driven by BMI
  const radialX = (0.9 + (v - 1) * 0.88) * ((sh + hp) * 0.5);
  const radialZ = 0.72 + (v - 1) * 1.15;

  avatar.torsoMesh.scale.set(1.06 * radialX, 1, radialZ);
  avatar.upperChestMesh.scale.set(1.05 * radialX * sh, 0.86, 0.76 + (v - 1) * 0.75);

  // Abdomen responds most sensitively in Z (anterior) and X (lateral)
  const bellyZ = 0.78 + Math.max(0, v - 0.92) * 1.55;
  const bellyX = 1.02 + Math.max(0, v - 0.92) * 0.92;
  avatar.abdomenMesh.scale.set(bellyX, 1.02, bellyZ);
  avatar.abdomenMesh.position.z = 0.02 + Math.max(0, v - 1) * 0.055;

  avatar.pelvisMesh.scale.set((1.05 + (v - 1) * 0.75) * hp, 1, 0.78 + (v - 1) * 0.85);

  // Move arms outward cleanly as chest/torso widens so they never clip into torso
  const armOffset = (avatar.shoulderWidthBase + (v - 1) * 0.115) * sh;
  avatar.leftUpperArm.position.x = -armOffset;
  avatar.rightUpperArm.position.x = armOffset;

  const armThickness = 0.92 + (v - 0.9) * 0.52;
  avatar.leftUpperArm.scale.set(armThickness, 1, armThickness);
  avatar.rightUpperArm.scale.set(armThickness, 1, armThickness);
  avatar.leftUpperArm.rotation.z = -(0.08 + Math.max(0, v - 1) * 0.16);
  avatar.rightUpperArm.rotation.z = 0.08 + Math.max(0, v - 1) * 0.16;

  // Legs widen proportionally while keeping shoes flat on plinth
  const legThickness = 0.92 + (v - 0.9) * 0.55;
  const hipX = (0.098 + Math.max(0, v - 1) * 0.03) * hp;
  avatar.leftLeg.position.x = -hipX;
  avatar.rightLeg.position.x = hipX;
  avatar.leftLeg.scale.set(legThickness, 1, legThickness);
  avatar.rightLeg.scale.set(legThickness, 1, legThickness);
}

export const VirtualPatient3D: React.FC<VirtualPatient3DProps> = ({
  heightCm,
  age,
  sex,
  baselineWeightKg,
  baselineBmi,
  currentWeightKg,
  currentBmi,
  currentBmiCategory,
  currentWeek,
  totalWeeks,
  viewMode,
  onViewModeChange,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [autoRotate, setAutoRotate] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});
  const primaryAvatarRef = useRef<AvatarRefs | null>(null);
  const ghostAvatarRef = useRef<AvatarRefs | null>(null);
  const compareBeforeAvatarRef = useRef<AvatarRefs | null>(null);
  const autoRotateRef = useRef(autoRotate);
  const viewModeRef = useRef(viewMode);

  // Sync latest props into refs for animation loop
  const latestPropsRef = useRef({
    heightCm,
    age,
    sex,
    baselineBmi,
    currentBmi,
    viewMode,
  });
  latestPropsRef.current = { heightCm, age, sex, baselineBmi, currentBmi, viewMode };
  autoRotateRef.current = autoRotate;
  viewModeRef.current = viewMode;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Software WebGL detection per Three.js skill
    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 520;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const handleContextRestored = () => {
      setWebglUnavailable(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf1f5f9);
    scene.fog = new THREE.FogExp2(0xf1f5f9, 0.045);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(0.35, 1.38, 3.25);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.92, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 1.6;
    controls.maxDistance = 5.4;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI * 0.51;
    controls.autoRotate = autoRotateRef.current && !isSoftwareGl;
    controls.autoRotateSpeed = 1.4;
    controls.update();
    controlsRef.current = controls;

    // 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0xcbd5e1, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
    keyLight.position.set(2.4, 3.6, 2.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 12;
    keyLight.shadow.camera.left = -2;
    keyLight.shadow.camera.right = 2;
    keyLight.shadow.camera.top = 2.5;
    keyLight.shadow.camera.bottom = -0.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.75);
    rimLight.position.set(-2.2, 2.4, -2.6);
    scene.add(rimLight);

    // Clinical Turntable Plinth
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const plinthTexture = createPlinthTexture(maxAnisotropy);
    const shadowTexture = createRadialShadowTexture();

    const plinthTopGeo = new THREE.CylinderGeometry(0.95, 0.98, 0.06, 48);
    const plinthTopMat = new THREE.MeshStandardMaterial({
      map: plinthTexture,
      roughness: 0.4,
      metalness: 0.08,
    });
    const plinthTop = new THREE.Mesh(plinthTopGeo, plinthTopMat);
    plinthTop.position.y = -0.03;
    plinthTop.receiveShadow = true;
    scene.add(plinthTop);

    const plinthRingGeo = new THREE.TorusGeometry(0.96, 0.014, 14, 64);
    const plinthRingMat = new THREE.MeshStandardMaterial({
      color: 0x0891b2,
      roughness: 0.25,
      metalness: 0.75,
    });
    const plinthRing = new THREE.Mesh(plinthRingGeo, plinthRingMat);
    plinthRing.rotation.x = Math.PI / 2;
    plinthRing.position.y = 0.001;
    scene.add(plinthRing);

    const contactShadowGeo = new THREE.PlaneGeometry(1.15, 1.15);
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.7,
    });
    const contactShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.003;
    scene.add(contactShadow);

    // Build avatars: Primary (current), Ghost overlay (baseline), and Split Before avatar
    const primaryAvatar = buildHumanAvatar({
      isGhost: false,
      tunicColor: 0x2563eb,
      shortColor: 0x1e293b,
      skinColor: 0xe6bfa3,
    });
    const ghostAvatar = buildHumanAvatar({
      isGhost: true,
      tunicColor: 0x06b6d4,
      shortColor: 0x06b6d4,
      skinColor: 0x06b6d4,
    });
    const compareBeforeAvatar = buildHumanAvatar({
      isGhost: false,
      tunicColor: 0x64748b,
      shortColor: 0x334155,
      skinColor: 0xe2baa0,
    });

    scene.add(primaryAvatar.root);
    scene.add(ghostAvatar.root);
    scene.add(compareBeforeAvatar.root);

    primaryAvatarRef.current = primaryAvatar;
    ghostAvatarRef.current = ghostAvatar;
    compareBeforeAvatarRef.current = compareBeforeAvatar;

    // Apply initial proportions immediately
    const init = latestPropsRef.current;
    applyAvatarProportions(primaryAvatar, init.currentBmi, init.heightCm, init.sex, init.age, true);
    applyAvatarProportions(ghostAvatar, init.baselineBmi, init.heightCm, init.sex, init.age, true);
    applyAvatarProportions(
      compareBeforeAvatar,
      init.baselineBmi,
      init.heightCm,
      init.sex,
      init.age,
      true
    );

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Coalesced on-demand + smooth damping loop
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (sync && state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function stepAndRender() {
      renderDirty = false;
      const now = performance.now();
      const delta = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;

      let needsMoreFrames = false;

      // Update view mode placements
      const mode = viewModeRef.current;
      ghostAvatar.root.visible = mode === 'overlay';
      compareBeforeAvatar.root.visible = mode === 'split';

      const targetPrimaryX = mode === 'split' ? 0.36 : 0;
      const targetBeforeX = -0.36;
      primaryAvatar.root.position.x = THREE.MathUtils.damp(
        primaryAvatar.root.position.x,
        targetPrimaryX,
        8,
        delta
      );
      compareBeforeAvatar.root.position.x = targetBeforeX;

      if (Math.abs(primaryAvatar.root.position.x - targetPrimaryX) > 0.002) {
        needsMoreFrames = true;
      }

      // Smoothly damp avatar morphing
      const avatarsToUpdate = [primaryAvatar, ghostAvatar, compareBeforeAvatar];
      for (const av of avatarsToUpdate) {
        const dv = Math.abs(av.currentVolume - av.targetVolume);
        const dh = Math.abs(av.currentHeightScale - av.targetHeightScale);
        const ds = Math.abs(av.currentShoulderScale - av.targetShoulderScale);
        const dhp = Math.abs(av.currentHipScale - av.targetHipScale);
        if (dv > 0.001 || dh > 0.001 || ds > 0.001 || dhp > 0.001) {
          av.currentVolume = THREE.MathUtils.damp(av.currentVolume, av.targetVolume, 8, delta);
          av.currentHeightScale = THREE.MathUtils.damp(
            av.currentHeightScale,
            av.targetHeightScale,
            8,
            delta
          );
          av.currentShoulderScale = THREE.MathUtils.damp(
            av.currentShoulderScale,
            av.targetShoulderScale,
            8,
            delta
          );
          av.currentHipScale = THREE.MathUtils.damp(av.currentHipScale, av.targetHipScale, 8, delta);
          syncAvatarMeshes(av);
          needsMoreFrames = true;
        }
      }

      controls.autoRotate = autoRotateRef.current && !isSoftwareGl;
      if (controls.autoRotate) {
        needsMoreFrames = true;
      }
      const controlsMoved = controls.update();
      if (controlsMoved && controls.enableDamping) {
        needsMoreFrames = true;
      }

      renderer.render(scene, camera);

      const finish = () => {
        renderBusy = false;
        if (renderDirty || needsMoreFrames) {
          requestRender();
        }
      };

      if (isSoftwareGl) afterDraw(finish);
      else finish();
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(stepAndRender);
    }

    requestRenderRef.current = requestRender;
    controls.addEventListener('change', requestRender);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(240, Math.floor(entry.contentRect.width));
        const h = Math.max(300, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      }
    });
    resizeObserver.observe(container);

    requestRender();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });
      plinthTexture.dispose();
      shadowTexture.dispose();
      envTarget.dispose();
      renderer.dispose();
    };
  }, []);

  // Update avatar targets whenever props change
  useEffect(() => {
    if (primaryAvatarRef.current) {
      applyAvatarProportions(primaryAvatarRef.current, currentBmi, heightCm, sex, age, false);
    }
    if (ghostAvatarRef.current) {
      applyAvatarProportions(ghostAvatarRef.current, baselineBmi, heightCm, sex, age, false);
    }
    if (compareBeforeAvatarRef.current) {
      applyAvatarProportions(
        compareBeforeAvatarRef.current,
        baselineBmi,
        heightCm,
        sex,
        age,
        false
      );
    }
    requestRenderRef.current();
  }, [heightCm, age, sex, baselineBmi, currentBmi, viewMode, autoRotate]);

  const rotateBy = (angleRad: number) => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    const offset = camera.position.clone().sub(controls.target);
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), angleRad);
    camera.position.copy(controls.target).add(offset);
    controls.update();
    requestRenderRef.current();
  };

  const zoomBy = (factor: number) => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    const offset = camera.position.clone().sub(controls.target);
    const nextDist = THREE.MathUtils.clamp(offset.length() * factor, 1.6, 5.4);
    offset.setLength(nextDist);
    camera.position.copy(controls.target).add(offset);
    controls.update();
    requestRenderRef.current();
  };

  const resetCamera = () => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    camera.position.set(0.35, 1.38, 3.25);
    controls.target.set(0, 0.92, 0);
    controls.update();
    requestRenderRef.current();
  };

  const weightDiff = Math.round((currentWeightKg - baselineWeightKg) * 10) / 10;

  return (
    <section
      aria-label="Virtual Patient 3D Model"
      className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col"
    >
      {/* Top Viewport Header */}
      <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-blue-700">Section B · Virtual Patient</p>
          <h2 className="text-lg font-semibold text-slate-900 mt-0.5">
            3D Interactive Patient Model
          </h2>
        </div>

        {/* Comparison Mode Switcher */}
        <div
          role="group"
          aria-label="3D Comparison Mode"
          className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
        >
          <button
            type="button"
            onClick={() => onViewModeChange('current')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'current'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Current</span>
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('overlay')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'overlay'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ghost Overlay</span>
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('split')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'split'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <SplitSquareHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Before / After</span>
          </button>
        </div>
      </div>

      {/* 3D Canvas Stage */}
      <div className="relative w-full h-[460px] sm:h-[520px] bg-slate-100">
        {webglUnavailable ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-50">
            <p className="text-sm font-semibold text-slate-800">
              3D Viewport Unavailable on This Device
            </p>
            <p className="text-xs text-slate-600 max-w-sm mt-1">
              Weight: {currentWeightKg.toFixed(1)} kg · BMI: {currentBmi.toFixed(1)} ({currentBmiCategory})
            </p>
          </div>
        ) : (
          <div
            ref={mountRef}
            className="w-full h-full cursor-grab active:cursor-grabbing"
            aria-label="Interactive 3D virtual patient canvas. Drag to rotate and scroll to zoom."
          />
        )}

        {/* Solid corner readouts (no backdrop-blur over WebGL) */}
        <div className="pointer-events-none absolute top-3 left-3 bg-white/95 border border-slate-200 rounded-lg px-3 py-2 text-xs shadow-sm">
          <div className="flex items-center gap-2 text-slate-500">
            <span>Timeline</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular font-semibold text-slate-900">
              Week {currentWeek} / {totalWeeks}
            </span>
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-base font-bold text-slate-900 font-mono-tabular">
              {currentWeightKg.toFixed(1)} kg
            </span>
            <span className="text-slate-400">·</span>
            <span className="font-mono-tabular font-semibold text-blue-700">
              BMI {currentBmi.toFixed(1)}
            </span>
          </div>
          <p className="text-[11px] text-slate-600 mt-0.5">
            {currentBmiCategory}
            {weightDiff !== 0 ? ` · ${weightDiff > 0 ? '+' : ''}${weightDiff.toFixed(1)} kg vs start` : ' · At starting baseline'}
          </p>
        </div>

        {viewMode === 'overlay' && (
          <div className="pointer-events-none absolute top-3 right-3 bg-white/95 border border-cyan-200 rounded-lg px-3 py-1.5 text-xs text-cyan-800 shadow-sm">
            Cyan silhouette = Week 0 baseline ({baselineWeightKg.toFixed(1)} kg)
          </div>
        )}

        {viewMode === 'split' && (
          <div className="pointer-events-none absolute top-3 right-3 bg-white/95 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 shadow-sm">
            Left: Before ({baselineWeightKg.toFixed(1)} kg) · Right: Current ({currentWeightKg.toFixed(1)} kg)
          </div>
        )}

        {/* Bottom Dock Camera Controls inside Viewport */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-white/95 border border-slate-200 rounded-lg px-2 py-1.5 shadow-sm flex items-center gap-1 max-w-[95%] overflow-x-auto">
          <button
            type="button"
            onClick={() => rotateBy(-Math.PI / 6)}
            aria-label="Rotate virtual patient left"
            title="Rotate Left"
            className="p-2 rounded-md text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => rotateBy(Math.PI / 6)}
            aria-label="Rotate virtual patient right"
            title="Rotate Right"
            className="p-2 rounded-md text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <RotateCw className="w-4 h-4" aria-hidden="true" />
          </button>
          <span className="h-4 w-px bg-slate-200 mx-0.5" aria-hidden="true" />
          <button
            type="button"
            onClick={() => zoomBy(0.84)}
            aria-label="Zoom in"
            title="Zoom In"
            className="p-2 rounded-md text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <ZoomIn className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => zoomBy(1.18)}
            aria-label="Zoom out"
            title="Zoom Out"
            className="p-2 rounded-md text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <ZoomOut className="w-4 h-4" aria-hidden="true" />
          </button>
          <span className="h-4 w-px bg-slate-200 mx-0.5" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setAutoRotate((prev) => !prev)}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              autoRotate
                ? 'bg-blue-600 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            Auto-Rotate
          </button>
          <button
            type="button"
            onClick={resetCamera}
            aria-label="Reset 3D camera view"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset View</span>
          </button>
        </div>
      </div>

      <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span>Drag to rotate 360° · Scroll to zoom · Model scales dynamically with height, sex, and BMI.</span>
        <span className="font-mono-tabular text-slate-500">
          Height {Math.round(heightCm)} cm · Age {Math.round(age)} yrs
        </span>
      </div>
    </section>
  );
};
