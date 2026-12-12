import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  EYE_ANATOMY_STRUCTURES,
  EYE_MODE_PRESETS,
  type EyeStructureId,
  type EyeStructureInfo,
  type EyeViewMode,
} from '../data/eyeAnatomy.ts';
import {
  Crosshair,
  Eye,
  Layers,
  Microscope,
  Play,
  Pause,
  RotateCcw,
  ScanEye,
  SlidersHorizontal,
  Tag,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

export interface DiseaseOverlayConfig {
  targetStructureId: EyeStructureId;
  colorHex: number;
  label: string;
}

interface Eye3DViewerProps {
  variant?: 'hero' | 'explorer' | 'compact';
  initialViewMode?: EyeViewMode;
  externalViewMode?: EyeViewMode;
  selectedStructureId?: EyeStructureId;
  diseaseOverlay?: DiseaseOverlayConfig | null;
  pathwayBeamZ?: number | null;
  onStructureSelect?: (structure: EyeStructureInfo) => void;
  onViewModeChange?: (mode: EyeViewMode) => void;
}

const _vec3 = new THREE.Vector3();
const _targetPos = new THREE.Vector3(2.15, 0.55, 2.95);
const _targetLook = new THREE.Vector3(0, 0, 0.15);

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createIrisTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  const baseGrad = ctx.createRadialGradient(cx, cy, 110, cx, cy, 495);
  baseGrad.addColorStop(0, '#04111a');
  baseGrad.addColorStop(0.22, '#0a3a52');
  baseGrad.addColorStop(0.45, '#0e6980');
  baseGrad.addColorStop(0.68, '#138296');
  baseGrad.addColorStop(0.86, '#0a435c');
  baseGrad.addColorStop(1, '#041421');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Fine radial iris stromal fibers & crypts
  for (let i = 0; i < 720; i++) {
    const angle = (i / 720) * Math.PI * 2 + Math.sin(i * 1.9) * 0.015;
    const innerR = 138 + (i % 9) * 7;
    const outerR = 472 + (i % 7) * 4;
    const midR = (innerR + outerR) * 0.5;
    const bend = Math.sin(i * 0.6) * 0.045;

    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR);
    ctx.quadraticCurveTo(
      cx + Math.cos(angle + bend) * midR,
      cy + Math.sin(angle + bend) * midR,
      cx + Math.cos(angle) * outerR,
      cy + Math.sin(angle) * outerR,
    );
    ctx.strokeStyle =
      i % 5 === 0
        ? 'rgba(165, 243, 252, 0.28)'
        : i % 2 === 0
          ? 'rgba(34, 211, 238, 0.18)'
          : 'rgba(15, 118, 110, 0.22)';
    ctx.lineWidth = i % 6 === 0 ? 2.1 : 1.1;
    ctx.stroke();
  }

  // Collarette zig-zag ring
  ctx.beginPath();
  for (let i = 0; i <= 180; i++) {
    const a = (i / 180) * Math.PI * 2;
    const r = 248 + Math.sin(i * 7) * 14;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.strokeStyle = 'rgba(207, 250, 254, 0.26)';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Subtle limbal outer darkening ring
  ctx.beginPath();
  ctx.arc(cx, cy, 488, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(2, 10, 18, 0.72)';
  ctx.lineWidth = 24;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createScleraTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#e8eef5';
  ctx.fillRect(0, 0, size, size);

  // Subtle episcleral micro-vessels
  for (let i = 0; i < 64; i++) {
    let x = (i * 53) % size;
    let y = (i * 97) % size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      x += Math.sin(i * 1.1 + s * 1.4) * 24;
      y += Math.cos(i * 0.8 + s * 1.1) * 20;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(185, 56, 66, 0.16)' : 'rgba(148, 60, 72, 0.1)';
    ctx.lineWidth = 0.7 + (i % 3) * 0.35;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createRetinaTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size * 0.52,
    size * 0.5,
    30,
    size * 0.5,
    size * 0.5,
    size * 0.56,
  );
  grad.addColorStop(0, '#d9642c');
  grad.addColorStop(0.38, '#b9441d');
  grad.addColorStop(0.76, '#842612');
  grad.addColorStop(1, '#4c140b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Macular xanthophyll glow
  const macGrad = ctx.createRadialGradient(
    size * 0.58,
    size * 0.5,
    6,
    size * 0.58,
    size * 0.5,
    92,
  );
  macGrad.addColorStop(0, 'rgba(245, 158, 11, 0.45)');
  macGrad.addColorStop(0.45, 'rgba(180, 83, 9, 0.24)');
  macGrad.addColorStop(1, 'rgba(180, 83, 9, 0)');
  ctx.fillStyle = macGrad;
  ctx.fillRect(0, 0, size, size);

  const drawVesselBranch = (
    sx: number,
    sy: number,
    angle: number,
    length: number,
    width: number,
    depth: number,
    isVein: boolean,
  ) => {
    if (depth <= 0 || length < 9) return;
    const ex = sx + Math.cos(angle) * length;
    const ey = sy + Math.sin(angle) * length;
    const mx = (sx + ex) / 2 + Math.sin(depth * 2.1 + angle) * 16;
    const my = (sy + ey) / 2 + Math.cos(depth * 1.7 + angle) * 16;

    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.strokeStyle = isVein
      ? depth > 2
        ? 'rgba(88, 10, 22, 0.78)'
        : 'rgba(122, 22, 34, 0.48)'
      : depth > 2
        ? 'rgba(165, 22, 26, 0.72)'
        : 'rgba(195, 42, 42, 0.44)';
    ctx.lineWidth = width;
    ctx.stroke();

    drawVesselBranch(ex, ey, angle - 0.36, length * 0.75, width * 0.71, depth - 1, isVein);
    drawVesselBranch(ex, ey, angle + 0.32, length * 0.73, width * 0.67, depth - 1, isVein);
  };

  // Superior & inferior temporal/nasal vascular arcades radiating from optic disc
  const discX = size * 0.42;
  const discY = size * 0.5;
  const vesselAngles = [-2.45, -1.9, -1.2, -0.52, 0.52, 1.15, 1.9, 2.45];
  vesselAngles.forEach((a, idx) =>
    drawVesselBranch(discX, discY, a, 132, 4.8, 5, idx % 2 === 0),
  );

  // Bright optic disc halo
  const discGrad = ctx.createRadialGradient(discX, discY, 4, discX, discY, 34);
  discGrad.addColorStop(0, 'rgba(254, 243, 199, 0.85)');
  discGrad.addColorStop(0.55, 'rgba(251, 191, 36, 0.42)');
  discGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = discGrad;
  ctx.beginPath();
  ctx.arc(discX, discY, 36, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const Eye3DViewer: React.FC<Eye3DViewerProps> = ({
  variant = 'explorer',
  initialViewMode = 'external',
  externalViewMode,
  selectedStructureId,
  diseaseOverlay = null,
  pathwayBeamZ = null,
  onStructureSelect,
  onViewModeChange,
}) => {
  const isHero = variant === 'hero';
  const isCompact = variant === 'compact';

  const stageRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [viewMode, setViewMode] = useState<EyeViewMode>(externalViewMode ?? initialViewMode);
  const [explodedAmount, setExplodedAmount] = useState<number>(0);
  const [selectedId, setSelectedId] = useState<EyeStructureId>(
    selectedStructureId ?? (initialViewMode === 'external' ? 'cornea' : 'retina'),
  );
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [showLayerControls, setShowLayerControls] = useState<boolean>(false);
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [webglLost, setWebglLost] = useState<boolean>(false);
  const [visibleLayers, setVisibleLayers] = useState<Record<EyeStructureId, boolean>>({
    cornea: true,
    iris: true,
    pupil: true,
    lens: true,
    sclera: true,
    retina: true,
    choroid: true,
    vitreous_humor: true,
    optic_disc: true,
    optic_nerve: true,
    macula: true,
    fovea: true,
    ciliary_body: true,
    suspensory_ligaments: true,
  });

  const [projectedPins, setProjectedPins] = useState<
    Array<{ id: EyeStructureId; name: string; x: number; y: number; visible: boolean }>
  >([]);

  const pointerStateRef = useRef({
    nx: 0,
    ny: 0,
    active: false,
    lastMoveAt: 0,
  });

  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  const stateRef = useRef({
    viewMode,
    explodedAmount,
    selectedId,
    visibleLayers,
    showLabels,
    autoRotate,
    diseaseOverlay,
    pathwayBeamZ,
    cameraAnimating: false,
    userInteracting: false,
  });
  stateRef.current.viewMode = viewMode;
  stateRef.current.explodedAmount = explodedAmount;
  stateRef.current.selectedId = selectedId;
  stateRef.current.visibleLayers = visibleLayers;
  stateRef.current.showLabels = showLabels;
  stateRef.current.autoRotate = autoRotate;
  stateRef.current.diseaseOverlay = diseaseOverlay;
  stateRef.current.pathwayBeamZ = pathwayBeamZ;

  const onSelectRef = useRef(onStructureSelect);
  onSelectRef.current = onStructureSelect;

  const selectedStructure = useMemo(
    () => EYE_ANATOMY_STRUCTURES.find((s) => s.id === selectedId) ?? EYE_ANATOMY_STRUCTURES[0],
    [selectedId],
  );

  const applyViewMode = (mode: EyeViewMode, triggerPresetCamera = true) => {
    setViewMode(mode);
    onViewModeChange?.(mode);
    if (mode === 'exploded') {
      setExplodedAmount((prev) => (prev < 0.2 ? 0.85 : prev));
    } else {
      setExplodedAmount(0);
    }

    if (triggerPresetCamera) {
      const preset = EYE_MODE_PRESETS.find((m) => m.id === mode);
      if (preset) {
        _targetPos.set(...preset.cameraPosition);
        _targetLook.set(...preset.cameraTarget);
        stateRef.current.cameraAnimating = true;
      }
    }
  };

  useEffect(() => {
    if (externalViewMode) {
      applyViewMode(externalViewMode, true);
    }
  }, [externalViewMode]);

  useEffect(() => {
    if (selectedStructureId) {
      setSelectedId(selectedStructureId);
      const found = EYE_ANATOMY_STRUCTURES.find((s) => s.id === selectedStructureId);
      if (found) {
        _targetPos.set(...found.cameraPosition);
        _targetLook.set(...found.cameraTarget);
        stateRef.current.cameraAnimating = true;
      }
    }
  }, [selectedStructureId]);

  const focusStructure = (structure: EyeStructureInfo) => {
    setSelectedId(structure.id);
    if (structure.requiresCutaway && stateRef.current.viewMode === 'external') {
      applyViewMode('cutaway', false);
    }
    _targetPos.set(...structure.cameraPosition);
    _targetLook.set(...structure.cameraTarget);
    stateRef.current.cameraAnimating = true;
    onSelectRef.current?.(structure);
  };

  const resetCamera = () => {
    const preset = EYE_MODE_PRESETS.find((m) => m.id === stateRef.current.viewMode) ?? EYE_MODE_PRESETS[0];
    _targetPos.set(...preset.cameraPosition);
    _targetLook.set(...preset.cameraTarget);
    stateRef.current.cameraAnimating = true;
  };

  const adjustZoom = (factor: number) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const offset = cam.position.clone().sub(ctrl.target);
    const nextDist = THREE.MathUtils.clamp(offset.length() * factor, 1.35, 6.8);
    offset.setLength(nextDist);
    _targetPos.copy(ctrl.target).add(offset);
    _targetLook.copy(ctrl.target);
    stateRef.current.cameraAnimating = true;
  };

  useEffect(() => {
    const container = mountRef.current;
    const stageEl = stageRef.current;
    if (!container || !stageEl) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareWebGL();

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 480;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#060911');
    scene.fog = new THREE.FogExp2('#060911', 0.055);

    const initialPreset =
      EYE_MODE_PRESETS.find((p) => p.id === stateRef.current.viewMode) ?? EYE_MODE_PRESETS[0];
    const camera = new THREE.PerspectiveCamera(isHero ? 36 : 38, width / height, 0.1, 45);
    camera.position.set(...initialPreset.cameraPosition);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const handleContextRestored = () => setWebglLost(false);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0xa5f3fc, 0x09101f, 0.82);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6ed, 2.05);
    keyLight.position.set(4.2, 4.4, 4.4);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x22d3ee, 1.15);
    rimLight.position.set(-4.0, 1.6, -3.4);
    scene.add(rimLight);

    // Subtle moving internal ocular point light for living reflections
    const internalLight = new THREE.PointLight(0x38bdf8, 0.85, 5.2);
    internalLight.position.set(0.4, 0.3, 1.6);
    scene.add(internalLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.minDistance = 1.35;
    controls.maxDistance = 6.8;
    controls.enablePan = false;
    controls.enableZoom = !isHero;
    controls.target.set(...initialPreset.cameraTarget);
    controlsRef.current = controls;

    const onControlStart = () => {
      stateRef.current.cameraAnimating = false;
      stateRef.current.userInteracting = true;
    };
    const onControlEnd = () => {
      stateRef.current.userInteracting = false;
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);

    const irisTex = createIrisTexture();
    const scleraTex = createScleraTexture();
    const retinaTex = createRetinaTexture();
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    irisTex.anisotropy = maxAniso;
    scleraTex.anisotropy = maxAniso;
    retinaTex.anisotropy = maxAniso;

    // Gaze pivot handles smooth cursor tracking & tilt without fighting OrbitControls
    const gazePivot = new THREE.Group();
    scene.add(gazePivot);

    const eyeRoot = new THREE.Group();
    gazePivot.add(eyeRoot);

    const clickableMeshes: THREE.Object3D[] = [];
    const structureMeshes = new Map<EyeStructureId, THREE.Object3D[]>();
    const structureGroups = new Map<EyeStructureId, THREE.Group>();
    const baseMaterialDefaults = new Map<
      THREE.Material,
      { emissiveHex: number; emissiveIntensity: number; opacity: number; transparent: boolean }
    >();

    const registerGroup = (id: EyeStructureId): THREE.Group => {
      const grp = new THREE.Group();
      eyeRoot.add(grp);
      structureGroups.set(id, grp);
      return grp;
    };

    const registerPart = (id: EyeStructureId, obj: THREE.Object3D) => {
      obj.userData.structureId = id;
      obj.layers.enable(1);
      clickableMeshes.push(obj);
      const list = structureMeshes.get(id) ?? [];
      list.push(obj);
      structureMeshes.set(id, list);

      const mesh = obj as THREE.Mesh;
      if (mesh.material && !Array.isArray(mesh.material)) {
        const std = mesh.material as THREE.MeshStandardMaterial;
        baseMaterialDefaults.set(mesh.material, {
          emissiveHex: std.emissive ? std.emissive.getHex() : 0x000000,
          emissiveIntensity: std.emissiveIntensity ?? 0,
          opacity: std.opacity ?? 1,
          transparent: Boolean(std.transparent),
        });
      }
    };

    // 1. Sclera (split posterior/lower shell + animated removable cutaway cap)
    const scleraGroup = registerGroup('sclera');
    const scleraMat = new THREE.MeshStandardMaterial({
      map: scleraTex,
      roughness: 0.34,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const scleraLowerGeo = new THREE.SphereGeometry(
      1.06,
      52,
      36,
      Math.PI * 0.5,
      Math.PI * 1.5,
      0,
      Math.PI,
    );
    const scleraLower = new THREE.Mesh(scleraLowerGeo, scleraMat);
    scleraLower.rotation.y = Math.PI * 0.5;
    scleraGroup.add(scleraLower);
    registerPart('sclera', scleraLower);

    const scleraCapGeo = new THREE.SphereGeometry(1.061, 40, 28, 0, Math.PI * 0.52, 0, Math.PI);
    const scleraCap = new THREE.Mesh(scleraCapGeo, scleraMat.clone());
    scleraCap.rotation.y = Math.PI * 0.5;
    scleraGroup.add(scleraCap);
    registerPart('sclera', scleraCap);

    // 2. Choroid
    const choroidGroup = registerGroup('choroid');
    const choroidMat = new THREE.MeshStandardMaterial({
      color: 0x701626,
      roughness: 0.52,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });
    const choroidGeo = new THREE.SphereGeometry(
      1.015,
      46,
      32,
      Math.PI * 0.5,
      Math.PI * 1.5,
      0.28,
      Math.PI - 0.28,
    );
    const choroidMesh = new THREE.Mesh(choroidGeo, choroidMat);
    choroidMesh.rotation.y = Math.PI * 0.5;
    choroidGroup.add(choroidMesh);
    registerPart('choroid', choroidMesh);

    const choroidCapGeo = new THREE.SphereGeometry(
      1.016,
      36,
      24,
      0,
      Math.PI * 0.5,
      0.28,
      Math.PI - 0.28,
    );
    const choroidCap = new THREE.Mesh(choroidCapGeo, choroidMat.clone());
    choroidCap.rotation.y = Math.PI * 0.5;
    choroidGroup.add(choroidCap);
    registerPart('choroid', choroidCap);

    // 3. Retina
    const retinaGroup = registerGroup('retina');
    const retinaMat = new THREE.MeshStandardMaterial({
      map: retinaTex,
      roughness: 0.44,
      metalness: 0.05,
      emissive: new THREE.Color(0x3a0c04),
      emissiveIntensity: 0.28,
      side: THREE.BackSide,
    });
    const retinaGeo = new THREE.SphereGeometry(
      0.975,
      52,
      36,
      Math.PI * 0.5,
      Math.PI * 1.5,
      0.42,
      Math.PI - 0.42,
    );
    const retinaMesh = new THREE.Mesh(retinaGeo, retinaMat);
    retinaMesh.rotation.y = Math.PI * 0.5;
    retinaGroup.add(retinaMesh);
    registerPart('retina', retinaMesh);

    const retinaCapGeo = new THREE.SphereGeometry(
      0.976,
      36,
      24,
      0,
      Math.PI * 0.5,
      0.42,
      Math.PI - 0.42,
    );
    const retinaCap = new THREE.Mesh(retinaCapGeo, retinaMat.clone());
    retinaCap.rotation.y = Math.PI * 0.5;
    retinaGroup.add(retinaCap);
    registerPart('retina', retinaCap);

    // 4. Vitreous Humor
    const vitreousGroup = registerGroup('vitreous_humor');
    const vitreousMat = new THREE.MeshPhysicalMaterial({
      color: 0xcffafe,
      roughness: 0.12,
      metalness: 0.0,
      transparent: true,
      opacity: 0.15,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    const vitreousGeo = new THREE.SphereGeometry(0.92, 32, 24);
    const vitreousMesh = new THREE.Mesh(vitreousGeo, vitreousMat);
    vitreousMesh.renderOrder = 4;
    vitreousGroup.add(vitreousMesh);
    registerPart('vitreous_humor', vitreousMesh);

    // 5. Cornea
    const corneaGroup = registerGroup('cornea');
    const corneaPoints: THREE.Vector2[] = [];
    for (let i = 0; i <= 20; i++) {
      const t = (i / 20) * (Math.PI * 0.44);
      const r = Math.sin(t) * 0.56;
      const y = Math.cos(t) * 0.46 + 0.78;
      corneaPoints.push(new THREE.Vector2(r, y));
    }
    const corneaGeo = new THREE.LatheGeometry(corneaPoints, 56);
    corneaGeo.rotateX(Math.PI * 0.5);
    const corneaMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6fbff,
      roughness: 0.03,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.025,
      ior: 1.376,
      transmission: isSoftwareGl ? 0 : 0.88,
      thickness: 0.34,
      transparent: true,
      opacity: isSoftwareGl ? 0.34 : 1.0,
      depthWrite: false,
    });
    const corneaMesh = new THREE.Mesh(corneaGeo, corneaMat);
    corneaMesh.renderOrder = 10;
    corneaGroup.add(corneaMesh);
    registerPart('cornea', corneaMesh);

    // 6. Iris (radial textured ring + dynamic sphincter margin ring)
    const irisGroup = registerGroup('iris');
    const irisGeo = new THREE.RingGeometry(0.145, 0.495, 72);
    const irisMat = new THREE.MeshStandardMaterial({
      map: irisTex,
      roughness: 0.38,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });
    const irisMesh = new THREE.Mesh(irisGeo, irisMat);
    irisMesh.position.z = 0.88;
    irisGroup.add(irisMesh);
    registerPart('iris', irisMesh);

    const sphincterGeo = new THREE.RingGeometry(0.11, 0.215, 64);
    const sphincterMat = new THREE.MeshStandardMaterial({
      color: 0x0a2e3f,
      roughness: 0.55,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    const sphincterMesh = new THREE.Mesh(sphincterGeo, sphincterMat);
    sphincterMesh.position.z = 0.883;
    irisGroup.add(sphincterMesh);
    registerPart('iris', sphincterMesh);

    // 7. Pupil (dynamic dilating/contracting aperture)
    const pupilGroup = registerGroup('pupil');
    const pupilGeo = new THREE.CircleGeometry(0.178, 56);
    const pupilMat = new THREE.MeshStandardMaterial({
      color: 0x020408,
      roughness: 0.94,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    const pupilMesh = new THREE.Mesh(pupilGeo, pupilMat);
    pupilMesh.position.z = 0.886;
    pupilGroup.add(pupilMesh);
    registerPart('pupil', pupilMesh);

    // 8. Crystalline Lens
    const lensGroup = registerGroup('lens');
    const lensPoints: THREE.Vector2[] = [];
    for (let i = 0; i <= 22; i++) {
      const u = (i / 22) * Math.PI;
      const r = Math.sin(u) * 0.34;
      const z = Math.cos(u) * 0.145;
      lensPoints.push(new THREE.Vector2(r, z));
    }
    const lensGeo = new THREE.LatheGeometry(lensPoints, 48);
    lensGeo.rotateX(Math.PI * 0.5);
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: 0xcffafe,
      roughness: 0.07,
      metalness: 0.0,
      clearcoat: 0.92,
      ior: 1.42,
      transmission: isSoftwareGl ? 0 : 0.8,
      thickness: 0.24,
      transparent: true,
      opacity: isSoftwareGl ? 0.56 : 0.95,
      depthWrite: false,
    });
    const lensMesh = new THREE.Mesh(lensGeo, lensMat);
    lensMesh.position.z = 0.58;
    lensMesh.renderOrder = 7;
    lensGroup.add(lensMesh);
    registerPart('lens', lensMesh);

    // 9. Ciliary Body
    const ciliaryGroup = registerGroup('ciliary_body');
    const ciliaryGeo = new THREE.TorusGeometry(0.51, 0.064, 20, 56);
    const ciliaryMat = new THREE.MeshStandardMaterial({
      color: 0x822e3e,
      roughness: 0.5,
      metalness: 0.08,
    });
    const ciliaryMesh = new THREE.Mesh(ciliaryGeo, ciliaryMat);
    ciliaryMesh.position.z = 0.62;
    ciliaryGroup.add(ciliaryMesh);
    registerPart('ciliary_body', ciliaryMesh);

    // 10. Suspensory Ligaments (Zonules)
    const zonuleGroup = registerGroup('suspensory_ligaments');
    const zonuleGeo = new THREE.CylinderGeometry(0.0048, 0.0048, 0.165, 6);
    const zonuleMat = new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.32,
      metalness: 0.12,
      transparent: true,
      opacity: 0.76,
    });
    const zonuleCount = 52;
    const zonulesInstanced = new THREE.InstancedMesh(zonuleGeo, zonuleMat, zonuleCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < zonuleCount; i++) {
      const angle = (i / zonuleCount) * Math.PI * 2;
      const midR = 0.415;
      dummy.position.set(Math.cos(angle) * midR, Math.sin(angle) * midR, 0.6);
      dummy.rotation.set(0, 0, angle + Math.PI * 0.5);
      dummy.updateMatrix();
      zonulesInstanced.setMatrixAt(i, dummy.matrix);
    }
    zonulesInstanced.instanceMatrix.needsUpdate = true;
    zonulesInstanced.computeBoundingSphere();
    zonuleGroup.add(zonulesInstanced);
    registerPart('suspensory_ligaments', zonulesInstanced);

    // 11. Optic Disc
    const opticDiscGroup = registerGroup('optic_disc');
    const opticDiscGeo = new THREE.CylinderGeometry(0.112, 0.122, 0.042, 32);
    opticDiscGeo.rotateX(Math.PI * 0.5);
    const opticDiscMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: new THREE.Color(0x92400e),
      emissiveIntensity: 0.34,
      roughness: 0.38,
    });
    const opticDiscMesh = new THREE.Mesh(opticDiscGeo, opticDiscMat);
    opticDiscMesh.position.set(-0.26, 0.0, -0.92);
    opticDiscMesh.lookAt(0, 0, 0);
    opticDiscGroup.add(opticDiscMesh);
    registerPart('optic_disc', opticDiscMesh);

    // 12. Optic Nerve (neural trunk + outer dural sheath ring)
    const opticNerveGroup = registerGroup('optic_nerve');
    const nerveCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.26, 0, -0.95),
      new THREE.Vector3(-0.32, -0.02, -1.35),
      new THREE.Vector3(-0.42, -0.06, -1.85),
      new THREE.Vector3(-0.56, -0.1, -2.35),
    ]);
    const nerveGeo = new THREE.TubeGeometry(nerveCurve, 36, 0.145, 24, false);
    const nerveMat = new THREE.MeshStandardMaterial({
      color: 0xe4d7c8,
      roughness: 0.5,
      metalness: 0.05,
    });
    const opticNerveMesh = new THREE.Mesh(nerveGeo, nerveMat);
    opticNerveGroup.add(opticNerveMesh);
    registerPart('optic_nerve', opticNerveMesh);

    // 13. Macula
    const maculaGroup = registerGroup('macula');
    const maculaGeo = new THREE.SphereGeometry(0.15, 28, 20);
    maculaGeo.scale(1.0, 1.0, 0.18);
    const maculaMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: new THREE.Color(0x92400e),
      emissiveIntensity: 0.3,
      roughness: 0.45,
    });
    const maculaMesh = new THREE.Mesh(maculaGeo, maculaMat);
    maculaMesh.position.set(0.18, 0.0, -0.945);
    maculaGroup.add(maculaMesh);
    registerPart('macula', maculaMesh);

    // 14. Fovea
    const foveaGroup = registerGroup('fovea');
    const foveaGeo = new THREE.SphereGeometry(0.054, 24, 16);
    foveaGeo.scale(1.0, 1.0, 0.34);
    const foveaMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: new THREE.Color(0xb45309),
      emissiveIntensity: 0.52,
      roughness: 0.32,
    });
    const foveaMesh = new THREE.Mesh(foveaGeo, foveaMat);
    foveaMesh.position.set(0.18, 0.0, -0.932);
    foveaGroup.add(foveaMesh);
    registerPart('fovea', foveaMesh);

    // Animated Retinal / Ocular Laser Scan Ring sweeping along optical Z-axis
    const scanRingGeo = new THREE.TorusGeometry(1.13, 0.008, 12, 84);
    const scanRingMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.36,
    });
    const scanRingMesh = new THREE.Mesh(scanRingGeo, scanRingMat);
    eyeRoot.add(scanRingMesh);

    // Visual Pathway Optical Ray Simulation (hidden unless pathwayBeamZ != null)
    const pathwayGroup = new THREE.Group();
    pathwayGroup.visible = false;
    eyeRoot.add(pathwayGroup);

    const rayPairs: Array<[THREE.Vector3, THREE.Vector3]> = [
      [new THREE.Vector3(0, 0.32, 2.0), new THREE.Vector3(0, 0.28, 1.24)],
      [new THREE.Vector3(0, 0.28, 1.24), new THREE.Vector3(0, 0.14, 0.58)],
      [new THREE.Vector3(0, 0.14, 0.58), new THREE.Vector3(0.18, 0, -0.93)],
      [new THREE.Vector3(0, -0.32, 2.0), new THREE.Vector3(0, -0.28, 1.24)],
      [new THREE.Vector3(0, -0.28, 1.24), new THREE.Vector3(0, -0.14, 0.58)],
      [new THREE.Vector3(0, -0.14, 0.58), new THREE.Vector3(0.18, 0, -0.93)],
      [new THREE.Vector3(0.18, 0, -0.93), new THREE.Vector3(-0.26, 0, -0.93)],
      [new THREE.Vector3(-0.26, 0, -0.93), new THREE.Vector3(-0.56, -0.1, -2.35)],
    ];
    const rayMat = new THREE.LineBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.85,
    });
    rayPairs.forEach(([a, b]) => {
      const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
      pathwayGroup.add(new THREE.Line(geo, rayMat));
    });

    const photonPulseGeo = new THREE.SphereGeometry(0.065, 20, 16);
    const photonPulseMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.92,
    });
    const photonPulseMesh = new THREE.Mesh(photonPulseGeo, photonPulseMat);
    pathwayGroup.add(photonPulseMesh);

    // Illustrative Disease Overlay Halo Sphere (positioned over affected structure)
    const diseaseHaloGeo = new THREE.SphereGeometry(0.24, 24, 18);
    const diseaseHaloMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.34,
      wireframe: true,
    });
    const diseaseHaloMesh = new THREE.Mesh(diseaseHaloGeo, diseaseHaloMat);
    diseaseHaloMesh.visible = false;
    eyeRoot.add(diseaseHaloMesh);

    // Subtle scientific equatorial reference ring
    const ringGeo = new THREE.RingGeometry(1.44, 1.455, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
    });
    const refRing = new THREE.Mesh(ringGeo, ringMat);
    refRing.rotation.x = Math.PI * 0.5;
    refRing.position.y = -1.26;
    scene.add(refRing);

    // Gentle Ambient Particles surrounding the eye model
    const particleCount = isSoftwareGl ? 60 : 140;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 1.65 + ((i * 37) % 100) * 0.022;
      const theta = ((i * 73) % 360) * (Math.PI / 180);
      const phi = ((i * 41) % 180) * (Math.PI / 180);
      particlePositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      particlePositions[i * 3 + 1] = r * Math.cos(phi) * 0.72;
      particlePositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x67e8f9,
      size: isHero ? 0.024 : 0.02,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    const ambientParticles = new THREE.Points(particleGeo, particleMat);
    scene.add(ambientParticles);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Cursor-responsive pointer tracking (zero React re-renders per frame)
    const updateNormalizedPointer = (clientX: number, clientY: number) => {
      const rect = stageEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const rawX = ((clientX - rect.left) / rect.width) * 2 - 1;
      const rawY = ((clientY - rect.top) / rect.height) * 2 - 1;
      pointerStateRef.current.nx = THREE.MathUtils.clamp(rawX, -1.25, 1.25);
      pointerStateRef.current.ny = THREE.MathUtils.clamp(rawY, -1.25, 1.25);
      pointerStateRef.current.active = true;
      pointerStateRef.current.lastMoveAt = performance.now();
    };

    const handleStagePointerMove = (e: PointerEvent) => {
      updateNormalizedPointer(e.clientX, e.clientY);
    };

    const handleStagePointerLeave = () => {
      pointerStateRef.current.active = false;
    };

    const handleWindowPointerMove = (e: PointerEvent) => {
      if (!isHero) return;
      updateNormalizedPointer(e.clientX, e.clientY);
    };

    const handleWindowBlur = () => {
      pointerStateRef.current.active = false;
    };

    stageEl.addEventListener('pointermove', handleStagePointerMove);
    stageEl.addEventListener('pointerleave', handleStagePointerLeave);
    if (isHero) {
      window.addEventListener('pointermove', handleWindowPointerMove, { passive: true });
    }
    window.addEventListener('blur', handleWindowBlur);

    // Click-to-select anatomical structures via Raycaster
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const clickPointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      clickPointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      clickPointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(clickPointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.structureId as EyeStructureId | undefined;
        if (hitId) {
          const found = EYE_ANATOMY_STRUCTURES.find((s) => s.id === hitId);
          if (found) {
            focusStructure(found);
          }
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let cutawayBlend =
      stateRef.current.viewMode === 'cutaway' || stateRef.current.viewMode === 'retinal' ? 1 : 0;
    let explodedBlend = stateRef.current.viewMode === 'exploded' ? stateRef.current.explodedAmount : 0;
    let lastPinUpdate = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 75);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const st = stateRef.current;

      // 1. Cutaway & Retinal exploration animated shell separation
      const wantsCutaway =
        st.viewMode === 'cutaway' ||
        st.viewMode === 'retinal' ||
        st.viewMode === 'exploded';
      cutawayBlend = THREE.MathUtils.damp(cutawayBlend, wantsCutaway ? 1 : 0, 6.2, delta);

      const capVisible = cutawayBlend < 0.85 && st.viewMode !== 'exploded';
      scleraCap.visible = capVisible && st.visibleLayers.sclera;
      choroidCap.visible = capVisible && st.visibleLayers.choroid;
      retinaCap.visible = capVisible && st.visibleLayers.retina;

      scleraCap.position.set(cutawayBlend * 0.45, cutawayBlend * 0.28, 0);
      choroidCap.position.set(cutawayBlend * 0.35, cutawayBlend * 0.2, 0);
      retinaCap.position.set(cutawayBlend * 0.25, cutawayBlend * 0.14, 0);
      (scleraCap.material as THREE.MeshStandardMaterial).transparent = cutawayBlend > 0.04;
      (scleraCap.material as THREE.MeshStandardMaterial).opacity = Math.max(0, 1 - cutawayBlend);
      (choroidCap.material as THREE.MeshStandardMaterial).transparent = cutawayBlend > 0.04;
      (choroidCap.material as THREE.MeshStandardMaterial).opacity = Math.max(0, 1 - cutawayBlend);
      (retinaCap.material as THREE.MeshStandardMaterial).transparent = cutawayBlend > 0.04;
      (retinaCap.material as THREE.MeshStandardMaterial).opacity = Math.max(0, 1 - cutawayBlend);

      // 2. Exploded anatomy smooth offset interpolation
      const targetExploded = st.viewMode === 'exploded' ? st.explodedAmount : 0;
      explodedBlend = THREE.MathUtils.damp(explodedBlend, targetExploded, 5.5, delta);
      EYE_ANATOMY_STRUCTURES.forEach((info) => {
        const grp = structureGroups.get(info.id);
        if (!grp) return;
        grp.visible = st.visibleLayers[info.id];
        grp.position.set(
          info.explodedOffset[0] * explodedBlend,
          info.explodedOffset[1] * explodedBlend,
          info.explodedOffset[2] * explodedBlend,
        );
      });

      // 3. Living Eye Behaviors (unless prefersReducedMotion)
      if (!prefersReducedMotion) {
        // Organic pupil dilation / constriction + subtle sphincter response
        const pupilPulse =
          0.92 +
          Math.sin(elapsed * 1.15) * 0.1 +
          Math.sin(elapsed * 0.47) * 0.06;
        pupilMesh.scale.setScalar(pupilPulse);
        sphincterMesh.scale.setScalar(0.95 + (pupilPulse - 0.92) * 0.6);

        // Animated laser scan plane sweeping front-to-back
        const scanWave = Math.sin(elapsed * 0.95);
        scanRingMesh.position.z = scanWave * 1.04;
        const rScale = Math.sqrt(Math.max(0.18, 1.0 - Math.pow(scanWave * 0.88, 2)));
        scanRingMesh.scale.setScalar(rScale);
        scanRingMat.opacity = st.viewMode === 'external' || isHero ? 0.34 : 0.18;

        // Subtle internal retinal illumination & orbiting specular light
        internalLight.position.set(
          Math.sin(elapsed * 0.8) * 0.55,
          Math.cos(elapsed * 0.65) * 0.45,
          1.45 + Math.sin(elapsed * 0.5) * 0.25,
        );

        // Ambient particles slow drift
        ambientParticles.rotation.y = elapsed * 0.04;
        ambientParticles.rotation.x = Math.sin(elapsed * 0.03) * 0.08;
      }

      // 4. Visual Pathway beam & photon simulation
      if (st.pathwayBeamZ !== null && st.pathwayBeamZ !== undefined) {
        pathwayGroup.visible = true;
        const z = st.pathwayBeamZ;
        const xShift = z < -0.92 ? -0.26 * Math.min(1, (-0.92 - z) / 0.8) : z < 0.2 ? 0.18 * (1 - Math.abs(z + 0.92) / 1.2) : 0;
        photonPulseMesh.position.set(xShift, 0, z);
        const pulseScale = prefersReducedMotion ? 1 : 0.9 + Math.sin(elapsed * 4.5) * 0.25;
        photonPulseMesh.scale.setScalar(pulseScale);
      } else {
        pathwayGroup.visible = false;
      }

      // 5. Illustrative Disease Overlay Halo
      if (st.diseaseOverlay) {
        const targetInfo = EYE_ANATOMY_STRUCTURES.find(
          (s) => s.id === st.diseaseOverlay?.targetStructureId,
        );
        if (targetInfo) {
          diseaseHaloMesh.visible = true;
          diseaseHaloMesh.position.set(
            targetInfo.anchorPoint[0] + targetInfo.explodedOffset[0] * explodedBlend,
            targetInfo.anchorPoint[1] + targetInfo.explodedOffset[1] * explodedBlend,
            targetInfo.anchorPoint[2] + targetInfo.explodedOffset[2] * explodedBlend,
          );
          diseaseHaloMat.color.setHex(st.diseaseOverlay.colorHex);
          diseaseHaloMesh.rotation.y = elapsed * 0.55;
          diseaseHaloMesh.scale.setScalar(1 + Math.sin(elapsed * 2.4) * 0.08);
        }
      } else {
        diseaseHaloMesh.visible = false;
      }

      // 6. Highlight selected structure & subtly dim surrounding standard structures
      const hasExplicitSelection = Boolean(st.selectedId);
      for (const [partId, objects] of structureMeshes.entries()) {
        const isSel = partId === st.selectedId;
        const isDiseaseTarget = st.diseaseOverlay?.targetStructureId === partId;

        objects.forEach((obj) => {
          const m = obj as THREE.Mesh;
          const mat = m.material as THREE.MeshStandardMaterial;
          if (!mat) return;
          const defaults = baseMaterialDefaults.get(mat);

          if ('emissive' in mat && mat.emissive) {
            if (isDiseaseTarget && st.diseaseOverlay) {
              mat.emissive.setHex(st.diseaseOverlay.colorHex);
              mat.emissiveIntensity = 0.52;
            } else if (isSel) {
              mat.emissive.setHex(0x06b6d4);
              mat.emissiveIntensity = 0.58;
            } else if (defaults) {
              mat.emissive.setHex(defaults.emissiveHex);
              mat.emissiveIntensity =
                partId === 'retina' && !prefersReducedMotion
                  ? defaults.emissiveIntensity + Math.sin(elapsed * 1.4) * 0.06
                  : defaults.emissiveIntensity;
            }
          }

          // Subtle dimming on unselected opaque structures when inspecting closely
          if (
            !isHero &&
            hasExplicitSelection &&
            !isSel &&
            !isDiseaseTarget &&
            defaults &&
            !defaults.transparent &&
            partId !== 'pupil'
          ) {
            mat.transparent = true;
            mat.opacity = 0.78;
          } else if (defaults && m !== scleraCap && m !== choroidCap && m !== retinaCap) {
            mat.transparent = defaults.transparent;
            mat.opacity = defaults.opacity;
          }
        });
      }

      // 7. Cursor-Responsive Eye Movement + Smooth Idle Return
      const ps = pointerStateRef.current;
      const timeSinceMove = performance.now() - ps.lastMoveAt;
      const pointerCurrentlyEngaged = ps.active && timeSinceMove < 3500;

      const modeAmplitude =
        st.viewMode === 'retinal' || st.viewMode === 'optic_nerve' ? 0.25 : 1.0;

      let targetYaw = 0;
      let targetPitch = 0;
      let targetRoll = 0;
      let targetParallaxX = 0;
      let targetParallaxY = 0;

      if (!prefersReducedMotion) {
        const idleYaw = Math.sin(elapsed * 0.42) * 0.085 + Math.sin(elapsed * 0.19) * 0.04;
        const idlePitch = Math.cos(elapsed * 0.34) * 0.045;

        if (pointerCurrentlyEngaged && !st.userInteracting) {
          targetYaw = THREE.MathUtils.clamp(ps.nx * 0.42 * modeAmplitude, -0.52, 0.52);
          targetPitch = THREE.MathUtils.clamp(ps.ny * 0.28 * modeAmplitude, -0.35, 0.35);
          targetRoll = THREE.MathUtils.clamp(-ps.nx * 0.075 * modeAmplitude, -0.1, 0.1);
          targetParallaxX = THREE.MathUtils.clamp(ps.nx * 0.065 * modeAmplitude, -0.09, 0.09);
          targetParallaxY = THREE.MathUtils.clamp(-ps.ny * 0.045 * modeAmplitude, -0.07, 0.07);
        } else if (st.autoRotate && !st.userInteracting) {
          targetYaw = elapsed * 0.35;
          targetPitch = idlePitch;
        } else if (!st.userInteracting) {
          targetYaw = idleYaw * modeAmplitude;
          targetPitch = idlePitch * modeAmplitude;
        }
      }

      if (!st.userInteracting) {
        gazePivot.rotation.y = THREE.MathUtils.damp(gazePivot.rotation.y, targetYaw, 5.4, delta);
        gazePivot.rotation.x = THREE.MathUtils.damp(gazePivot.rotation.x, targetPitch, 5.4, delta);
        gazePivot.rotation.z = THREE.MathUtils.damp(gazePivot.rotation.z, targetRoll, 5.0, delta);
        gazePivot.position.x = THREE.MathUtils.damp(gazePivot.position.x, targetParallaxX, 4.2, delta);
        gazePivot.position.y = THREE.MathUtils.damp(gazePivot.position.y, targetParallaxY, 4.2, delta);
      }

      // 8. Smooth Camera Presets & Structure Focus Transitions
      if (st.cameraAnimating) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 5.2, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 5.2, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 5.2, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, 5.2, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, 5.2, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, 5.2, delta);
        if (camera.position.distanceTo(_targetPos) < 0.025) {
          st.cameraAnimating = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      // 9. Update projected anatomical 3D pins (~12Hz)
      if (st.showLabels && elapsed - lastPinUpdate > 0.08) {
        lastPinUpdate = elapsed;
        const w = container.clientWidth || 640;
        const h = container.clientHeight || 480;
        const keyPins: EyeStructureId[] =
          st.viewMode === 'external'
            ? ['cornea', 'iris', 'pupil', 'sclera', 'optic_nerve']
            : st.viewMode === 'retinal'
              ? ['macula', 'fovea', 'optic_disc', 'retina']
              : st.viewMode === 'optic_nerve'
                ? ['optic_nerve', 'optic_disc', 'sclera', 'retina']
                : ['cornea', 'iris', 'lens', 'retina', 'macula', 'optic_nerve'];

        const nextPins = EYE_ANATOMY_STRUCTURES.filter((s) => keyPins.includes(s.id)).map(
          (s) => {
            _vec3
              .set(
                s.anchorPoint[0] + s.explodedOffset[0] * explodedBlend,
                s.anchorPoint[1] + s.explodedOffset[1] * explodedBlend,
                s.anchorPoint[2] + s.explodedOffset[2] * explodedBlend,
              )
              .applyMatrix4(eyeRoot.matrixWorld)
              .project(camera);
            const inFront = _vec3.z < 1;
            const px = ((_vec3.x + 1) / 2) * w;
            const py = (-(_vec3.y - 1) / 2) * h;
            const insideBounds = px > 45 && px < w - 45 && py > 45 && py < h - 55;
            return {
              id: s.id,
              name: s.name,
              x: px,
              y: py,
              visible: inFront && insideBounds && st.visibleLayers[s.id],
            };
          },
        );
        setProjectedPins(nextPins);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      stageEl.removeEventListener('pointermove', handleStagePointerMove);
      stageEl.removeEventListener('pointerleave', handleStagePointerLeave);
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('blur', handleWindowBlur);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material?.dispose();
          }
        }
      });
      particleGeo.dispose();
      particleMat.dispose();
      irisTex.dispose();
      scleraTex.dispose();
      retinaTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [isHero]);

  const stageHeightClass = isHero
    ? 'h-[470px] sm:h-[540px] lg:h-[620px]'
    : isCompact
      ? 'min-h-[440px] lg:min-h-[540px]'
      : 'min-h-[540px] lg:min-h-[640px]';

  // Hero Canvas Stage with Orbital Telemetry Overlay
  const renderViewport = () => (
    <div
      ref={stageRef}
      className={`relative rounded-2xl border border-slate-800/80 bg-[#060911] overflow-hidden ${stageHeightClass}`}
    >
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
        aria-label="Interactive Cursor-Responsive 3D Human Eye"
      />

      {/* Subtle Orbital Geometric HUD Rings (pointer-events-none, no backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
        <div className="w-[74%] aspect-square rounded-full border border-cyan-500/15 animate-spin [animation-duration:48s]" />
        <div className="absolute w-[88%] aspect-square rounded-full border border-dashed border-teal-500/10 animate-spin [animation-duration:72s] [animation-direction:reverse]" />
      </div>

      {webglLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#060911] text-slate-300 text-sm p-6 text-center z-30">
          WebGL rendering context temporarily suspended. Restoring 3D anatomical viewport...
        </div>
      )}

      {/* Top Left Status / Mode Readout */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 flex flex-col gap-1.5">
        <div className="px-3 py-1.5 rounded-md bg-[#090e1a]/95 border border-slate-800 text-[11px] font-mono text-cyan-300">
          {EYE_MODE_PRESETS.find((m) => m.id === viewMode)?.code} ·{' '}
          {EYE_MODE_PRESETS.find((m) => m.id === viewMode)?.label}
        </div>
        {diseaseOverlay && (
          <div className="px-3 py-1.5 rounded-md bg-[#110a10]/95 border border-rose-500/40 text-[11px] text-rose-200">
            Illustrative overlay: {diseaseOverlay.label} (Educational only)
          </div>
        )}
      </div>

      {/* Top Right Quick Zoom & Auto-Orbit Controls */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setAutoRotate((r) => !r)}
          title={autoRotate ? 'Pause auto-orbit' : 'Enable gentle orbit'}
          className={`p-2 rounded-md border text-xs transition-colors ${
            autoRotate
              ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
              : 'bg-[#090e1a]/95 border-slate-800 text-slate-300 hover:text-white'
          }`}
        >
          {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => adjustZoom(0.84)}
          title="Zoom in"
          className="p-2 rounded-md bg-[#090e1a]/95 border border-slate-800 text-slate-300 hover:text-white transition-colors"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => adjustZoom(1.18)}
          title="Zoom out"
          className="p-2 rounded-md bg-[#090e1a]/95 border border-slate-800 text-slate-300 hover:text-white transition-colors"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={resetCamera}
          title="Reset 3D camera"
          className="p-2 rounded-md bg-[#090e1a]/95 border border-slate-800 text-slate-300 hover:text-white transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Floating Anatomical Callout Labels */}
      {showLabels &&
        projectedPins.map(
          (pin) =>
            pin.visible && (
              <button
                key={pin.id}
                type="button"
                onClick={() => {
                  const found = EYE_ANATOMY_STRUCTURES.find((s) => s.id === pin.id);
                  if (found) focusStructure(found);
                }}
                style={{
                  transform: `translate(${Math.round(pin.x)}px, ${Math.round(pin.y)}px) translate(-50%, -120%)`,
                }}
                className={`absolute top-0 left-0 z-10 px-2.5 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
                  selectedId === pin.id
                    ? 'bg-cyan-400 text-slate-950 border border-cyan-200'
                    : 'bg-[#090e1a]/95 text-slate-200 border border-slate-700 hover:border-cyan-400'
                }`}
              >
                {pin.name}
              </button>
            ),
        )}

      {/* Bottom Docked Mode & Tool Controls */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 max-w-[96%]">
        {viewMode === 'exploded' && (
          <div className="flex items-center gap-3 px-3.5 py-1.5 rounded-lg bg-[#090e1a]/95 border border-cyan-500/30 text-xs">
            <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="text-slate-300 whitespace-nowrap">Layer Separation</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={explodedAmount}
              onChange={(e) => setExplodedAmount(Number(e.target.value))}
              className="w-28 sm:w-40 accent-cyan-400 cursor-pointer"
              aria-label="Exploded anatomy separation slider"
            />
            <span className="font-mono text-cyan-300 w-9 text-right tabular-nums">
              {Math.round(explodedAmount * 100)}%
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-[#090e1a]/95 border border-slate-800">
          {EYE_MODE_PRESETS.map((preset) => {
            const active = viewMode === preset.id;
            const icon =
              preset.id === 'external' ? (
                <Eye className="w-3.5 h-3.5" />
              ) : preset.id === 'cutaway' ? (
                <ScanEye className="w-3.5 h-3.5" />
              ) : preset.id === 'exploded' ? (
                <Layers className="w-3.5 h-3.5" />
              ) : preset.id === 'retinal' ? (
                <Crosshair className="w-3.5 h-3.5" />
              ) : (
                <Microscope className="w-3.5 h-3.5" />
              );

            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyViewMode(preset.id, true)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  active
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {icon}
                <span>{preset.shortLabel}</span>
              </button>
            );
          })}

          {!isHero && (
            <>
              <div className="h-4 w-px bg-slate-800 mx-0.5 hidden sm:block" />
              <button
                type="button"
                onClick={() => setShowLabels((prev) => !prev)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  showLabels
                    ? 'bg-teal-500/15 text-teal-300 border-teal-500/40'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                <Tag className="w-3.5 h-3.5" />
                <span>{showLabels ? 'Labels On' : 'Labels Off'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowLayerControls((prev) => !prev)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  showLayerControls
                    ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Layers</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Collapsible Layer Toggle Drawer */}
      {showLayerControls && !isHero && (
        <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-xl p-4 rounded-xl bg-[#090e1a]/95 border border-slate-700">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-200">
              Anatomical Layer Visibility (14 Structures)
            </span>
            <button
              type="button"
              onClick={() => {
                const next = {} as Record<EyeStructureId, boolean>;
                EYE_ANATOMY_STRUCTURES.forEach((s) => {
                  next[s.id] = true;
                });
                setVisibleLayers(next);
              }}
              className="text-xs text-cyan-400 hover:text-cyan-300"
            >
              Show All
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {EYE_ANATOMY_STRUCTURES.map((s) => (
              <label
                key={s.id}
                className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none py-1 px-2 rounded hover:bg-slate-800/70"
              >
                <input
                  type="checkbox"
                  checked={visibleLayers[s.id]}
                  onChange={(e) =>
                    setVisibleLayers((prev) => ({
                      ...prev,
                      [s.id]: e.target.checked,
                    }))
                  }
                  className="accent-cyan-400 rounded"
                />
                <span className="truncate">{s.name}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  if (isHero) {
    return (
      <div className="relative">
        {renderViewport()}
        {/* Scientific Telemetry Footer Strip under Hero Eye */}
        <div className="mt-3 grid grid-cols-3 gap-3 text-xs">
          <div className="rounded-lg border border-slate-800/80 bg-[#0b101d] px-3 py-2">
            <div className="text-[10px] font-mono text-slate-400">ACTIVE FOCUS</div>
            <div className="text-xs font-semibold text-cyan-300 truncate">
              {selectedStructure.name}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800/80 bg-[#0b101d] px-3 py-2">
            <div className="text-[10px] font-mono text-slate-400">GAZE TRACKING</div>
            <div className="text-xs font-semibold text-white">Cursor-Responsive 3D</div>
          </div>
          <div className="rounded-lg border border-slate-800/80 bg-[#0b101d] px-3 py-2">
            <div className="text-[10px] font-mono text-slate-400">ANATOMY DEPTH</div>
            <div className="text-xs font-semibold text-teal-300">14 Selectable Layers</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      <div className="lg:col-span-8">{renderViewport()}</div>

      {/* Anatomical Inspector & Structure Selector Panel */}
      <div className="lg:col-span-4 flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#0b101d] p-6">
        <div>
          <div className="text-xs font-mono text-cyan-400 mb-2">
            {selectedStructure.layer} · Anatomical Inspector
          </div>
          <h3 className="text-2xl font-semibold text-white mb-2">
            {selectedStructure.name}
          </h3>
          <p className="text-sm text-slate-300 leading-relaxed mb-5">
            {selectedStructure.summary}
          </p>

          <div className="space-y-4 border-t border-slate-800 pt-4">
            <div>
              <div className="text-xs font-semibold text-slate-200 mb-1">
                Biological Function
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {selectedStructure.biologicalFunction}
              </p>
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-200 mb-1">
                Importance to Vision
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {selectedStructure.importanceToVision}
              </p>
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-200 mb-1.5">
                Associated Ocular Conditions
              </div>
              <p className="text-xs font-mono text-teal-300 leading-relaxed">
                {selectedStructure.associatedDiseases.join(' · ')}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2.5">
            <span className="font-medium">Inspect Anatomical Structure (14)</span>
            <button
              type="button"
              onClick={() => applyViewMode('exploded', true)}
              className="text-cyan-400 hover:text-cyan-300 text-[11px]"
            >
              Explode Layers
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto pr-1">
            {EYE_ANATOMY_STRUCTURES.map((structure) => {
              const active = structure.id === selectedId;
              return (
                <button
                  key={structure.id}
                  type="button"
                  onClick={() => focusStructure(structure)}
                  className={`px-2.5 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-cyan-400 text-slate-950'
                      : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-cyan-500/50 hover:text-white'
                  }`}
                >
                  {structure.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
