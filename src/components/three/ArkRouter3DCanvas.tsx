import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { createRouterTextureBundle } from './arkRouterTextures';
import { buildArkRouterModel, RouterFinishId } from './arkRouterModel';

export type CameraPresetId = 'hero' | 'front' | 'rear' | 'top';
export type StudioBackdropId = 'obsidian' | 'gallery';

export interface InspectedRouterPart {
  partId: string;
  partTitle: string;
  partSpec: string;
}

interface ArkRouter3DCanvasProps {
  finish: RouterFinishId;
  explodeTarget: number;
  cameraPreset: CameraPresetId;
  presetTrigger: number;
  autoRotate: boolean;
  backdrop: StudioBackdropId;
  selectedPartId: string | null;
  onSelectPart: (part: InspectedRouterPart | null) => void;
  onContextLostChange?: (lost: boolean) => void;
}

const CAMERA_PRESETS: Record<
  CameraPresetId,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  hero: { pos: [2.25, 1.48, 2.55], target: [0, 0.44, -0.05] },
  front: { pos: [0.0, 0.72, 3.05], target: [0, 0.42, 0] },
  rear: { pos: [0.55, 0.85, -3.05], target: [0, 0.35, -0.2] },
  top: { pos: [0.0, 3.15, 0.95], target: [0, 0.25, -0.05] },
};

// Pre-allocated math helpers at module scope (zero GC inside animation/render loops)
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();
const _presetPos = new THREE.Vector3();
const _presetTarget = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  const probeCanvas = document.createElement('canvas');
  const gl = probeCanvas.getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export const ArkRouter3DCanvas: React.FC<ArkRouter3DCanvasProps> = ({
  finish,
  explodeTarget,
  cameraPreset,
  presetTrigger,
  autoRotate,
  backdrop,
  selectedPartId,
  onSelectPart,
  onContextLostChange,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Store reactive state & callbacks in refs so Three.js scene mounts strictly ONCE
  const callbacksRef = useRef({ onSelectPart, onContextLostChange });
  callbacksRef.current = { onSelectPart, onContextLostChange };

  const sceneApiRef = useRef<{
    setFinish: (f: RouterFinishId) => void;
    setExplode: (val: number) => void;
    setCameraPreset: (preset: CameraPresetId) => void;
    setAutoRotate: (enabled: boolean) => void;
    setBackdrop: (mode: StudioBackdropId) => void;
    setHighlightPart: (partId: string | null) => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 560;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.outline = 'none';

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialBgHex = backdrop === 'obsidian' ? 0x0d0e11 : 0xefeff2;
    scene.background = new THREE.Color(initialBgHex);
    scene.fog = new THREE.FogExp2(initialBgHex, 0.055);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(...CAMERA_PRESETS.hero.pos);

    // Mandatory studio environment map via PMREMGenerator on EVERY device
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 3-Point Warm/Cool Studio Lighting Rig (same intensities on all devices)
    const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.25);
    keyLight.position.set(3.4, 4.8, 3.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 16;
    const d = 2.8;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const hemiFill = new THREE.HemisphereLight(0xd9e6ff, 0x2a241f, 0.85);
    hemiFill.position.set(0, 6, 0);
    scene.add(hemiFill);

    const rimLight = new THREE.DirectionalLight(0xdce8ff, 1.45);
    rimLight.position.set(-3.2, 3.0, -3.4);
    scene.add(rimLight);

    const softboxes: THREE.RectAreaLight[] = [];
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const leftSoftbox = new THREE.RectAreaLight(0xffffff, 3.2, 2.6, 3.0);
      leftSoftbox.position.set(-2.9, 1.8, 1.6);
      leftSoftbox.lookAt(0, 0.9, 0);
      scene.add(leftSoftbox);
      softboxes.push(leftSoftbox);

      const rightSoftbox = new THREE.RectAreaLight(0xfff8ef, 2.4, 2.2, 2.8);
      rightSoftbox.position.set(3.1, 1.4, 1.2);
      rightSoftbox.lookAt(0, 0.9, 0);
      scene.add(rightSoftbox);
      softboxes.push(rightSoftbox);
    }

    // Procedural textures & 12-Part Hardware Model
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const textures = createRouterTextureBundle(maxAnisotropy);
    const routerAssembly = buildArkRouterModel(textures, isSoftwareGl);
    scene.add(routerAssembly.root);

    // Subtle matte studio sweep stage floor & soft radial contact shadow plane
    const floorGeo = new THREE.CircleGeometry(14, 64);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: initialBgHex,
      roughness: 0.92,
      metalness: 0.04,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -0.001;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const contactGeo = new THREE.PlaneGeometry(3.8, 2.35);
    contactGeo.rotateX(-Math.PI / 2);
    const contactMat = new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: backdrop === 'obsidian' ? 0.72 : 0.44,
      depthWrite: false,
    });
    const contactPlane = new THREE.Mesh(contactGeo, contactMat);
    contactPlane.position.y = 0.002;
    scene.add(contactPlane);

    // OrbitControls with damped interaction (disabled on software WebGL per Three.js skill)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.hero.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.65;
    controls.maxDistance = 6.2;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.enablePan = false;
    controls.autoRotate = !isSoftwareGl && autoRotate;
    controls.autoRotateSpeed = 0.85;
    controls.update();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Mutable animation targets & coalesced on-demand renderer
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    let currentExplode = explodeTarget;
    let targetExplode = explodeTarget;
    let transitionActive = false;
    let autoRotateState = autoRotate;

    const handleControlStart = () => {
      transitionActive = false; // never fight manual drag
    };
    const handleControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('change', handleControlChange);

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;

        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        let needsMoreFrames = false;

        // Smoothly damp exploded view layer separation
        if (Math.abs(currentExplode - targetExplode) > 0.0008) {
          currentExplode = THREE.MathUtils.damp(currentExplode, targetExplode, 7.5, dt || 0.016);
          routerAssembly.setExplodeFactor(currentExplode);
          needsMoreFrames = true;
        } else if (currentExplode !== targetExplode) {
          currentExplode = targetExplode;
          routerAssembly.setExplodeFactor(currentExplode);
        }

        // Smoothly damp camera preset transitions
        if (transitionActive) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _presetPos.x, 6.2, dt || 0.016);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _presetPos.y, 6.2, dt || 0.016);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _presetPos.z, 6.2, dt || 0.016);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _presetTarget.x, 6.2, dt || 0.016);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _presetTarget.y, 6.2, dt || 0.016);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _presetTarget.z, 6.2, dt || 0.016);

          const distLeft =
            camera.position.distanceTo(_presetPos) + controls.target.distanceTo(_presetTarget);
          if (distLeft < 0.012) {
            camera.position.copy(_presetPos);
            controls.target.copy(_presetTarget);
            transitionActive = false;
          } else {
            needsMoreFrames = true;
          }
        }

        const controlsMoved = controls.update();
        if (controlsMoved || (!isSoftwareGl && autoRotateState)) {
          needsMoreFrames = true;
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (disposed) return;
          if (renderDirty || needsMoreFrames) {
            requestRender();
          }
        };

        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    }

    // Raycasting on dedicated layer 1 (throttled pointermove + clean click inspect)
    _raycaster.layers.set(1);
    let lastHoverCheck = 0;
    let pointerDownPos = { x: 0, y: 0 };

    const updatePointerNdc = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      const movedDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (movedDist > 6) return; // ignore orbit drags

      updatePointerNdc(e);
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(routerAssembly.interactableMeshes, false);

      if (hits.length > 0) {
        const { partId, partTitle, partSpec } = hits[0].object.userData as InspectedRouterPart;
        if (partId) {
          callbacksRef.current.onSelectPart({ partId, partTitle, partSpec });
          requestRender();
          return;
        }
      }
      callbacksRef.current.onSelectPart(null);
      requestRender();
    };

    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 55) return;
      lastHoverCheck = now;

      updatePointerNdc(e);
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(routerAssembly.interactableMeshes, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);

    // WebGL context safety listeners
    const onLost = (e: Event) => {
      e.preventDefault();
      callbacksRef.current.onContextLostChange?.(true);
    };
    const onRestored = () => {
      callbacksRef.current.onContextLostChange?.(false);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    // ResizeObserver handles both container resize & expand-to-viewport toggles
    const resizeObserver = new ResizeObserver((entries) => {
      if (disposed || !entries.length) return;
      const rect = entries[0].contentRect;
      if (rect.width <= 0 || rect.height <= 0) return;
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height);
      requestRender();
    });
    resizeObserver.observe(container);

    // Expose imperative bridge to props
    sceneApiRef.current = {
      setFinish: (f) => {
        routerAssembly.applyFinish(f);
        requestRender();
      },
      setExplode: (val) => {
        targetExplode = THREE.MathUtils.clamp(val, 0, 1);
        requestRender();
      },
      setCameraPreset: (preset) => {
        const spec = CAMERA_PRESETS[preset];
        _presetPos.set(...spec.pos);
        _presetTarget.set(...spec.target);
        transitionActive = true;
        requestRender();
      },
      setAutoRotate: (enabled) => {
        autoRotateState = enabled;
        controls.autoRotate = !isSoftwareGl && enabled;
        requestRender();
      },
      setBackdrop: (mode) => {
        const bgHex = mode === 'obsidian' ? 0x0d0e11 : 0xefeff2;
        (scene.background as THREE.Color).setHex(bgHex);
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.setHex(bgHex);
        }
        floorMat.color.setHex(bgHex);
        contactMat.opacity = mode === 'obsidian' ? 0.72 : 0.42;
        requestRender();
      },
      setHighlightPart: (partId) => {
        routerAssembly.highlightPart(partId);
        requestRender();
      },
    };

    // Initial render
    routerAssembly.applyFinish(finish);
    routerAssembly.setExplodeFactor(explodeTarget);
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('change', handleControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);

      routerAssembly.dispose();
      textures.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      contactGeo.dispose();
      contactMat.dispose();
      envTarget.dispose();
      softboxes.forEach((sb) => sb.dispose?.());

      sceneApiRef.current = null;
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // Mount WebGL context strictly once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Forward reactive prop updates without touching the WebGLRenderer lifecycle
  useEffect(() => {
    sceneApiRef.current?.setFinish(finish);
  }, [finish]);

  useEffect(() => {
    sceneApiRef.current?.setExplode(explodeTarget);
  }, [explodeTarget]);

  useEffect(() => {
    sceneApiRef.current?.setCameraPreset(cameraPreset);
  }, [cameraPreset, presetTrigger]);

  useEffect(() => {
    sceneApiRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate]);

  useEffect(() => {
    sceneApiRef.current?.setBackdrop(backdrop);
  }, [backdrop]);

  useEffect(() => {
    sceneApiRef.current?.setHighlightPart(selectedPartId);
  }, [selectedPartId]);

  return <div ref={mountRef} className="w-full h-full select-none" />;
};
