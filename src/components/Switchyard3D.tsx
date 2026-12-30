/**
 * 33/11 kV Distribution Substation Digital Image (REF-01)
 * Compact 3D Switchyard Scene (~45 m x 35 m, Three.js)
 *
 * Features:
 * - Compact 45 m x 35 m fenced crushed-gravel yard
 * - 33 kV single-bus structures (~6 m high) and 11 kV split-bus structures (~4.5 m high)
 * - Two 8 MVA Power Transformers (PTR-01, PTR-02) with radiator fins, fans, and conservators
 * - Outdoor 36 kV and 12 kV Vacuum Circuit Breakers with live state indicator beacons
 * - Two 1 MVAR Capacitor Banks (CAP-01, CAP-02) and 100 kVA Station Transformer (ST-01)
 * - Small unmanned Control & Relay Room
 * - Defaults to bright Day lighting with physical-unit floodlights (600-1200) for Night mode
 */

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { SubstationAsset } from '../types/substation';
import { TelemetryState } from '../services/telemetryEngine';
import {
  TRANSFORMER_CONFIGS,
  INCOMER_CONFIGS,
  FEEDER_CONFIGS,
  CAPACITOR_CONFIGS,
  STATION_TRANSFORMER_CONFIG,
  BUS_COUPLER_CONFIG,
} from '../config/siteData';
import {
  Camera,
  Compass,
  Sun,
  Moon,
  Clock,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export type LightMode = 'AUTO' | 'DAY' | 'NIGHT';

interface Switchyard3DProps {
  telemetry: TelemetryState;
  assets: SubstationAsset[];
  selectedAssetId: string | null;
  onSelectAsset: (assetId: string) => void;
}

function createGravelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#aeb6bf';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 2200; i++) {
      const x = Math.random() * 128;
      const y = Math.random() * 128;
      const shade = 148 + Math.floor(Math.random() * 55);
      ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 5})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 12);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const Switchyard3D: React.FC<Switchyard3DProps> = ({
  telemetry,
  assets,
  selectedAssetId,
  onSelectAsset,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [hoveredAsset, setHoveredAsset] = useState<SubstationAsset | null>(null);
  const [activePreset, setActivePreset] = useState<string>('aerial');
  const [lightMode, setLightMode] = useState<LightMode>('DAY');
  const [mobileControlsOpen, setMobileControlsOpen] = useState(false);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const interactableObjects = useRef<Map<THREE.Object3D, string>>(new Map());
  const selectedMeshGroup = useRef<THREE.Group | null>(null);
  const fanMeshes = useRef<Array<{ txId: string; mesh: THREE.Mesh }>>([]);
  const breakerBeaconsRef = useRef<Map<string, THREE.Mesh>>(new Map());

  const ambientLightRef = useRef<THREE.AmbientLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const dirLightRef = useRef<THREE.DirectionalLight | null>(null);
  const floodlightsRef = useRef<THREE.PointLight[]>([]);
  const floodlightLampsRef = useRef<THREE.Mesh[]>([]);

  const telemetryRef = useRef<TelemetryState>(telemetry);
  telemetryRef.current = telemetry;

  const isInteracting = useRef(false);
  const pointerStart = useRef({ x: 0, y: 0 });
  const spherical = useRef({ radius: 44, theta: Math.PI / 4, phi: Math.PI / 3.3 });
  const targetLookAt = useRef(new THREE.Vector3(0, 2, 0));

  const istHour = (() => {
    try {
      const istDate = new Date(telemetry.timestamp);
      const hourStr = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: 'numeric',
        hour12: false,
      }).format(istDate);
      return parseInt(hourStr, 10) || 12;
    } catch {
      return 12;
    }
  })();

  const autoIsDay = istHour >= 6 && istHour < 18;
  const effectiveIsDay = lightMode === 'DAY' ? true : lightMode === 'NIGHT' ? false : autoIsDay;

  const updateCameraPosition = () => {
    if (!cameraRef.current) return;
    const { radius, theta, phi } = spherical.current;
    const x = targetLookAt.current.x + radius * Math.sin(phi) * Math.sin(theta);
    const y = targetLookAt.current.y + radius * Math.cos(phi);
    const z = targetLookAt.current.z + radius * Math.sin(phi) * Math.cos(theta);
    cameraRef.current.position.set(x, y, z);
    cameraRef.current.lookAt(targetLookAt.current);
  };

  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;

    interactableObjects.current.clear();
    fanMeshes.current = [];
    breakerBeaconsRef.current.clear();

    // 1. Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(effectiveIsDay ? 0xdbeafe : 0x070d19);
    scene.fog = new THREE.FogExp2(effectiveIsDay ? 0xdbeafe : 0x070d19, effectiveIsDay ? 0.0035 : 0.0075);

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.3, 300);
    cameraRef.current = camera;
    updateCameraPosition();

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 4. Lighting (Day default + Physical-unit floodlights for Night)
    const ambientLight = new THREE.AmbientLight(
      effectiveIsDay ? 0xffffff : 0x1e293b,
      effectiveIsDay ? 0.95 : 0.4
    );
    scene.add(ambientLight);
    ambientLightRef.current = ambientLight;

    const hemiLight = new THREE.HemisphereLight(
      effectiveIsDay ? 0xe0f2fe : 0x1e3a5f,
      effectiveIsDay ? 0x94a3b8 : 0x0f172a,
      effectiveIsDay ? 0.85 : 0.35
    );
    scene.add(hemiLight);
    hemiLightRef.current = hemiLight;

    const dirLight = new THREE.DirectionalLight(
      effectiveIsDay ? 0xfffbeb : 0x93c5fd,
      effectiveIsDay ? 2.1 : 0.45
    );
    dirLight.position.set(28, 38, 24);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 5;
    dirLight.shadow.camera.far = 110;
    dirLight.shadow.camera.left = -28;
    dirLight.shadow.camera.right = 28;
    dirLight.shadow.camera.top = 24;
    dirLight.shadow.camera.bottom = -24;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);
    dirLightRef.current = dirLight;

    // Floodlight Masts around the 45 m x 35 m yard
    const floodlightDefs = [
      { pos: [-20.5, 10.5, -15.5], color: 0xfef3c7 },
      { pos: [20.5, 10.5, -15.5], color: 0xe0f2fe },
      { pos: [-20.5, 10.5, 15.5], color: 0xe0f2fe },
      { pos: [20.5, 10.5, 15.5], color: 0xfef3c7 },
      { pos: [0, 11.0, 0.5], color: 0xf8fafc },
    ];

    floodlightsRef.current = [];
    floodlightLampsRef.current = [];
    const mastMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.75, roughness: 0.35 });

    floodlightDefs.forEach((fDef) => {
      // Three.js physical light units (decay = 2): 600-1200 illuminates 45x35m yard brightly at night
      const pLight = new THREE.PointLight(fDef.color, effectiveIsDay ? 0 : 900, 65, 2);
      pLight.position.set(fDef.pos[0], fDef.pos[1], fDef.pos[2]);
      scene.add(pLight);
      floodlightsRef.current.push(pLight);

      const mastGroup = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, fDef.pos[1], 8), mastMat);
      pole.position.set(0, fDef.pos[1] / 2, 0);
      pole.castShadow = true;
      mastGroup.add(pole);

      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.35), mastMat);
      bracket.position.set(0, fDef.pos[1] - 0.1, 0);
      mastGroup.add(bracket);

      const lampMat = new THREE.MeshStandardMaterial({
        color: fDef.color,
        emissive: effectiveIsDay ? 0x334155 : fDef.color,
        emissiveIntensity: effectiveIsDay ? 0.0 : 2.5,
        roughness: 0.2,
      });
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), lampMat);
      lamp.position.set(0, fDef.pos[1] - 0.05, 0);
      mastGroup.add(lamp);
      floodlightLampsRef.current.push(lamp);

      mastGroup.position.set(fDef.pos[0], 0, fDef.pos[2]);
      scene.add(mastGroup);
    });

    // 5. Environment, Gravel & Fence (45m x 35m)
    buildGroundAndFencing(scene);

    // 6. 33 kV (6m) & 11 kV (4.5m) Gantries & Overhead Bus Conductors
    buildSwitchyardStructures(scene);

    // 7. Equipment (PTR-1/2, Outdoor VCBs, Capacitor Banks, Station Tx, Small Control Room)
    buildElectricalEquipments(scene);

    // Selection ring
    const selGroup = new THREE.Group();
    const selRingGeom = new THREE.RingGeometry(1.7, 2.0, 32);
    selRingGeom.rotateX(-Math.PI / 2);
    const selRingMat = new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide });
    selGroup.add(new THREE.Mesh(selRingGeom, selRingMat));
    selGroup.visible = false;
    scene.add(selGroup);
    selectedMeshGroup.current = selGroup;

    // 8. Mouse & Touch Interaction
    const handlePointerDown = (e: MouseEvent) => {
      isInteracting.current = true;
      pointerStart.current = { x: e.clientX, y: e.clientY };
    };

    const handlePointerMove = (e: MouseEvent) => {
      if (isInteracting.current) {
        const dx = e.clientX - pointerStart.current.x;
        const dy = e.clientY - pointerStart.current.y;
        pointerStart.current = { x: e.clientX, y: e.clientY };
        spherical.current.theta -= dx * 0.006;
        spherical.current.phi = Math.max(0.12, Math.min(Math.PI / 2 - 0.05, spherical.current.phi - dy * 0.006));
        updateCameraPosition();
      } else {
        checkRaycast(e);
      }
    };

    const handlePointerUp = () => {
      isInteracting.current = false;
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      spherical.current.radius = Math.max(10, Math.min(75, spherical.current.radius + e.deltaY * 0.04));
      updateCameraPosition();
    };

    const handleClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, camera);
      const targets = Array.from(interactableObjects.current.keys());
      const intersects = raycaster.intersectObjects(targets, true);

      if (intersects.length > 0) {
        let cur: THREE.Object3D | null = intersects[0].object;
        while (cur && !interactableObjects.current.has(cur)) {
          cur = cur.parent;
        }
        if (cur) {
          const assetId = interactableObjects.current.get(cur);
          if (assetId) onSelectAsset(assetId);
        }
      }
    };

    const touchState = {
      isTracking: false,
      startX: 0,
      startY: 0,
      startTime: 0,
      lastX: 0,
      lastY: 0,
      initialDistance: 0,
      initialRadius: 44,
      isPinching: false,
      hasMoved: false,
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        const t = e.touches[0];
        touchState.isTracking = true;
        touchState.startX = t.clientX;
        touchState.startY = t.clientY;
        touchState.startTime = Date.now();
        touchState.lastX = t.clientX;
        touchState.lastY = t.clientY;
        touchState.initialDistance = 0;
        touchState.initialRadius = spherical.current.radius;
        touchState.isPinching = false;
        touchState.hasMoved = false;
      } else if (e.touches.length === 2) {
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        touchState.isPinching = true;
        touchState.initialDistance = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
        touchState.initialRadius = spherical.current.radius;
        touchState.lastX = (t1.clientX + t2.clientX) / 2;
        touchState.lastY = (t1.clientY + t2.clientY) / 2;
        touchState.hasMoved = true;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
      if (!touchState.isTracking && !touchState.isPinching) return;

      if (e.touches.length === 1 && !touchState.isPinching) {
        const t = e.touches[0];
        const dx = t.clientX - touchState.lastX;
        const dy = t.clientY - touchState.lastY;
        if (Math.hypot(t.clientX - touchState.startX, t.clientY - touchState.startY) > 8) {
          touchState.hasMoved = true;
        }
        touchState.lastX = t.clientX;
        touchState.lastY = t.clientY;
        spherical.current.theta -= dx * 0.007;
        spherical.current.phi = Math.max(0.12, Math.min(Math.PI / 2 - 0.05, spherical.current.phi - dy * 0.007));
        updateCameraPosition();
      } else if (e.touches.length === 2) {
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const currentDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
        const midX = (t1.clientX + t2.clientX) / 2;
        const midY = (t1.clientY + t2.clientY) / 2;

        if (touchState.initialDistance > 0 && currentDist > 0) {
          const ratio = touchState.initialDistance / currentDist;
          spherical.current.radius = Math.max(10, Math.min(75, touchState.initialRadius * ratio));
        }

        const panDx = midX - touchState.lastX;
        const panDy = midY - touchState.lastY;
        touchState.lastX = midX;
        touchState.lastY = midY;

        const forward = new THREE.Vector3().subVectors(targetLookAt.current, camera.position).normalize();
        forward.y = 0;
        const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
        targetLookAt.current.addScaledVector(right, -panDx * 0.05);
        targetLookAt.current.addScaledVector(forward, panDy * 0.05);
        updateCameraPosition();
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (e.touches.length === 0) {
        const elapsed = Date.now() - touchState.startTime;
        if (!touchState.hasMoved && elapsed < 300) {
          const rect = renderer.domElement.getBoundingClientRect();
          const mouse = new THREE.Vector2(
            ((touchState.startX - rect.left) / rect.width) * 2 - 1,
            -((touchState.startY - rect.top) / rect.height) * 2 + 1
          );
          const raycaster = new THREE.Raycaster();
          raycaster.setFromCamera(mouse, camera);
          const targets = Array.from(interactableObjects.current.keys());
          const intersects = raycaster.intersectObjects(targets, true);
          if (intersects.length > 0) {
            let cur: THREE.Object3D | null = intersects[0].object;
            while (cur && !interactableObjects.current.has(cur)) {
              cur = cur.parent;
            }
            if (cur) {
              const assetId = interactableObjects.current.get(cur);
              if (assetId) onSelectAsset(assetId);
            }
          }
        }
        touchState.isTracking = false;
        touchState.isPinching = false;
      } else if (e.touches.length === 1) {
        touchState.lastX = e.touches[0].clientX;
        touchState.lastY = e.touches[0].clientY;
        touchState.isPinching = false;
      }
    };

    const dom = renderer.domElement;
    dom.style.touchAction = 'none';
    dom.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('mousemove', handlePointerMove);
    window.addEventListener('mouseup', handlePointerUp);
    dom.addEventListener('wheel', handleWheel, { passive: false });
    dom.addEventListener('click', handleClick);
    dom.addEventListener('touchstart', handleTouchStart, { passive: false });
    dom.addEventListener('touchmove', handleTouchMove, { passive: false });
    dom.addEventListener('touchend', handleTouchEnd, { passive: false });
    dom.addEventListener('touchcancel', handleTouchEnd, { passive: false });

    const handleResize = () => {
      if (!mountRef.current) return;
      const w = mountRef.current.clientWidth || 800;
      const h = mountRef.current.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // 9. Animation loop
    let animId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const liveTel = telemetryRef.current;

      fanMeshes.current.forEach(({ txId, mesh }) => {
        const tx = liveTel.transformers[txId];
        if (tx && tx.energized && tx.coolingStage === 'ONAF') {
          mesh.rotation.x += delta * 10;
        }
      });

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      dom.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('mouseup', handlePointerUp);
      dom.removeEventListener('wheel', handleWheel);
      dom.removeEventListener('click', handleClick);
      dom.removeEventListener('touchstart', handleTouchStart);
      dom.removeEventListener('touchmove', handleTouchMove);
      dom.removeEventListener('touchend', handleTouchEnd);
      dom.removeEventListener('touchcancel', handleTouchEnd);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, []);

  // Update breaker indicator beacon colors live with telemetry
  useEffect(() => {
    breakerBeaconsRef.current.forEach((beacon, cbId) => {
      const state = telemetry.breakers[cbId]?.state || 'CLOSED';
      const color = state === 'CLOSED' ? 0xef4444 : 0x10b981;
      if (beacon.material instanceof THREE.MeshBasicMaterial) {
        beacon.material.color.setHex(color);
      }
    });
  }, [telemetry]);

  // Selection highlight
  useEffect(() => {
    if (!selectedMeshGroup.current) return;
    if (!selectedAssetId) {
      selectedMeshGroup.current.visible = false;
      return;
    }

    const asset = assets.find((a) => a.id === selectedAssetId);
    if (asset) {
      selectedMeshGroup.current.position.set(asset.position3D[0], 0.08, asset.position3D[2]);
      selectedMeshGroup.current.visible = true;
      targetLookAt.current.set(asset.position3D[0], 2.0, asset.position3D[2]);
      updateCameraPosition();
    }
  }, [selectedAssetId, assets]);

  // Reactive Day / Night lighting
  useEffect(() => {
    if (!sceneRef.current || !ambientLightRef.current || !dirLightRef.current || !hemiLightRef.current) return;
    const scene = sceneRef.current;
    const ambient = ambientLightRef.current;
    const hemi = hemiLightRef.current;
    const sun = dirLightRef.current;

    if (effectiveIsDay) {
      scene.background = new THREE.Color(0xdbeafe);
      if (scene.fog) {
        (scene.fog as THREE.FogExp2).color.set(0xdbeafe);
        (scene.fog as THREE.FogExp2).density = 0.0035;
      }
      ambient.color.set(0xffffff);
      ambient.intensity = 0.95;

      hemi.color.set(0xe0f2fe);
      hemi.groundColor.set(0x94a3b8);
      hemi.intensity = 0.85;

      sun.color.set(0xfffbeb);
      sun.intensity = 2.1;

      floodlightsRef.current.forEach((light) => {
        light.intensity = 0;
      });
      floodlightLampsRef.current.forEach((lamp) => {
        if (lamp.material instanceof THREE.MeshStandardMaterial) {
          lamp.material.emissive.set(0x334155);
          lamp.material.emissiveIntensity = 0.0;
        }
      });
    } else {
      scene.background = new THREE.Color(0x070d19);
      if (scene.fog) {
        (scene.fog as THREE.FogExp2).color.set(0x070d19);
        (scene.fog as THREE.FogExp2).density = 0.0075;
      }
      ambient.color.set(0x1e293b);
      ambient.intensity = 0.2;

      hemi.color.set(0x1e3a5f);
      hemi.groundColor.set(0x0f172a);
      hemi.intensity = 0.2;

      sun.color.set(0x93c5fd);
      sun.intensity = 0.25;

      // Physical floodlight units tuned for 45x35m yard (600-1200)
      floodlightsRef.current.forEach((light, i) => {
        light.intensity = i === 4 ? 780 : 620;
      });
      floodlightLampsRef.current.forEach((lamp, i) => {
        if (lamp.material instanceof THREE.MeshStandardMaterial) {
          lamp.material.emissive.set(i % 2 === 0 ? 0xfef3c7 : 0xe0f2fe);
          lamp.material.emissiveIntensity = 2.5;
        }
      });
    }
  }, [effectiveIsDay]);

  const checkRaycast = (e: MouseEvent) => {
    if (!rendererRef.current || !cameraRef.current) return;
    const rect = rendererRef.current.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, cameraRef.current);
    const targets = Array.from(interactableObjects.current.keys());
    const intersects = raycaster.intersectObjects(targets, true);

    if (intersects.length > 0) {
      let cur: THREE.Object3D | null = intersects[0].object;
      while (cur && !interactableObjects.current.has(cur)) {
        cur = cur.parent;
      }
      if (cur) {
        const id = interactableObjects.current.get(cur);
        const asset = assets.find((a) => a.id === id);
        setHoveredAsset(asset || null);
        return;
      }
    }
    setHoveredAsset(null);
  };

  const setCameraPreset = (preset: string) => {
    setActivePreset(preset);
    switch (preset) {
      case 'aerial':
        targetLookAt.current.set(0, 2, 0);
        spherical.current = { radius: 44, theta: Math.PI / 4, phi: Math.PI / 3.3 };
        break;
      case '33kv':
        targetLookAt.current.set(0, 3.2, -9.0);
        spherical.current = { radius: 24, theta: 0.25, phi: Math.PI / 3.4 };
        break;
      case 'transformers':
        targetLookAt.current.set(0, 2.2, -0.5);
        spherical.current = { radius: 22, theta: Math.PI / 3.2, phi: Math.PI / 3.1 };
        break;
      case '11kv':
        targetLookAt.current.set(0, 2.2, 8.5);
        spherical.current = { radius: 28, theta: Math.PI * 0.88, phi: Math.PI / 3.3 };
        break;
      case 'capacitors':
        targetLookAt.current.set(-12, 1.8, 4.0);
        spherical.current = { radius: 17, theta: -Math.PI / 3.2, phi: Math.PI / 3.2 };
        break;
      case 'control_room':
        targetLookAt.current.set(16.5, 1.8, -2.5);
        spherical.current = { radius: 16, theta: 2.1, phi: Math.PI / 3.3 };
        break;
    }
    updateCameraPosition();
  };

  // Compact 45 m x 35 m Ground, Light Grey Gravel & Perimeter Fence
  const buildGroundAndFencing = (scene: THREE.Scene) => {
    // Outer terrain surround
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 120),
      new THREE.MeshStandardMaterial({ color: 0xc2c8c0, roughness: 0.95, metalness: 0.0 })
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.02;
    outerGround.receiveShadow = true;
    scene.add(outerGround);

    // 45 m x 35 m Light Grey Crushed Gravel Switchyard Pad
    const gravelTex = createGravelTexture();
    const gravelYard = new THREE.Mesh(
      new THREE.PlaneGeometry(45, 35),
      new THREE.MeshStandardMaterial({
        map: gravelTex,
        color: 0xcbd5e1,
        roughness: 0.92,
        metalness: 0.05,
      })
    );
    gravelYard.rotation.x = -Math.PI / 2;
    gravelYard.receiveShadow = true;
    scene.add(gravelYard);

    // Concrete access pathway in front of transformers & control room
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(41, 2.4),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.015, 1.9);
    road.receiveShadow = true;
    scene.add(road);

    // Concrete Plinths for PTR-01 & PTR-02
    TRANSFORMER_CONFIGS.forEach((tx) => {
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 0.35, 3.8),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.75 })
      );
      plinth.position.set(tx.position3D[0], 0.175, tx.position3D[2]);
      plinth.receiveShadow = true;
      scene.add(plinth);
    });

    // Fire protection blast wall between PTR-01 and PTR-02
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 3.8, 5.2),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.75 })
    );
    wall.position.set(0, 1.9, -0.5);
    wall.castShadow = true;
    wall.receiveShadow = true;
    scene.add(wall);

    // Perimeter Fence (45 m x 35 m -> X: -22.5..+22.5, Z: -17.5..+17.5)
    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.35 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.4 });
    const halfX = 22.5;
    const halfZ = 17.5;
    const postH = 2.2;

    for (let x = -halfX; x <= halfX; x += 4.5) {
      [-halfZ, halfZ].forEach((z) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, postH, 8), fenceMat);
        post.position.set(x, postH / 2, z);
        post.castShadow = true;
        scene.add(post);
      });
    }
    for (let z = -halfZ + 3.5; z < halfZ; z += 3.5) {
      [-halfX, halfX].forEach((x) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, postH, 8), fenceMat);
        post.position.set(x, postH / 2, z);
        post.castShadow = true;
        scene.add(post);
      });
    }
    // Horizontal fence rails
    [0.8, 1.95].forEach((ry) => {
      [-halfZ, halfZ].forEach((z) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(45, 0.06, 0.06), railMat);
        rail.position.set(0, ry, z);
        scene.add(rail);
      });
      [-halfX, halfX].forEach((x) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 35), railMat);
        rail.position.set(x, ry, 0);
        scene.add(rail);
      });
    });
  };

  // 33 kV (6m) & 11 kV (4.5m) Steel Structures & Overhead Conductors
  const buildSwitchyardStructures = (scene: THREE.Scene) => {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.35 });

    const createPortalGantry = (
      xPositions: number[],
      z: number,
      height: number,
      beamSpan: number,
      beamCenterX = 0
    ) => {
      const group = new THREE.Group();
      xPositions.forEach((px) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.32, height, 0.32), steelMat);
        leg.position.set(px, height / 2, 0);
        leg.castShadow = true;
        group.add(leg);
      });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(beamSpan, 0.35, 0.35), steelMat);
      beam.position.set(beamCenterX, height - 0.2, 0);
      beam.castShadow = true;
      group.add(beam);
      group.position.set(0, 0, z);
      scene.add(group);
    };

    // 33 kV Gantries (~6 m high)
    createPortalGantry([-13, 0, 13], -14.0, 6.0, 27);
    createPortalGantry([-13, 0, 13], -8.5, 6.0, 27);

    // 11 kV Gantries (~4.5 m high)
    createPortalGantry([-18, -2], 7.0, 4.5, 17, -10);
    createPortalGantry([2, 18], 7.0, 4.5, 17, 10);
    createPortalGantry([-18, -4], 14.0, 4.5, 15, -11);
    createPortalGantry([4, 18], 14.0, 4.5, 15, 11);

    // 3-phase 33 kV Main Bus (BUS-33 at Z = -8.5, ~5.4m high)
    const bus33Mat = new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.4, roughness: 0.4 });
    [-0.5, 0, 0.5].forEach((dz) => {
      const busWire = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 26, 8), bus33Mat);
      busWire.rotation.z = Math.PI / 2;
      busWire.position.set(0, 5.4, -8.5 + dz);
      scene.add(busWire);
    });
    // Invisible click mesh for BUS-33
    const bus33Hit = new THREE.Mesh(
      new THREE.BoxGeometry(26, 1.0, 1.8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    bus33Hit.position.set(0, 5.4, -8.5);
    scene.add(bus33Hit);
    interactableObjects.current.set(bus33Hit, 'BUS-33');

    // 33 kV Incoming lines from North gantry (-14) to Main Bus (-8.5)
    INCOMER_CONFIGS.forEach((inc) => {
      [-0.5, 0, 0.5].forEach((dx) => {
        const drop = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 6.0, 8), bus33Mat);
        drop.rotation.x = Math.PI / 2;
        drop.position.set(inc.position3D[0] + dx, 5.4, -11.2);
        scene.add(drop);
      });
    });

    // 11 kV Split Bus (BUS-11A & BUS-11B at Z = 7.0, ~4.0m high)
    const bus11Mat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, metalness: 0.4, roughness: 0.4 });
    [
      { id: 'BUS-11A', cx: -10, len: 16 },
      { id: 'BUS-11B', cx: 10, len: 16 },
    ].forEach((sec) => {
      [-0.35, 0, 0.35].forEach((dz) => {
        const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, sec.len, 8), bus11Mat);
        wire.rotation.z = Math.PI / 2;
        wire.position.set(sec.cx, 4.0, 7.0 + dz);
        scene.add(wire);
      });
      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(sec.len, 1.0, 1.4),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.set(sec.cx, 4.0, 7.0);
      scene.add(hit);
      interactableObjects.current.set(hit, sec.id);
    });

    // 11 kV Outgoing feeder lines from bus (Z = 7.0) to takeoff gantry (Z = 14.0)
    FEEDER_CONFIGS.forEach((f) => {
      [-0.35, 0, 0.35].forEach((dx) => {
        const fWire = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 7.2, 8), bus11Mat);
        fWire.rotation.x = Math.PI / 2;
        fWire.position.set(f.position3D[0] + dx, 4.0, 10.6);
        scene.add(fWire);
      });
    });
  };

  // Build Electrical Equipments (PTR-01/02, VCBs, CAP-01/02, ST-01, Control Room)
  const buildElectricalEquipments = (scene: THREE.Scene) => {
    const tankMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.55 });
    const radMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.45 });
    const porcelainMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.3 });

    // 1. Two 8 MVA Power Transformers (PTR-01 & PTR-02)
    TRANSFORMER_CONFIGS.forEach((tx) => {
      const txGroup = new THREE.Group();

      // Main Tank
      const tank = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.3, 1.9), tankMat);
      tank.position.set(0, 1.5, 0);
      tank.castShadow = true;
      tank.receiveShadow = true;
      txGroup.add(tank);

      // Conservator Tank on top
      const cons = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 2.1, 20), tankMat);
      cons.rotation.z = Math.PI / 2;
      cons.position.set(0, 3.15, -0.45);
      cons.castShadow = true;
      txGroup.add(cons);

      // Conservator support brackets
      [-0.65, 0.65].forEach((bx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), radMat);
        leg.position.set(bx, 2.8, -0.45);
        txGroup.add(leg);
      });

      // Radiator Fin Banks (Left & Right) + ONAF Fans
      [-1.55, 1.55].forEach((rx) => {
        for (let f = -0.7; f <= 0.7; f += 0.28) {
          const fin = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.7, 0.08), radMat);
          fin.position.set(rx, 1.5, f);
          fin.castShadow = true;
          txGroup.add(fin);
        }

        const fanHousing = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.28, 0.1, 14),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6 })
        );
        fanHousing.rotation.z = Math.PI / 2;
        fanHousing.position.set(rx > 0 ? rx + 0.26 : rx - 0.26, 1.4, 0);
        txGroup.add(fanHousing);

        const fanBlade = new THREE.Mesh(
          new THREE.BoxGeometry(0.04, 0.44, 0.1),
          new THREE.MeshStandardMaterial({ color: 0x10b981 })
        );
        fanBlade.position.set(rx > 0 ? rx + 0.32 : rx - 0.32, 1.4, 0);
        txGroup.add(fanBlade);
        fanMeshes.current.push({ txId: tx.id, mesh: fanBlade });
      });

      // 33 kV HV Bushings (North side)
      [-0.65, 0, 0.65].forEach((bx) => {
        const bush = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.25, 12), porcelainMat);
        bush.position.set(bx, 3.25, -0.65);
        bush.rotation.x = -0.15;
        bush.castShadow = true;
        txGroup.add(bush);
      });

      // 11 kV LV Bushings (South side)
      [-0.55, 0, 0.55].forEach((bx) => {
        const bush = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.75, 12), porcelainMat);
        bush.position.set(bx, 3.0, 0.65);
        bush.rotation.x = 0.15;
        bush.castShadow = true;
        txGroup.add(bush);
      });

      txGroup.position.set(tx.position3D[0], 0, tx.position3D[2]);
      scene.add(txGroup);
      interactableObjects.current.set(txGroup, tx.id);
    });

    // 2. Outdoor Vacuum Circuit Breakers (33 kV & 11 kV)
    const vcbList: Array<{ id: string; pos: [number, number, number]; is33: boolean }> = [
      ...INCOMER_CONFIGS.map((i) => ({ id: i.id, pos: i.position3D, is33: true })),
      { id: 'CB-333', pos: [-8, 0, -5.5] as [number, number, number], is33: true },
      { id: 'CB-334', pos: [8, 0, -5.5] as [number, number, number], is33: true },
      { id: 'CB-111', pos: [-8, 0, 4.0] as [number, number, number], is33: false },
      { id: 'CB-112', pos: [8, 0, 4.0] as [number, number, number], is33: false },
      { id: BUS_COUPLER_CONFIG.id, pos: BUS_COUPLER_CONFIG.position3D, is33: false },
      ...FEEDER_CONFIGS.map((f) => ({ id: f.breakerId, pos: f.position3D, is33: false })),
    ];

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.4 });
    const kioskMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.5 });

    vcbList.forEach((cb) => {
      const cbGroup = new THREE.Group();
      const pedH = cb.is33 ? 1.4 : 1.1;
      const poleH = cb.is33 ? 1.65 : 1.05;
      const width = cb.is33 ? 1.8 : 1.4;
      const phaseOffset = cb.is33 ? 0.6 : 0.45;

      // Galvanized support frame
      const ped = new THREE.Mesh(new THREE.BoxGeometry(width, pedH, 0.5), frameMat);
      ped.position.set(0, pedH / 2, 0);
      ped.castShadow = true;
      cbGroup.add(ped);

      // Operating mechanism box
      const kiosk = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.6, 0.35), kioskMat);
      kiosk.position.set(0, pedH * 0.55, 0.35);
      kiosk.castShadow = true;
      cbGroup.add(kiosk);

      // 3 Vacuum interrupter poles (R, Y, B)
      [-phaseOffset, 0, phaseOffset].forEach((px) => {
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, 0.12, poleH, 12),
          porcelainMat
        );
        pole.position.set(px, pedH + poleH / 2, 0);
        pole.castShadow = true;
        cbGroup.add(pole);
      });

      // Live state beacon
      const state = telemetryRef.current.breakers[cb.id]?.state || 'CLOSED';
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 12, 12),
        new THREE.MeshBasicMaterial({ color: state === 'CLOSED' ? 0xef4444 : 0x10b981 })
      );
      beacon.position.set(0, pedH + poleH + 0.2, 0);
      cbGroup.add(beacon);
      breakerBeaconsRef.current.set(cb.id, beacon);

      cbGroup.position.set(cb.pos[0], cb.pos[1], cb.pos[2]);
      scene.add(cbGroup);
      interactableObjects.current.set(cbGroup, cb.id);
    });

    // 3. Two 1 MVAR Capacitor Banks (CAP-01 & CAP-02)
    const capRackMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.35 });
    const capCanMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35, metalness: 0.3 });

    CAPACITOR_CONFIGS.forEach((cap) => {
      const capGroup = new THREE.Group();

      const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 2.0), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
      base.position.set(0, 0.1, 0);
      capGroup.add(base);

      // Rack legs
      [-1.0, 1.0].forEach((lx) => {
        [-0.7, 0.7].forEach((lz) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.2, 0.1), capRackMat);
          leg.position.set(lx, 0.7, lz);
          leg.castShadow = true;
          capGroup.add(leg);
        });
      });

      const tray = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 1.6), capRackMat);
      tray.position.set(0, 1.25, 0);
      capGroup.add(tray);

      // Capacitor cans
      [-0.7, 0, 0.7].forEach((cx) => {
        [-0.4, 0.4].forEach((cz) => {
          const can = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.75, 0.3), capCanMat);
          can.position.set(cx, 1.68, cz);
          can.castShadow = true;
          capGroup.add(can);
        });
      });

      capGroup.position.set(cap.position3D[0], 0, cap.position3D[2]);
      scene.add(capGroup);
      interactableObjects.current.set(capGroup, cap.id);
    });

    // 4. 100 kVA Station Auxiliary Transformer (ST-01)
    const stGroup = new THREE.Group();
    const stPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.25, 1.4), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
    stPlinth.position.set(0, 0.125, 0);
    stGroup.add(stPlinth);

    const stTank = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.9), tankMat);
    stTank.position.set(0, 0.8, 0);
    stTank.castShadow = true;
    stGroup.add(stTank);

    [-0.3, 0, 0.3].forEach((bx) => {
      const bush = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.45, 10), porcelainMat);
      bush.position.set(bx, 1.55, 0);
      stGroup.add(bush);
    });

    stGroup.position.set(
      STATION_TRANSFORMER_CONFIG.position3D[0],
      0,
      STATION_TRANSFORMER_CONFIG.position3D[2]
    );
    scene.add(stGroup);
    interactableObjects.current.set(stGroup, STATION_TRANSFORMER_CONFIG.id);

    // 5. Small Unmanned Control & Relay Room (5.5m x 3.2m x 4.2m)
    const crbGroup = new THREE.Group();
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.75 });
    const crbBody = new THREE.Mesh(new THREE.BoxGeometry(5.5, 3.2, 4.2), wallMat);
    crbBody.position.set(0, 1.6, 0);
    crbBody.castShadow = true;
    crbBody.receiveShadow = true;
    crbGroup.add(crbBody);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(6.0, 0.28, 4.7),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 })
    );
    roof.position.set(0, 3.34, 0);
    roof.castShadow = true;
    crbGroup.add(roof);

    // Door & windows
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 2.1, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.4 })
    );
    door.position.set(-1.2, 1.05, 2.12);
    crbGroup.add(door);

    const win = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.9, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2, metalness: 0.3 })
    );
    win.position.set(1.1, 1.7, 2.12);
    crbGroup.add(win);

    crbGroup.position.set(16.5, 0, -2.5);
    scene.add(crbGroup);
  };

  const cameraPresets = [
    { id: 'aerial', label: 'Overview Aerial' },
    { id: '33kv', label: '33 kV Yard' },
    { id: 'transformers', label: 'PTR 1 & 2' },
    { id: '11kv', label: '11 kV Yard' },
    { id: 'capacitors', label: 'Capacitors' },
    { id: 'control_room', label: 'Control Room' },
  ];

  return (
    <div className="relative w-full h-full bg-slate-950 overflow-hidden select-none" style={{ touchAction: 'none' }}>
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        style={{ touchAction: 'none' }}
      />

      {/* MOBILE TOP CONTROLS PILL */}
      <div className="md:hidden absolute top-3 left-3 right-3 flex items-center justify-between gap-2 z-20 pointer-events-none">
        <div className="bg-slate-900/95 backdrop-blur border border-slate-800 rounded-lg px-3 py-2 text-xs text-white flex items-center gap-2 pointer-events-auto shadow-xl">
          <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
          <span className="font-mono text-[11px] font-semibold">{activePreset.toUpperCase()}</span>
          <span className="text-slate-500">·</span>
          <span className="text-[11px] font-mono text-cyan-300">
            {lightMode === 'DAY' ? '☀️ Day' : lightMode === 'NIGHT' ? '🌙 Night' : `🕒 ${autoIsDay ? 'Day' : 'Night'}`}
          </span>
        </div>

        <button
          onClick={() => setMobileControlsOpen(!mobileControlsOpen)}
          className="min-h-[44px] px-3.5 py-2 rounded-lg bg-slate-900/95 backdrop-blur border border-slate-700 text-white font-medium text-xs flex items-center gap-2 shadow-2xl pointer-events-auto active:scale-95 transition-transform"
          aria-label="Toggle camera presets and lighting controls"
        >
          <SlidersHorizontal className="w-4 h-4 text-cyan-400" />
          <span>Views &amp; Lights</span>
          {mobileControlsOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </button>
      </div>

      {/* MOBILE SLIDE-DOWN DRAWER */}
      {mobileControlsOpen && (
        <div className="md:hidden absolute top-16 left-3 right-3 bg-slate-900/98 backdrop-blur-md border border-slate-700/90 rounded-xl p-4 shadow-2xl z-30 space-y-4">
          <div>
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5 text-cyan-400" /> Camera Presets
            </div>
            <div className="grid grid-cols-2 gap-2">
              {cameraPresets.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => {
                    setCameraPreset(preset.id);
                    setMobileControlsOpen(false);
                  }}
                  className={`min-h-[44px] px-3 py-2 rounded-lg text-xs font-medium text-left transition-colors flex items-center justify-between ${
                    activePreset === preset.id
                      ? 'bg-emerald-600 text-white shadow font-semibold'
                      : 'bg-slate-950 border border-slate-800 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <span>{preset.label}</span>
                  {activePreset === preset.id && <span className="w-2 h-2 rounded-full bg-white"></span>}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-800 pt-3">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Sun className="w-3.5 h-3.5 text-amber-400" /> Yard Lighting Mode
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => setLightMode('AUTO')}
                className={`min-h-[44px] px-2 py-2 rounded-lg text-xs font-medium flex flex-col items-center justify-center gap-1 transition-colors ${
                  lightMode === 'AUTO'
                    ? 'bg-cyan-600 text-white shadow font-semibold'
                    : 'bg-slate-950 border border-slate-800 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Clock className="w-4 h-4 text-cyan-300" />
                <span>Auto ({autoIsDay ? 'Day' : 'Night'})</span>
              </button>
              <button
                onClick={() => setLightMode('DAY')}
                className={`min-h-[44px] px-2 py-2 rounded-lg text-xs font-medium flex flex-col items-center justify-center gap-1 transition-colors ${
                  lightMode === 'DAY'
                    ? 'bg-amber-600 text-white shadow font-semibold'
                    : 'bg-slate-950 border border-slate-800 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Sun className="w-4 h-4 text-amber-300" />
                <span>Day Mode</span>
              </button>
              <button
                onClick={() => setLightMode('NIGHT')}
                className={`min-h-[44px] px-2 py-2 rounded-lg text-xs font-medium flex flex-col items-center justify-center gap-1 transition-colors ${
                  lightMode === 'NIGHT'
                    ? 'bg-indigo-600 text-white shadow font-semibold'
                    : 'bg-slate-950 border border-slate-800 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Moon className="w-4 h-4 text-indigo-300" />
                <span>Night Mode</span>
              </button>
            </div>
          </div>

          <button
            onClick={() => setMobileControlsOpen(false)}
            className="w-full min-h-[44px] py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold"
          >
            Close Controls
          </button>
        </div>
      )}

      {/* DESKTOP FLOATING CAMERA PRESETS */}
      <div className="hidden md:flex flex-wrap absolute top-3 left-3 bg-slate-900/90 backdrop-blur border border-slate-800 rounded-lg p-2 items-center gap-1.5 shadow-xl z-10 text-xs max-w-[60%]">
        <div className="flex items-center gap-1.5 px-2 py-1 text-slate-300 font-medium">
          <Camera className="w-3.5 h-3.5 text-cyan-400" />
          <span>Views:</span>
        </div>

        {cameraPresets.map((preset) => (
          <button
            key={preset.id}
            onClick={() => setCameraPreset(preset.id)}
            className={`min-h-[34px] px-2.5 py-1 rounded transition-colors text-xs font-medium ${
              activePreset === preset.id
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* DESKTOP FLOATING LIGHTING MODE */}
      <div className="hidden md:flex absolute top-3 right-3 bg-slate-900/90 backdrop-blur border border-slate-800 rounded-lg p-2 items-center gap-2 shadow-xl z-10 text-xs">
        <div className="flex items-center gap-1.5 px-2 py-1 text-slate-300 font-medium">
          <span className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">Lighting:</span>
          {lightMode === 'AUTO' && (
            <span className="flex items-center gap-1 text-cyan-300 font-mono text-[11px]">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              <span>Auto ({autoIsDay ? 'Day' : 'Night'})</span>
            </span>
          )}
          {lightMode === 'DAY' && (
            <span className="flex items-center gap-1 text-amber-300 font-mono text-[11px]">
              <Sun className="w-3.5 h-3.5 text-amber-400" />
              <span>Day</span>
            </span>
          )}
          {lightMode === 'NIGHT' && (
            <span className="flex items-center gap-1 text-indigo-300 font-mono text-[11px]">
              <Moon className="w-3.5 h-3.5 text-indigo-400" />
              <span>Night</span>
            </span>
          )}
        </div>

        <div className="flex items-center bg-slate-950 border border-slate-800 rounded-md p-0.5 min-h-[36px]">
          <button
            onClick={() => setLightMode('AUTO')}
            className={`min-h-[32px] px-2.5 py-1 rounded transition-colors text-xs font-medium flex items-center gap-1.5 ${
              lightMode === 'AUTO'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Auto</span>
          </button>
          <button
            onClick={() => setLightMode('DAY')}
            className={`min-h-[32px] px-2.5 py-1 rounded transition-colors text-xs font-medium flex items-center gap-1.5 ${
              lightMode === 'DAY'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Day</span>
          </button>
          <button
            onClick={() => setLightMode('NIGHT')}
            className={`min-h-[32px] px-2.5 py-1 rounded transition-colors text-xs font-medium flex items-center gap-1.5 ${
              lightMode === 'NIGHT'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            <span>Night</span>
          </button>
        </div>
      </div>

      {/* Hover Info Tooltip */}
      {hoveredAsset && (
        <div className="absolute top-16 md:top-16 left-3 right-3 sm:right-auto bg-slate-900/95 border border-emerald-500/50 rounded-lg p-3 shadow-2xl z-10 sm:max-w-xs text-xs pointer-events-none">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-1.5 mb-1.5">
            <span className="font-bold text-white font-mono">{hoveredAsset.id}</span>
            <span className="text-[10px] text-emerald-400 font-mono">TAP TO INSPECT</span>
          </div>
          <div className="text-slate-300 font-medium text-xs mb-1">{hoveredAsset.name}</div>
          <div className="text-[11px] text-slate-400">{hoveredAsset.bayName}</div>
          {hoveredAsset.type === 'POWER_TRANSFORMER' && telemetry.transformers[hoveredAsset.id] && (
            <div className="mt-2 grid grid-cols-2 gap-1 text-[11px] font-mono text-cyan-300 bg-slate-950 p-1.5 rounded">
              <div>Load: {telemetry.transformers[hoveredAsset.id].activePowerMW.toFixed(1)} MW</div>
              <div>WTI: {telemetry.transformers[hoveredAsset.id].windingHotSpotTempC.toFixed(1)}°C</div>
            </div>
          )}
          {hoveredAsset.type === 'CIRCUIT_BREAKER' && telemetry.breakers[hoveredAsset.id] && (
            <div className="mt-2 grid grid-cols-2 gap-1 text-[11px] font-mono bg-slate-950 p-1.5 rounded">
              <div
                className={
                  telemetry.breakers[hoveredAsset.id].state === 'CLOSED' ? 'text-rose-400' : 'text-emerald-400'
                }
              >
                State: {telemetry.breakers[hoveredAsset.id].state}
              </div>
              <div className="text-slate-300">
                Wear: {telemetry.breakers[hoveredAsset.id].contactWearPercent.toFixed(1)}%
              </div>
            </div>
          )}
          {hoveredAsset.type === 'CAPACITOR_BANK' && telemetry.capacitors[hoveredAsset.id] && (
            <div className="mt-2 grid grid-cols-2 gap-1 text-[11px] font-mono bg-slate-950 p-1.5 rounded">
              <div className="text-cyan-300">
                {telemetry.capacitors[hoveredAsset.id].reactivePowerMVAR.toFixed(2)} MVAR
              </div>
              <div className="text-slate-300">
                {telemetry.capacitors[hoveredAsset.id].currentA.toFixed(1)} A
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bottom Navigation Hint */}
      <div className="absolute bottom-3 left-3 sm:left-auto right-3 bg-slate-900/90 border border-slate-800 rounded-lg px-3 py-2 text-[11px] text-slate-300 font-mono flex items-center gap-2 pointer-events-none shadow-lg">
        <Compass className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
        <span className="hidden sm:inline">45 m × 35 m Yard · Drag to orbit · Scroll to zoom · Click asset to inspect</span>
        <span className="sm:hidden">1-finger orbit · 2-finger pinch zoom · Tap asset to inspect</span>
      </div>
    </div>
  );
};
