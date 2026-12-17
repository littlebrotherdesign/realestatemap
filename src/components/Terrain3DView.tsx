import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Grid2x2,
  Layers,
  Mountain,
  SlidersHorizontal,
} from 'lucide-react';
import { UI_TEXT, type Language, type MapLocation } from '../data/locations';
import { MOGOK_ZONES, type ZoneType, type ZoningColorConfig } from '../data/zoning';
import type { SavedMeasurement } from '../utils/measurementExport';
import {
  MOGOK_TERRAIN_BOUNDS,
  TERRAIN_WORLD_DEPTH,
  TERRAIN_WORLD_WIDTH,
  elevationToWorldY,
  getMogokElevationMeters,
  getTerrainWorldHeightAt,
  latLngToTerrainXZ,
  terrainXZToLatLng,
} from '../utils/mogokElevation';

interface Terrain3DViewProps {
  locations: MapLocation[];
  selectedLocation: MapLocation | null;
  lang: Language;
  onSelectLocation: (loc: MapLocation) => void;
  showZoning: boolean;
  onToggleZoning: () => void;
  activeZoneFilter: ZoneType | 'all';
  zoneColors: ZoningColorConfig;
  savedMeasurements: SavedMeasurement[];
  measurePoints: [number, number][];
  onExit3D: () => void;
  onBearingChange?: (bearingDeg: number) => void;
  resetNorthTrigger?: number;
}

type CameraPresetId = 'valley' | 'central' | 'ridge' | 'plateau';

interface CameraPreset {
  id: CameraPresetId;
  pos: [number, number, number];
  target: [number, number, number];
}

const TERRAIN_SEGMENTS_X = 160;
const TERRAIN_SEGMENTS_Z = 180;

// Reusable scratch objects at module scope (zero per-frame GC)
const _vec3 = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function latLngToTextureUV(
  lat: number,
  lng: number,
  width: number,
  height: number
): [number, number] {
  const { minLat, maxLat, minLng, maxLng } = MOGOK_TERRAIN_BOUNDS;
  const u = (lng - minLng) / (maxLng - minLng);
  const v = (maxLat - lat) / (maxLat - minLat);
  return [u * width, v * height];
}

function elevationToHypsometricRgb(elevM: number): [number, number, number] {
  // Mogok palette: rich emerald valley -> tropical pine slopes -> warm limestone/marble ridges -> cool misty peaks
  const t = THREE.MathUtils.clamp((elevM - 1140) / 760, 0, 1);
  if (t < 0.12) {
    const k = t / 0.12;
    return [
      Math.round(THREE.MathUtils.lerp(66, 78, k)),
      Math.round(THREE.MathUtils.lerp(112, 128, k)),
      Math.round(THREE.MathUtils.lerp(64, 72, k)),
    ];
  }
  if (t < 0.42) {
    const k = (t - 0.12) / 0.3;
    return [
      Math.round(THREE.MathUtils.lerp(78, 56, k)),
      Math.round(THREE.MathUtils.lerp(128, 108, k)),
      Math.round(THREE.MathUtils.lerp(72, 62, k)),
    ];
  }
  if (t < 0.72) {
    const k = (t - 0.42) / 0.3;
    return [
      Math.round(THREE.MathUtils.lerp(56, 126, k)),
      Math.round(THREE.MathUtils.lerp(108, 124, k)),
      Math.round(THREE.MathUtils.lerp(62, 86, k)),
    ];
  }
  const k = (t - 0.72) / 0.28;
  return [
    Math.round(THREE.MathUtils.lerp(126, 186, k)),
    Math.round(THREE.MathUtils.lerp(124, 178, k)),
    Math.round(THREE.MathUtils.lerp(86, 158, k)),
  ];
}

function paintTerrainTexture(
  canvas: HTMLCanvasElement,
  options: {
    showContours: boolean;
    showZoning: boolean;
    activeZoneFilter: ZoneType | 'all';
    zoneColors: ZoningColorConfig;
    savedMeasurements: SavedMeasurement[];
    measurePoints: [number, number][];
  }
) {
  const size = 1024;
  if (canvas.width !== size || canvas.height !== size) {
    canvas.width = size;
    canvas.height = size;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const img = ctx.createImageData(size, size);
  const data = img.data;
  const { minLat, maxLat, minLng, maxLng } = MOGOK_TERRAIN_BOUNDS;
  const dLatPx = (maxLat - minLat) / size;
  const dLngPx = (maxLng - minLng) / size;

  // Sun vector from northwest-top for crisp terrain hillshading
  const sunX = -0.62;
  const sunY = 0.65;
  const sunZ = -0.43;

  for (let py = 0; py < size; py++) {
    const lat = maxLat - (py / size) * (maxLat - minLat);
    for (let px = 0; px < size; px++) {
      const lng = minLng + (px / size) * (maxLng - minLng);
      const elev = getMogokElevationMeters(lat, lng);

      // Finite-difference slope for analytic hillshade
      const eR = getMogokElevationMeters(lat, lng + dLngPx);
      const eD = getMogokElevationMeters(lat - dLatPx, lng);
      const dx = (eR - elev) * 0.055;
      const dz = (eD - elev) * 0.055;
      const nx = -dx;
      const ny = 1.0;
      const nz = -dz;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      const shade = THREE.MathUtils.clamp(
        0.58 + 0.56 * ((nx * sunX + ny * sunY + nz * sunZ) * invLen),
        0.42,
        1.18
      );

      let [r, g, b] = elevationToHypsometricRgb(elev);

      // Subtle urban valley floor tint around Central Mogok & Kyatpyin
      const distMogok = Math.hypot((lat - 22.919) * 1.1, lng - 96.503);
      const distKyatpyin = Math.hypot((lat - 22.898) * 1.1, lng - 96.416);
      if (distMogok < 0.009) {
        const urbanMix = 1 - distMogok / 0.009;
        r = Math.round(THREE.MathUtils.lerp(r, 148, urbanMix * 0.45));
        g = Math.round(THREE.MathUtils.lerp(g, 146, urbanMix * 0.45));
        b = Math.round(THREE.MathUtils.lerp(b, 138, urbanMix * 0.45));
      } else if (distKyatpyin < 0.006) {
        const urbanMix = 1 - distKyatpyin / 0.006;
        r = Math.round(THREE.MathUtils.lerp(r, 144, urbanMix * 0.35));
        g = Math.round(THREE.MathUtils.lerp(g, 140, urbanMix * 0.35));
        b = Math.round(THREE.MathUtils.lerp(b, 132, urbanMix * 0.35));
      }

      r = Math.min(255, Math.round(r * shade));
      g = Math.min(255, Math.round(g * shade));
      b = Math.min(255, Math.round(b * shade));

      // Topographic contour lines every 45m (major every 180m)
      if (options.showContours) {
        const minorMod = (elev - 1120) % 45;
        const majorMod = (elev - 1120) % 180;
        if (majorMod < 2.1 || majorMod > 177.9) {
          r = Math.round(r * 0.62);
          g = Math.round(g * 0.62);
          b = Math.round(b * 0.58);
        } else if (minorMod < 1.5 || minorMod > 43.5) {
          r = Math.round(r * 0.82);
          g = Math.round(g * 0.82);
          b = Math.round(b * 0.78);
        }
      }

      const idx = (py * size + px) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);

  // Draw Mandalay-Mogok-Kyatpyin valley road corridor subtly on texture
  const roadPoints: [number, number][] = [
    [22.893, 96.405],
    [22.8983, 96.4148],
    [22.905, 96.438],
    [22.912, 96.465],
    [22.9165, 96.491],
    [22.9204, 96.5031],
    [22.9214, 96.5078],
    [22.917, 96.526],
  ];
  ctx.save();
  ctx.beginPath();
  roadPoints.forEach(([lat, lng], i) => {
    const [x, y] = latLngToTextureUV(lat, lng, size, size);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Branch road toward Bernardmyo north highland
  const northRoad: [number, number][] = [
    [22.9204, 96.5031],
    [22.942, 96.492],
    [22.971, 96.472],
    [23.01, 96.45],
  ];
  ctx.beginPath();
  northRoad.forEach(([lat, lng], i) => {
    const [x, y] = latLngToTextureUV(lat, lng, size, size);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.4)';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();

  // Drape Land Zoning Overlay directly onto the 3D terrain surface
  if (options.showZoning) {
    const zones =
      options.activeZoneFilter === 'all'
        ? MOGOK_ZONES
        : MOGOK_ZONES.filter((z) => z.type === options.activeZoneFilter);

    zones.forEach((zone) => {
      const hex = options.zoneColors[zone.type];
      ctx.save();
      ctx.beginPath();
      zone.polygon.forEach(([lat, lng], idx) => {
        const [x, y] = latLngToTextureUV(lat, lng, size, size);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.fillStyle = `${hex}55`;
      ctx.fill();
      ctx.strokeStyle = hex;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    });
  }

  // Drape Saved Land Parcels onto texture
  options.savedMeasurements.forEach((parcel) => {
    if (parcel.points.length < 3) return;
    ctx.save();
    ctx.beginPath();
    parcel.points.forEach(([lat, lng], idx) => {
      const [x, y] = latLngToTextureUV(lat, lng, size, size);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.32)';
    ctx.fill();
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 2.8;
    ctx.stroke();
    ctx.restore();
  });

  // Drape Active Measuring Polygon if present
  if (options.measurePoints.length >= 2) {
    ctx.save();
    ctx.beginPath();
    options.measurePoints.forEach(([lat, lng], idx) => {
      const [x, y] = latLngToTextureUV(lat, lng, size, size);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    if (options.measurePoints.length >= 3) {
      ctx.closePath();
      ctx.fillStyle = 'rgba(139, 92, 246, 0.35)';
      ctx.fill();
    }
    ctx.strokeStyle = '#7c3aed';
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.restore();
  }
}

export function Terrain3DView({
  locations,
  selectedLocation,
  lang,
  onSelectLocation,
  showZoning,
  onToggleZoning,
  activeZoneFilter,
  zoneColors,
  savedMeasurements,
  measurePoints,
  onExit3D,
  onBearingChange,
  resetNorthTrigger = 0,
}: Terrain3DViewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [exaggeration, setExaggeration] = useState(2.1);
  const [showContours, setShowContours] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('valley');
  const [webglError, setWebglError] = useState(false);
  const [hoveredReadout, setHoveredReadout] = useState<{
    elevM: number;
    lat: number;
    lng: number;
    label?: string;
  } | null>(null);

  const onSelectRef = useRef(onSelectLocation);
  onSelectRef.current = onSelectLocation;

  const onBearingChangeRef = useRef(onBearingChange);
  onBearingChangeRef.current = onBearingChange;

  const exaggerationRef = useRef(exaggeration);
  exaggerationRef.current = exaggeration;

  const locationsRef = useRef(locations);
  locationsRef.current = locations;

  const langRef = useRef(lang);
  langRef.current = lang;

  // Refs for imperative updates from React state without tearing down WebGL
  const terrainGeoRef = useRef<THREE.PlaneGeometry | null>(null);
  const terrainMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const textureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const textureRef = useRef<THREE.CanvasTexture | null>(null);
  const lakeMeshRef = useRef<THREE.Mesh | null>(null);
  const beaconsGroupRef = useRef<THREE.Group | null>(null);
  const treeInstancedRef = useRef<THREE.InstancedMesh | null>(null);
  const treeTrunkInstancedRef = useRef<THREE.InstancedMesh | null>(null);
  const treeDataRef = useRef<
    Array<{ x: number; z: number; scale: number; rot: number; lat: number; lng: number }>
  >([]);
  const parcelLinesGroupRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const lastEmittedBearingRef = useRef<number>(-1);
  const requestRenderRef = useRef<(() => void) | null>(null);
  const cameraGoalRef = useRef<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
    active: boolean;
  }>({
    pos: new THREE.Vector3(0, 22, 34),
    target: new THREE.Vector3(0, 1.8, 3),
    active: false,
  });

  const presets: Record<CameraPresetId, CameraPreset> = useMemo(() => {
    const lakeXZ = latLngToTerrainXZ(22.9183, 96.5008);
    const ridgeXZ = latLngToTerrainXZ(22.8901, 96.4232);
    const plateauXZ = latLngToTerrainXZ(23.0085, 96.4515);
    return {
      valley: {
        id: 'valley',
        pos: [2, 24, 34],
        target: [0, 2.2, 2],
      },
      central: {
        id: 'central',
        pos: [lakeXZ.x + 8, 12, lakeXZ.z + 15],
        target: [lakeXZ.x, 1.5, lakeXZ.z],
      },
      ridge: {
        id: 'ridge',
        pos: [ridgeXZ.x - 10, 16, ridgeXZ.z + 16],
        target: [ridgeXZ.x + 3, 5.5, ridgeXZ.z - 2],
      },
      plateau: {
        id: 'plateau',
        pos: [plateauXZ.x + 14, 19, plateauXZ.z + 20],
        target: [plateauXZ.x, 6.5, plateauXZ.z],
      },
    };
  }, []);

  // Initialize Three.js WebGL scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const onContextRestored = () => {
      setWebglError(false);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const skyColor = new THREE.Color(0xdbe9f6);
    scene.background = skyColor;
    scene.fog = new THREE.FogExp2(0xdbe9f6, 0.0068);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.4, 240);
    camera.position.set(2, 24, 34);

    // Mandatory studio/outdoor PMREM environment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    // Balanced outdoor 3-point lighting rig
    const hemiLight = new THREE.HemisphereLight(0xc2e2ff, 0x3b4d37, 0.85);
    hemiLight.position.set(0, 40, 0);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1d6, 1.85);
    sunLight.position.set(-28, 36, -20);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 4;
    sunLight.shadow.camera.far = 110;
    const d = 34;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x9ac6ff, 0.45);
    rimLight.position.set(30, 18, 28);
    scene.add(rimLight);

    // Terrain Geometry
    const terrainGeo = new THREE.PlaneGeometry(
      TERRAIN_WORLD_WIDTH,
      TERRAIN_WORLD_DEPTH,
      TERRAIN_SEGMENTS_X,
      TERRAIN_SEGMENTS_Z
    );
    terrainGeo.rotateX(-Math.PI / 2);

    const texCanvas = document.createElement('canvas');
    paintTerrainTexture(texCanvas, {
      showContours: true,
      showZoning,
      activeZoneFilter,
      zoneColors,
      savedMeasurements,
      measurePoints,
    });
    const terrainTexture = new THREE.CanvasTexture(texCanvas);
    terrainTexture.colorSpace = THREE.SRGBColorSpace;
    terrainTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const terrainMat = new THREE.MeshStandardMaterial({
      map: terrainTexture,
      roughness: 0.86,
      metalness: 0.04,
      wireframe: false,
    });

    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    terrainMesh.castShadow = true;
    scene.add(terrainMesh);

    // Subtle dark earth skirt underneath terrain edges so elevated relief reads like a clean topographic block
    const skirtMat = new THREE.MeshStandardMaterial({
      color: 0x2a332d,
      roughness: 0.92,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    const basePlinthGeo = new THREE.PlaneGeometry(
      TERRAIN_WORLD_WIDTH * 1.35,
      TERRAIN_WORLD_DEPTH * 1.35
    );
    basePlinthGeo.rotateX(-Math.PI / 2);
    const basePlinth = new THREE.Mesh(basePlinthGeo, skirtMat);
    basePlinth.position.y = -0.35;
    basePlinth.receiveShadow = true;
    scene.add(basePlinth);

    // Mogok Central Lake 3D Water Surface
    const lakeXZ = latLngToTerrainXZ(22.9183, 96.5008);
    const lakeGeo = new THREE.CircleGeometry(1.45, 32);
    lakeGeo.rotateX(-Math.PI / 2);
    lakeGeo.scale(1.35, 1, 0.82);
    const lakeMat = new THREE.MeshPhysicalMaterial({
      color: 0x1d6fa5,
      roughness: 0.12,
      metalness: 0.14,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      transparent: true,
      opacity: 0.88,
    });
    const lakeMesh = new THREE.Mesh(lakeGeo, lakeMat);
    lakeMesh.position.set(
      lakeXZ.x,
      getTerrainWorldHeightAt(lakeXZ.x, lakeXZ.z, exaggerationRef.current) + 0.09,
      lakeXZ.z
    );
    lakeMesh.receiveShadow = true;
    scene.add(lakeMesh);

    // Procedural Instanced Highland Forest (composite crowns + trunks)
    const treePositions: Array<{
      x: number;
      z: number;
      scale: number;
      rot: number;
      lat: number;
      lng: number;
    }> = [];
    // Deterministic pseudo-random distribution on elevated forested slopes
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 480 && treePositions.length < 180; i++) {
      const x = (rand() - 0.5) * (TERRAIN_WORLD_WIDTH - 3);
      const z = (rand() - 0.5) * (TERRAIN_WORLD_DEPTH - 3);
      const [lat, lng] = terrainXZToLatLng(x, z);
      const elev = getMogokElevationMeters(lat, lng);
      const distLake = Math.hypot(x - lakeXZ.x, z - lakeXZ.z);
      if (elev > 1235 && elev < 1790 && distLake > 3.2) {
        treePositions.push({
          x,
          z,
          scale: 0.85 + rand() * 0.3,
          rot: rand() * Math.PI * 2,
          lat,
          lng,
        });
      }
    }
    treeDataRef.current = treePositions;

    const crownGeo = new THREE.ConeGeometry(0.24, 0.72, 6);
    crownGeo.translate(0, 0.48, 0);
    const crownMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.02,
    });
    const crownInstanced = new THREE.InstancedMesh(
      crownGeo,
      crownMat,
      treePositions.length
    );
    crownInstanced.castShadow = !isSoftwareGl;
    crownInstanced.receiveShadow = true;

    const trunkGeo = new THREE.CylinderGeometry(0.035, 0.055, 0.24, 5);
    trunkGeo.translate(0, 0.12, 0);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x5c4033,
      roughness: 0.9,
    });
    const trunkInstanced = new THREE.InstancedMesh(
      trunkGeo,
      trunkMat,
      treePositions.length
    );

    treePositions.forEach((tp, idx) => {
      const tint = 0.78 + (idx % 7) * 0.04;
      _color.setRGB(0.16 * tint, 0.38 * tint, 0.19 * tint);
      crownInstanced.setColorAt(idx, _color);
    });
    if (crownInstanced.instanceColor) {
      crownInstanced.instanceColor.needsUpdate = true;
    }
    scene.add(trunkInstanced);
    scene.add(crownInstanced);

    // Groups for interactive 3D location beacons and 3D parcel outlines
    const beaconsGroup = new THREE.Group();
    scene.add(beaconsGroup);
    const parcelLinesGroup = new THREE.Group();
    scene.add(parcelLinesGroup);

    // OrbitControls
    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.minPolarAngle = 0.12;
    controls.minDistance = 8;
    controls.maxDistance = 82;
    controls.target.set(0, 2.2, 2);

    terrainGeoRef.current = terrainGeo;
    terrainMatRef.current = terrainMat;
    textureCanvasRef.current = texCanvas;
    textureRef.current = terrainTexture;
    lakeMeshRef.current = lakeMesh;
    beaconsGroupRef.current = beaconsGroup;
    treeInstancedRef.current = crownInstanced;
    treeTrunkInstancedRef.current = trunkInstanced;
    parcelLinesGroupRef.current = parcelLinesGroup;
    cameraRef.current = camera;
    controlsRef.current = controls;

    // On-demand coalesced rendering + software-GL afterDraw pacing
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastClockTime = performance.now();
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const emitBearingIfChanged = () => {
      const dx = controls.target.x - camera.position.x;
      const dz = controls.target.z - camera.position.z;
      if (Math.hypot(dx, dz) < 1e-4) return;
      const rawDeg = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
      const quantized = (Math.round(rawDeg * 2) / 2) % 360;
      if (quantized !== lastEmittedBearingRef.current) {
        lastEmittedBearingRef.current = quantized;
        onBearingChangeRef.current?.(quantized);
      }
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        const delta = Math.min(0.05, Math.max(0.001, (now - lastClockTime) / 1000));
        lastClockTime = now;
        renderDirty = false;

        // Smooth camera preset interpolation using exponential damping
        const goal = cameraGoalRef.current;
        let stillAnimating = false;
        if (goal.active) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, goal.pos.x, 5.5, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, goal.pos.y, 5.5, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, goal.pos.z, 5.5, delta);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, goal.target.x, 6.0, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, goal.target.y, 6.0, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, goal.target.z, 6.0, delta);

          const distPos = camera.position.distanceTo(goal.pos);
          const distTarget = controls.target.distanceTo(goal.target);
          if (distPos < 0.08 && distTarget < 0.08) {
            camera.position.copy(goal.pos);
            controls.target.copy(goal.target);
            goal.active = false;
          } else {
            stillAnimating = true;
          }
        }

        const changed = controls.update();
        if (changed && controls.enableDamping) {
          stillAnimating = true;
        }

        emitBearingIfChanged();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || stillAnimating) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    requestRenderRef.current = requestRender;
    emitBearingIfChanged();

    const handleControlsChange = () => {
      emitBearingIfChanged();
      requestRender();
    };
    controls.addEventListener('change', handleControlsChange);
    controls.addEventListener('start', () => {
      cameraGoalRef.current.active = false;
    });

    // Raycasting for terrain elevation hover & 3D landmark selection
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let lastHoverTime = 0;

    const updatePointer = (ev: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const handlePointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTime < 45) return;
      lastHoverTime = now;

      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);

      // Priority 1: Landmark beacons on layer 1
      raycaster.layers.set(1);
      const beaconHits = raycaster.intersectObjects(beaconsGroup.children, true);
      if (beaconHits.length > 0) {
        const locId = beaconHits[0].object.userData.locationId as string | undefined;
        const matched = locationsRef.current.find((l) => l.id === locId);
        if (matched) {
          canvas.style.cursor = 'pointer';
          setHoveredReadout({
            elevM: Math.round(getMogokElevationMeters(matched.lat, matched.lng)),
            lat: matched.lat,
            lng: matched.lng,
            label: matched.name[langRef.current],
          });
          return;
        }
      }

      // Priority 2: Terrain surface
      raycaster.layers.set(0);
      const terrainHits = raycaster.intersectObject(terrainMesh, false);
      if (terrainHits.length > 0) {
        canvas.style.cursor = 'grab';
        const pt = terrainHits[0].point;
        const [lat, lng] = terrainXZToLatLng(pt.x, pt.z);
        setHoveredReadout({
          elevM: Math.round(getMogokElevationMeters(lat, lng)),
          lat,
          lng,
        });
      } else {
        canvas.style.cursor = 'grab';
        setHoveredReadout(null);
      }
    };

    let downPos = { x: 0, y: 0 };
    const handlePointerDown = (ev: PointerEvent) => {
      downPos = { x: ev.clientX, y: ev.clientY };
    };

    const handlePointerUp = (ev: PointerEvent) => {
      const moved = Math.hypot(ev.clientX - downPos.x, ev.clientY - downPos.y);
      if (moved > 6) return; // Ignore orbit drags

      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      raycaster.layers.set(1);
      const hits = raycaster.intersectObjects(beaconsGroup.children, true);
      if (hits.length > 0) {
        const locId = hits[0].object.userData.locationId as string | undefined;
        const matched = locationsRef.current.find((l) => l.id === locId);
        if (matched) {
          onSelectRef.current(matched);
        }
      }
    };

    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointerup', handlePointerUp);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      terrainGeo.dispose();
      terrainMat.dispose();
      terrainTexture.dispose();
      basePlinthGeo.dispose();
      skirtMat.dispose();
      lakeGeo.dispose();
      lakeMat.dispose();
      crownGeo.dispose();
      crownMat.dispose();
      trunkGeo.dispose();
      trunkMat.dispose();
      envTexture.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
      cameraRef.current = null;
      controlsRef.current = null;
      lastEmittedBearingRef.current = -1;
      requestRenderRef.current = null;
    };
  }, []);

  // Update terrain vertex relief, water level, trees, and 3D parcel outlines when exaggeration or parcels change
  useEffect(() => {
    const geo = terrainGeoRef.current;
    if (!geo) return;

    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const [lat, lng] = terrainXZToLatLng(x, z);
      const elevM = getMogokElevationMeters(lat, lng);
      pos.setY(i, elevationToWorldY(elevM, exaggeration));
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingBox();
    geo.computeBoundingSphere();

    // Update Lake elevation
    if (lakeMeshRef.current) {
      const lakeXZ = latLngToTerrainXZ(22.9183, 96.5008);
      lakeMeshRef.current.position.y =
        getTerrainWorldHeightAt(lakeXZ.x, lakeXZ.z, exaggeration) + 0.09;
    }

    // Reposition forest instances flush on terrain surface
    const crownInst = treeInstancedRef.current;
    const trunkInst = treeTrunkInstancedRef.current;
    if (crownInst && trunkInst) {
      treeDataRef.current.forEach((tp, idx) => {
        const y = getTerrainWorldHeightAt(tp.x, tp.z, exaggeration);
        _dummy.position.set(tp.x, y - 0.03, tp.z);
        _dummy.rotation.set(0, tp.rot, 0);
        _dummy.scale.setScalar(tp.scale);
        _dummy.updateMatrix();
        crownInst.setMatrixAt(idx, _dummy.matrix);
        trunkInst.setMatrixAt(idx, _dummy.matrix);
      });
      crownInst.instanceMatrix.needsUpdate = true;
      trunkInst.instanceMatrix.needsUpdate = true;
      crownInst.computeBoundingSphere();
      trunkInst.computeBoundingSphere();
    }

    // Update 3D elevated parcel boundary ribbons
    const parcelGroup = parcelLinesGroupRef.current;
    if (parcelGroup) {
      while (parcelGroup.children.length > 0) {
        const child = parcelGroup.children.pop() as THREE.Line;
        child.geometry.dispose();
        (child.material as THREE.Material).dispose();
      }

      const draw3DPolygon = (pts: [number, number][], colorHex: number) => {
        if (pts.length < 3) return;
        const vectors: THREE.Vector3[] = [...pts, pts[0]].map(([lat, lng]) => {
          const { x, z } = latLngToTerrainXZ(lat, lng);
          const y = getTerrainWorldHeightAt(x, z, exaggeration) + 0.14;
          return new THREE.Vector3(x, y, z);
        });
        const lineGeo = new THREE.BufferGeometry().setFromPoints(vectors);
        const lineMat = new THREE.LineBasicMaterial({ color: colorHex });
        parcelGroup.add(new THREE.Line(lineGeo, lineMat));
      };

      savedMeasurements.forEach((p) => draw3DPolygon(p.points, 0x0ea5e9));
      if (measurePoints.length >= 3) draw3DPolygon(measurePoints, 0x7c3aed);
    }

    requestRenderRef.current?.();
  }, [exaggeration, savedMeasurements, measurePoints]);

  // Repaint terrain canvas texture when overlays change
  useEffect(() => {
    const canvas = textureCanvasRef.current;
    const texture = textureRef.current;
    if (!canvas || !texture) return;

    paintTerrainTexture(canvas, {
      showContours,
      showZoning,
      activeZoneFilter,
      zoneColors,
      savedMeasurements,
      measurePoints,
    });
    texture.needsUpdate = true;
    requestRenderRef.current?.();
  }, [
    showContours,
    showZoning,
    activeZoneFilter,
    zoneColors,
    savedMeasurements,
    measurePoints,
  ]);

  // Update wireframe flag
  useEffect(() => {
    if (terrainMatRef.current) {
      terrainMatRef.current.wireframe = wireframe;
      requestRenderRef.current?.();
    }
  }, [wireframe]);

  // Build / refresh composite 3D landmark beacons (3+ parts per beacon grounded on terrain)
  useEffect(() => {
    const group = beaconsGroupRef.current;
    if (!group) return;

    while (group.children.length > 0) {
      const child = group.children.pop()!;
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material.dispose();
        }
      });
    }

    locations.forEach((loc) => {
      const { x, z } = latLngToTerrainXZ(loc.lat, loc.lng);
      const y = getTerrainWorldHeightAt(x, z, exaggeration);
      const isSelected = selectedLocation?.id === loc.id;
      const accentHex = loc.colorTheme === 'purple' ? 0x7c3aed : 0x2563eb;

      const beacon = new THREE.Group();
      beacon.position.set(x, y, z);

      // Part 1: Grounded stepped base plinth
      const baseGeo = new THREE.CylinderGeometry(0.32, 0.42, 0.16, 16);
      baseGeo.translate(0, 0.08, 0);
      const baseMat = new THREE.MeshStandardMaterial({
        color: isSelected ? 0xf59e0b : 0xf8fafc,
        roughness: 0.38,
        metalness: 0.25,
      });
      const baseMesh = new THREE.Mesh(baseGeo, baseMat);
      baseMesh.layers.enable(1);
      baseMesh.userData.locationId = loc.id;
      beacon.add(baseMesh);

      // Part 2: Slender metallic mast
      const mastHeight = isSelected ? 1.7 : 1.25;
      const mastGeo = new THREE.CylinderGeometry(0.045, 0.07, mastHeight, 8);
      mastGeo.translate(0, 0.16 + mastHeight / 2, 0);
      const mastMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.25,
        metalness: 0.85,
      });
      const mastMesh = new THREE.Mesh(mastGeo, mastMat);
      mastMesh.layers.enable(1);
      mastMesh.userData.locationId = loc.id;
      beacon.add(mastMesh);

      // Part 3: Cut-gemstone / octahedron beacon head
      const headGeo = new THREE.OctahedronGeometry(isSelected ? 0.34 : 0.25, 0);
      headGeo.translate(0, 0.16 + mastHeight + 0.22, 0);
      const headMat = new THREE.MeshPhysicalMaterial({
        color: accentHex,
        emissive: isSelected ? accentHex : 0x1e1b4b,
        emissiveIntensity: isSelected ? 0.45 : 0.12,
        roughness: 0.18,
        metalness: 0.15,
        clearcoat: 1.0,
      });
      const headMesh = new THREE.Mesh(headGeo, headMat);
      headMesh.layers.enable(1);
      headMesh.userData.locationId = loc.id;
      beacon.add(headMesh);

      // Part 4: Accent collar ring
      const ringGeo = new THREE.TorusGeometry(isSelected ? 0.44 : 0.33, 0.035, 8, 24);
      ringGeo.rotateX(Math.PI / 2);
      ringGeo.translate(0, 0.18, 0);
      const ringMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        roughness: 0.35,
        metalness: 0.65,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.layers.enable(1);
      ringMesh.userData.locationId = loc.id;
      beacon.add(ringMesh);

      group.add(beacon);
    });

    requestRenderRef.current?.();
  }, [locations, selectedLocation, exaggeration]);

  // Smoothly focus camera when a location is picked from Search / BottomSheet
  useEffect(() => {
    if (!selectedLocation) return;
    const { x, z } = latLngToTerrainXZ(selectedLocation.lat, selectedLocation.lng);
    const y = getTerrainWorldHeightAt(x, z, exaggerationRef.current);
    _targetPos.set(x + 6.5, Math.max(9, y + 7.5), z + 10.5);
    _targetLook.set(x, y + 0.8, z);
    cameraGoalRef.current.pos.copy(_targetPos);
    cameraGoalRef.current.target.copy(_targetLook);
    cameraGoalRef.current.active = true;
    requestRenderRef.current?.();
  }, [selectedLocation]);

  // Smoothly align camera due North when user clicks the top bar compass
  useEffect(() => {
    if (resetNorthTrigger === 0) return;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    const horizDist = Math.hypot(
      camera.position.x - controls.target.x,
      camera.position.z - controls.target.z
    );
    cameraGoalRef.current.pos.set(
      controls.target.x,
      camera.position.y,
      controls.target.z + Math.max(4, horizDist)
    );
    cameraGoalRef.current.target.copy(controls.target);
    cameraGoalRef.current.active = true;
    requestRenderRef.current?.();
  }, [resetNorthTrigger]);

  const handleSelectCameraPreset = (presetId: CameraPresetId) => {
    setActivePreset(presetId);
    const p = presets[presetId];
    cameraGoalRef.current.pos.set(p.pos[0], p.pos[1], p.pos[2]);
    cameraGoalRef.current.target.set(p.target[0], p.target[1], p.target[2]);
    cameraGoalRef.current.active = true;
    requestRenderRef.current?.();
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-900">
      {/* Dedicated WebGL Mount Container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Fallback if WebGL fails */}
      {webglError && (
        <div className="absolute inset-0 z-20 flex items-center justify-center p-6 bg-slate-900 text-white">
          <div className="max-w-md rounded-2xl bg-slate-800 border border-slate-700 p-5 text-center shadow-xl">
            <Mountain className="w-8 h-8 text-cyan-400 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-100 mb-4">
              {UI_TEXT.terrainWebGLFallback[lang]}
            </p>
            <button
              type="button"
              onClick={onExit3D}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white cursor-pointer"
            >
              {UI_TEXT.terrain2D[lang]}
            </button>
          </div>
        </div>
      )}

      {/* Static Elevation Readout Badge (Bottom-Left or Top-Left below FloatingTopBar, no backdrop-blur) */}
      {!webglError && (
        <div className="pointer-events-none fixed left-3 sm:left-4 top-[174px] sm:top-[122px] z-[420]">
          <div className="bg-slate-900/90 text-white border border-white/15 rounded-xl px-3 py-2 shadow-lg">
            <div className="text-[11px] font-semibold text-cyan-300 flex items-center gap-1.5 whitespace-nowrap">
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span>{UI_TEXT.terrainOverviewTitle[lang]}</span>
            </div>
            {hoveredReadout ? (
              <div className="mt-1 text-xs font-mono tabular-nums text-slate-100 whitespace-nowrap">
                {hoveredReadout.label ? `${hoveredReadout.label} · ` : ''}
                {hoveredReadout.elevM.toLocaleString()} m (
                {Math.round(hoveredReadout.elevM * 3.28084).toLocaleString()} ft)
              </div>
            ) : (
              <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-300 whitespace-nowrap">
                1,148 m – 1,840 m ASL
              </div>
            )}
          </div>
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock (Zero Viewport Occlusion, Solid/RGBA over WebGL) */}
      {!webglError && !selectedLocation && (
        <div className="pointer-events-none fixed bottom-4 left-1/2 -translate-x-1/2 z-[450] w-[min(780px,calc(100vw-24px))] flex flex-col items-center">
          <button
            type="button"
            onClick={() => setControlsCollapsed((prev) => !prev)}
            className="pointer-events-auto mb-1.5 px-3 py-1 rounded-full bg-slate-900/90 hover:bg-slate-900 text-slate-100 border border-white/15 text-[11px] font-semibold flex items-center gap-1.5 shadow-md cursor-pointer whitespace-nowrap"
          >
            {controlsCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>{UI_TEXT.terrainShowControls[lang]}</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>{UI_TEXT.terrainHideControls[lang]}</span>
              </>
            )}
          </button>

          {!controlsCollapsed && (
            <div className="pointer-events-auto w-full bg-slate-900/92 border border-white/15 rounded-2xl shadow-2xl px-3.5 py-2.5 text-white flex flex-wrap items-center justify-between gap-2.5">
              {/* Camera Viewpoints */}
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: 'valley', label: UI_TEXT.terrainCameraValley[lang] },
                    { id: 'central', label: UI_TEXT.terrainCameraCentral[lang] },
                    { id: 'ridge', label: UI_TEXT.terrainCameraRidge[lang] },
                    { id: 'plateau', label: UI_TEXT.terrainCameraPlateau[lang] },
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectCameraPreset(preset.id)}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                      activePreset === preset.id
                        ? 'bg-cyan-500 text-slate-950'
                        : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {/* Vertical Exaggeration Slider + Layer Toggles */}
              <div className="flex flex-wrap items-center gap-2 ml-auto">
                <label className="flex items-center gap-2 bg-slate-800/90 px-2.5 py-1.5 rounded-xl border border-slate-700 text-xs">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="text-slate-300 whitespace-nowrap">
                    {UI_TEXT.terrainExaggeration[lang]}
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={3.5}
                    step={0.1}
                    value={exaggeration}
                    onChange={(e) => setExaggeration(Number(e.target.value))}
                    className="w-20 accent-cyan-400 cursor-pointer"
                  />
                  <span className="font-mono tabular-nums text-cyan-300 w-8 text-right">
                    {exaggeration.toFixed(1)}x
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => setShowContours((prev) => !prev)}
                  className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                    showContours
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span>{UI_TEXT.terrainContours[lang]}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleZoning}
                  className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                    showZoning
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Grid2x2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{UI_TEXT.terrainZoning[lang]}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setWireframe((prev) => !prev)}
                  className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                    wireframe
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {UI_TEXT.terrainWireframe[lang]}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
