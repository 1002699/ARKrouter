import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RouterTextureBundle } from './arkRouterTextures';

export type RouterFinishId = 'obsidian' | 'titanium' | 'alabaster';

export interface RouterFinishSpec {
  id: RouterFinishId;
  label: string;
  swatchHex: string;
  shellColor: number;
  shellRoughness: number;
  shellMetalness: number;
  shellClearcoat: number;
  trimColor: number;
  trimRoughness: number;
  louverColor: number;
  antennaColor: number;
}

export const ROUTER_FINISHES: Record<RouterFinishId, RouterFinishSpec> = {
  obsidian: {
    id: 'obsidian',
    label: 'Obsidian Anodized',
    swatchHex: '#181A1F',
    shellColor: 0x1b1d23,
    shellRoughness: 0.3,
    shellMetalness: 0.86,
    shellClearcoat: 0.16,
    trimColor: 0xc9ab75,
    trimRoughness: 0.16,
    louverColor: 0x252830,
    antennaColor: 0x17191e,
  },
  titanium: {
    id: 'titanium',
    label: 'Raw Indian Titanium',
    swatchHex: '#9A9EA6',
    shellColor: 0xa7acb5,
    shellRoughness: 0.24,
    shellMetalness: 0.94,
    shellClearcoat: 0.1,
    trimColor: 0x22252b,
    trimRoughness: 0.22,
    louverColor: 0x3b3f47,
    antennaColor: 0x6f757f,
  },
  alabaster: {
    id: 'alabaster',
    label: 'Ceramic Alabaster',
    swatchHex: '#E5E4DF',
    shellColor: 0xe6e4de,
    shellRoughness: 0.34,
    shellMetalness: 0.1,
    shellClearcoat: 0.52,
    trimColor: 0xb99b68,
    trimRoughness: 0.18,
    louverColor: 0x383a3f,
    antennaColor: 0xd9d7d0,
  },
};

export interface RouterPartMeta {
  partId: string;
  partTitle: string;
  partSpec: string;
  restPos: THREE.Vector3;
  explodeOffset: THREE.Vector3;
  group: THREE.Group;
}

export interface ArkRouterAssembly {
  root: THREE.Group;
  parts: RouterPartMeta[];
  interactableMeshes: THREE.Object3D[];
  applyFinish: (finish: RouterFinishId) => void;
  setExplodeFactor: (factor: number) => void;
  highlightPart: (partId: string | null) => void;
  dispose: () => void;
}

/**
 * Faceted stealth hexagon/trapezoid router footprint in XZ plane (after rotateX(-PI/2)).
 * Width = ~2.42, Depth = ~1.26. Front is +Z, Rear is -Z.
 */
function createStealthChassisShape(scaleX = 1, scaleY = 1): THREE.Shape {
  const s = new THREE.Shape();
  const hw = 1.21 * scaleX;
  const fw = 0.88 * scaleX;
  const rw = 1.04 * scaleX;
  const fz = 0.61 * scaleY; // front edge (maps to +Z when rotatedX(-PI/2) if y -> -z; careful: check Y sign!)
  const rz = -0.61 * scaleY;

  // Note: ExtrudeGeometry along +Z rotatedX(-PI/2) transforms shape (x, y) -> (x, extrusionZ, -y).
  // So shape y < 0 maps to +Z (Front), and shape y > 0 maps to -Z (Rear)!
  s.moveTo(-fw, -fz); // Front-Left
  s.lineTo(fw, -fz); // Front-Right
  s.lineTo(hw, -0.08 * scaleY); // Right shoulder front
  s.lineTo(hw, 0.24 * scaleY); // Right shoulder rear
  s.lineTo(rw, -rz); // Rear-Right
  s.lineTo(-rw, -rz); // Rear-Left
  s.lineTo(-hw, 0.24 * scaleY); // Left shoulder rear
  s.lineTo(-hw, -0.08 * scaleY); // Left shoulder front
  s.closePath();
  return s;
}

function createInnerTrayCutoutShape(): THREE.Path {
  const p = new THREE.Path();
  p.moveTo(-0.78, -0.49);
  p.lineTo(0.78, -0.49);
  p.lineTo(1.06, -0.06);
  p.lineTo(1.06, 0.2);
  p.lineTo(0.92, 0.49);
  p.lineTo(-0.92, 0.49);
  p.lineTo(-1.06, 0.2);
  p.lineTo(-1.06, -0.06);
  p.closePath();
  return p;
}

function createVentSlotCutout(): THREE.Path {
  const p = new THREE.Path();
  // Opening along rear-center top deck for cooling louvers
  p.moveTo(-0.76, 0.04);
  p.lineTo(0.76, 0.04);
  p.lineTo(0.84, 0.44);
  p.lineTo(-0.84, 0.44);
  p.closePath();
  return p;
}

function prepareIndexedGeometry(rawGeo: THREE.BufferGeometry): THREE.BufferGeometry {
  const indexed = mergeVertices(rawGeo, 1e-4);
  if (indexed !== rawGeo) {
    rawGeo.dispose();
  }
  indexed.computeVertexNormals();
  if (indexed.attributes.uv && indexed.attributes.normal) {
    indexed.computeTangents();
  }
  return indexed;
}

export function buildArkRouterModel(
  textures: RouterTextureBundle,
  isSoftwareGl: boolean,
): ArkRouterAssembly {
  const root = new THREE.Group();
  root.name = 'ark_nexus_router';

  const parts: RouterPartMeta[] = [];
  const interactableMeshes: THREE.Object3D[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const initFinish = ROUTER_FINISHES.obsidian;

  // PBR Material Library
  const elastomerFootMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x111215,
      roughness: 0.9,
      metalness: 0.04,
    }),
  );

  const shellMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: initFinish.shellColor,
      roughness: initFinish.shellRoughness,
      metalness: initFinish.shellMetalness,
      anisotropy: 0.72,
      anisotropyRotation: 0,
      clearcoat: initFinish.shellClearcoat,
      clearcoatRoughness: 0.24,
      bumpMap: textures.brushedBump,
      bumpScale: 0.0022,
      roughnessMap: textures.brushedRoughness,
    }),
  );

  const antennaMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: initFinish.antennaColor,
      roughness: 0.36,
      metalness: 0.65,
      clearcoat: 0.2,
      bumpMap: textures.brushedBump,
      bumpScale: 0.0015,
    }),
  );

  const trimCollarMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: initFinish.trimColor,
      roughness: initFinish.trimRoughness,
      metalness: 0.96,
      anisotropy: 0.85,
      clearcoat: 0.4,
      clearcoatRoughness: 0.1,
    }),
  );

  const louverMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: initFinish.louverColor,
      roughness: 0.56,
      metalness: 0.75,
    }),
  );

  const copperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcc7648,
      roughness: 0.18,
      metalness: 0.96,
    }),
  );

  const darkRecessMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x07080a,
      roughness: 0.92,
      metalness: 0.05,
    }),
  );

  const nickelShieldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9fa6b0,
      roughness: 0.22,
      metalness: 0.92,
    }),
  );

  const pcbaMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.pcbaAlbedo,
      roughnessMap: textures.pcbaRoughness,
      roughness: 0.74,
      metalness: 0.26,
    }),
  );

  const emblemPlateMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.topEmblemPlate,
      roughness: 0.32,
      metalness: 0.62,
    }),
  );

  const rearLabelMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.rearIoLabels,
      roughness: 0.68,
      metalness: 0.35,
    }),
  );

  const frontOledMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.frontTelemetryStrip,
      emissiveMap: textures.frontTelemetryStrip,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 1.05,
      roughness: 0.15,
      metalness: 0.05,
    }),
  );

  const sapphireGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdbe6f2,
      metalness: 0,
      roughness: 0.04,
      transmission: isSoftwareGl ? 0 : 0.88,
      transparent: true,
      opacity: isSoftwareGl ? 0.28 : 1,
      ior: 1.77,
      thickness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      depthWrite: false,
      envMapIntensity: 1.3,
    }),
  );

  const greenLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: new THREE.Color(0x10b981),
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),
  );

  const amberLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: new THREE.Color(0xf59e0b),
      emissiveIntensity: 1.3,
      roughness: 0.2,
    }),
  );

  const killSwitchMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc2413b,
      roughness: 0.38,
      metalness: 0.4,
    }),
  );

  const registerPart = (
    partId: string,
    partTitle: string,
    partSpec: string,
    restPos: THREE.Vector3,
    explodeOffset: THREE.Vector3,
    buildFn: (group: THREE.Group) => void,
  ) => {
    const group = new THREE.Group();
    group.name = partId;
    group.position.copy(restPos);
    group.userData = { partId, partTitle, partSpec };
    buildFn(group);

    group.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.layers.enable(1);
        mesh.userData.partId = partId;
        mesh.userData.partTitle = partTitle;
        mesh.userData.partSpec = partSpec;
        interactableMeshes.push(mesh);
      }
    });

    root.add(group);
    parts.push({
      partId,
      partTitle,
      partSpec,
      restPos: restPos.clone(),
      explodeOffset,
      group,
    });
  };

  // =========================================================================
  // 1. ISOLATION RUBBERIZED FEET & UNDER-CHASSIS INTAKE TRAY (Grounded y=0)
  // =========================================================================
  registerPart(
    'base_intake_pan',
    'Acoustic Base Plinth & Cool-Air Intake Pan',
    'Four elastomer vibration-isolation feet raising a CNC bead-blasted under-chassis intake baffle.',
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, 0),
    (g) => {
      // 4 Lathe machined elastomer feet sitting cleanly at y = 0.0 -> 0.045
      const footProfile = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.085, 0),
        new THREE.Vector2(0.095, 0.025),
        new THREE.Vector2(0.088, 0.048),
        new THREE.Vector2(0, 0.048),
      ];
      const footGeo = trackGeo(prepareIndexedGeometry(new THREE.LatheGeometry(footProfile, 24)));
      const footPositions: [number, number][] = [
        [-0.78, 0.42],
        [0.78, 0.42],
        [-0.86, -0.42],
        [0.86, -0.42],
      ];
      footPositions.forEach(([fx, fz]) => {
        const foot = new THREE.Mesh(footGeo, elastomerFootMat);
        foot.position.set(fx, 0, fz);
        foot.castShadow = !isSoftwareGl;
        foot.receiveShadow = true;
        g.add(foot);
      });

      // Stepped metallic isolation ring skirt
      const baseShape = createStealthChassisShape(0.92, 0.92);
      const panGeo = trackGeo(
        prepareIndexedGeometry(
          new THREE.ExtrudeGeometry(baseShape, {
            depth: 0.045,
            bevelEnabled: true,
            bevelThickness: 0.014,
            bevelSize: 0.018,
            bevelSegments: 2,
          }),
        ),
      );
      panGeo.rotateX(-Math.PI / 2);
      const pan = new THREE.Mesh(panGeo, trimCollarMat);
      pan.position.y = 0.036;
      pan.castShadow = !isSoftwareGl;
      pan.receiveShadow = true;
      g.add(pan);
    },
  );

  // =========================================================================
  // 2. LOWER SCULPTED ALUMINUM CHASSIS TUB & ANTENNA MOUNTS
  // =========================================================================
  registerPart(
    'lower_chassis_tub',
    'Unibody 6061-T6 Lower RF Shield Tub',
    'Milled aluminum lower enclosure housing the main board, rear I/O pocket, and 4 SMA swivel sockets.',
    new THREE.Vector3(0, 0.082, 0),
    new THREE.Vector3(0, 0.14, 0),
    (g) => {
      const tubShape = createStealthChassisShape(1, 1);
      tubShape.holes.push(createInnerTrayCutoutShape());

      const tubGeo = trackGeo(
        prepareIndexedGeometry(
          new THREE.ExtrudeGeometry(tubShape, {
            depth: 0.19,
            bevelEnabled: true,
            bevelThickness: 0.022,
            bevelSize: 0.02,
            bevelSegments: 3,
          }),
        ),
      );
      tubGeo.rotateX(-Math.PI / 2);
      const tubMesh = new THREE.Mesh(tubGeo, shellMat);
      tubMesh.castShadow = !isSoftwareGl;
      tubMesh.receiveShadow = true;
      g.add(tubMesh);

      // Internal solid floor tray under PCBA so nothing shows hollow holes underneath
      const trayFloorGeo = trackGeo(new THREE.BoxGeometry(1.92, 0.024, 0.94));
      const trayFloor = new THREE.Mesh(trayFloorGeo, darkRecessMat);
      trayFloor.position.set(0, 0.015, 0);
      g.add(trayFloor);
    },
  );

  // =========================================================================
  // 3. 4 ARTICULATED HIGH-GAIN WIFI-7 + MATTER/THREAD BLADE ANTENNAS
  // =========================================================================
  registerPart(
    'antenna_array',
    'Quad Articulated Wi-Fi 7 & Thread Blade Antennas',
    'Four diamond-knurled SMA swivel antennas with dual-polarized 2.4/5/6 GHz MIMO & IEEE 802.15.4 elements.',
    new THREE.Vector3(0, 0.21, 0),
    new THREE.Vector3(0, 0.12, -0.35),
    (g) => {
      // Sculpted aerodynamic blade cross-section tapered along length
      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(-0.028, -0.055);
      bladeShape.lineTo(0.028, -0.055);
      bladeShape.lineTo(0.018, 0.068);
      bladeShape.lineTo(-0.018, 0.068);
      bladeShape.closePath();

      const rawBladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
        depth: 1.02,
        bevelEnabled: true,
        bevelThickness: 0.016,
        bevelSize: 0.008,
        bevelSegments: 2,
      });
      rawBladeGeo.rotateX(-Math.PI / 2); // rises along +Y
      const bladePos = rawBladeGeo.attributes.position;
      for (let i = 0; i < bladePos.count; i++) {
        const y = bladePos.getY(i);
        const t = THREE.MathUtils.clamp(y / 1.04, 0, 1);
        const taper = 1 - 0.36 * t;
        bladePos.setX(i, bladePos.getX(i) * taper);
        bladePos.setZ(i, bladePos.getZ(i) * (1 - 0.22 * t) - 0.03 * t);
      }
      bladePos.needsUpdate = true;
      const bladeGeo = trackGeo(prepareIndexedGeometry(rawBladeGeo));

      // Coax SMA threaded collar ferrule (LatheGeometry)
      const ferruleProfile = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.058, 0),
        new THREE.Vector2(0.062, 0.025),
        new THREE.Vector2(0.052, 0.045),
        new THREE.Vector2(0.055, 0.075),
        new THREE.Vector2(0.04, 0.09),
        new THREE.Vector2(0, 0.09),
      ];
      const ferruleGeo = trackGeo(prepareIndexedGeometry(new THREE.LatheGeometry(ferruleProfile, 24)));

      const pivotCylGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.085, 20));
      pivotCylGeo.rotateZ(Math.PI / 2);

      // 4 symmetrical antenna sockets along rear & rear-flank shoulders
      const specs: Array<{
        x: number;
        z: number;
        rollZ: number;
        tiltX: number;
        yawY: number;
      }> = [
        // Outer Left Blade (angled slightly outward & back)
        { x: -1.23, z: -0.18, rollZ: 0.24, tiltX: -0.14, yawY: 0.14 },
        // Inner Left Blade
        { x: -0.56, z: -0.63, rollZ: 0.08, tiltX: -0.18, yawY: 0.04 },
        // Inner Right Blade
        { x: 0.56, z: -0.63, rollZ: -0.08, tiltX: -0.18, yawY: -0.04 },
        // Outer Right Blade
        { x: 1.23, z: -0.18, rollZ: -0.24, tiltX: -0.14, yawY: -0.14 },
      ];

      specs.forEach((s) => {
        const mountGroup = new THREE.Group();
        mountGroup.position.set(s.x, 0, s.z);
        mountGroup.rotation.y = s.yawY;

        // Horizontal SMA coax ferrule exiting chassis side/rear shoulder
        const ferrule = new THREE.Mesh(ferruleGeo, trimCollarMat);
        if (Math.abs(s.x) > 1.0) {
          // Side-shoulder mount pointing outward along X
          ferrule.rotation.z = s.x < 0 ? Math.PI / 2 : -Math.PI / 2;
          ferrule.position.set(s.x < 0 ? 0.01 : -0.01, 0, 0);
        } else {
          // Rear-wall mount pointing along -Z
          ferrule.rotation.x = -Math.PI / 2;
          ferrule.position.set(0, 0, 0.01);
        }
        mountGroup.add(ferrule);

        // Articulated Swivel Hinge Knuckle + Blade
        const hingeGroup = new THREE.Group();
        hingeGroup.position.set(s.x < -1 ? -0.105 : s.x > 1 ? 0.105 : 0, 0, Math.abs(s.x) > 1 ? 0 : -0.105);
        hingeGroup.rotation.z = s.rollZ;
        hingeGroup.rotation.x = s.tiltX;

        const knuckle = new THREE.Mesh(pivotCylGeo, trimCollarMat);
        hingeGroup.add(knuckle);

        const blade = new THREE.Mesh(bladeGeo, antennaMat);
        blade.position.y = 0.02;
        blade.castShadow = !isSoftwareGl;
        blade.receiveShadow = true;
        hingeGroup.add(blade);

        // Crisp metallic trim band embedded along outer edge of blade
        const trimStripe = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.01, 0.58, 0.018)),
          trimCollarMat,
        );
        trimStripe.position.set(s.x < 0 ? -0.018 : 0.018, 0.48, -0.012);
        trimStripe.rotation.x = 0.028;
        hingeGroup.add(trimStripe);

        // Tip chamfer cap collar
        const tipBand = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.036, 0.024, 0.096)),
          trimCollarMat,
        );
        tipBand.position.set(0, 0.96, -0.026);
        hingeGroup.add(tipBand);

        mountGroup.add(hingeGroup);
        g.add(mountGroup);
      });
    },
  );

  // =========================================================================
  // 4. HORIZONTAL 8-LAYER HDI EDGE-AI MOTHERBOARD PCBA (Internal)
  // =========================================================================
  registerPart(
    'npu_pcba',
    '8-Layer HDI Router PCBA (64 TOPS NPU + Wi-Fi 7)',
    'SMT motherboard manufactured in India with 4 EMI RF shield cans, 12-phase VRM, M.2 ledger SSD, and U.FL antenna feedlines.',
    new THREE.Vector3(0, 0.135, 0),
    new THREE.Vector3(0, 0.34, 0),
    (g) => {
      // Main horizontal PCB
      const pcbGeo = trackGeo(new THREE.BoxGeometry(1.94, 0.026, 0.92));
      const pcb = new THREE.Mesh(pcbGeo, pcbaMat);
      pcb.castShadow = !isSoftwareGl;
      g.add(pcb);

      // 4 Shielded Nickel EMI Cans (Wi-Fi 7 6GHz, Wi-Fi 7 5GHz, Thread/Matter, TPM Vault)
      const canGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.042, 0.28));
      const canCoords: [number, number][] = [
        [-0.64, -0.18],
        [-0.64, 0.2],
        [0.64, -0.18],
        [0.64, 0.2],
      ];
      canCoords.forEach(([cx, cz]) => {
        const can = new THREE.Mesh(canGeo, nickelShieldMat);
        can.position.set(cx, 0.034, cz);
        g.add(can);
      });

      // Instanced VRM Chokes & Solid Capacitors (16 components)
      const chokeGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.036, 0.055));
      const chokes = new THREE.InstancedMesh(chokeGeo, louverMat, 16);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < 8; i++) {
        dummy.position.set(-0.34 + i * 0.095, 0.03, 0.32);
        dummy.updateMatrix();
        chokes.setMatrixAt(i, dummy.matrix);

        dummy.position.set(-0.34 + i * 0.095, 0.03, -0.32);
        dummy.updateMatrix();
        chokes.setMatrixAt(i + 8, dummy.matrix);
      }
      chokes.instanceMatrix.needsUpdate = true;
      chokes.computeBoundingSphere();
      g.add(chokes);

      // M.2 NVMe Encrypted Ledger SSD on Front-Right
      const nvme = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.36, 0.02, 0.14)),
        elastomerFootMat,
      );
      nvme.position.set(0.18, 0.028, 0.22);
      g.add(nvme);
    },
  );

  // =========================================================================
  // 5. DUAL COPPER VAPOR HEATPIPES & 20-FIN NPU HEATSINK STACK
  // =========================================================================
  registerPart(
    'npu_thermal_stack',
    'Copper Vapor Coldplate & 20-Fin Passive Heatsink',
    'Sintered dual copper heatpipes cooling the central 64 TOPS NPU die directly beneath the top vent louvers.',
    new THREE.Vector3(0, 0.175, -0.06),
    new THREE.Vector3(0, 0.62, 0),
    (g) => {
      // Central Copper Coldplate over NPU Die
      const coldplate = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.46, 0.026, 0.42)),
        copperMat,
      );
      coldplate.position.set(0, 0, 0.02);
      g.add(coldplate);

      // Swept Copper Heatpipes reaching left and right
      const pipeCurveL = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.06, 0.015, 0.1),
        new THREE.Vector3(-0.22, 0.03, 0.06),
        new THREE.Vector3(-0.56, 0.045, -0.02),
      ]);
      const pipeCurveR = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.06, 0.015, -0.06),
        new THREE.Vector3(0.22, 0.03, -0.04),
        new THREE.Vector3(0.56, 0.045, -0.02),
      ]);
      const pipeL = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(pipeCurveL, 24, 0.02, 10, false)),
        copperMat,
      );
      const pipeR = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(pipeCurveR, 24, 0.02, 10, false)),
        copperMat,
      );
      g.add(pipeL, pipeR);

      // Instanced 20-fin anodized vapor fin stack under top louvers
      const finCount = 20;
      const finGeo = trackGeo(new THREE.BoxGeometry(0.012, 0.075, 0.4));
      const fins = new THREE.InstancedMesh(finGeo, louverMat, finCount);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < finCount; i++) {
        const fx = -0.66 + (i / (finCount - 1)) * 1.32;
        dummy.position.set(fx, 0.048, -0.06);
        dummy.updateMatrix();
        fins.setMatrixAt(i, dummy.matrix);
      }
      fins.instanceMatrix.needsUpdate = true;
      fins.computeBoundingSphere();
      g.add(fins);
    },
  );

  // =========================================================================
  // 6. FRONT SMOKED-SAPPHIRE TELEMETRY VISOR STRIP (+Z Facing)
  // =========================================================================
  registerPart(
    'front_visor',
    'Front Smoked-Sapphire Telemetry Visor Bar',
    'Full-width optical sapphire bezel showing real-time 10G WAN, Wi-Fi 7, Thread, Matter & VLAN status indicators.',
    new THREE.Vector3(0, 0.185, 0.632),
    new THREE.Vector3(0, 0.04, 0.48),
    (g) => {
      // Angled sleek chamfer mount frame
      const frame = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.48, 0.11, 0.04)),
        trimCollarMat,
      );
      frame.rotation.x = -0.18;
      g.add(frame);

      // High-res OLED Telemetry Strip recessed behind glass
      const oled = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.4, 0.088)), frontOledMat);
      oled.position.set(0, 0.002, 0.021);
      oled.rotation.x = -0.18;
      g.add(oled);

      // Outer Smoked Sapphire Optical Crystal Cover
      const glass = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.43, 0.095, 0.016)),
        sapphireGlassMat,
      );
      glass.position.set(0, 0.004, 0.029);
      glass.rotation.x = -0.18;
      glass.renderOrder = 5;
      g.add(glass);
    },
  );

  // =========================================================================
  // 7. AUTHENTIC REAR I/O PORT PANEL (RJ45 WITH GOLD PINS, SFP+, USB-C, KILL SW)
  // =========================================================================
  registerPart(
    'rear_io_ports',
    'Rear 10GbE / SFP+ / RJ45 Backplane & Privacy Kill Switch',
    'Hardware-isolated 10G SFP+ & RJ45 WAN, 4× 2.5GbE LAN jacks with gold contacts, dual USB-C HSM, and physical cloud-kill switch.',
    new THREE.Vector3(0, 0.18, -0.632),
    new THREE.Vector3(0, 0.06, -0.52),
    (g) => {
      // Full rear anodized silkscreen bezel (width = 1.92, height = 0.21) facing -Z
      const bezelGeo = trackGeo(new THREE.BoxGeometry(1.92, 0.21, 0.028));
      const bezel = new THREE.Mesh(bezelGeo, elastomerFootMat);
      g.add(bezel);

      // Crisp Silkscreen label plate mapped to -Z face
      const labelPlane = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(1.88, 0.19)),
        rearLabelMat,
      );
      labelPlane.rotation.y = Math.PI; // face -Z cleanly
      labelPlane.position.set(0, 0, -0.015);
      g.add(labelPlane);

      // Helper to construct realistic recessed RJ45 jack facing -Z
      const portHoodGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.095, 0.032));
      const portVoidGeo = trackGeo(new THREE.BoxGeometry(0.088, 0.068, 0.036));
      const pinGeo = trackGeo(new THREE.BoxGeometry(0.005, 0.025, 0.012));
      const ledPipGeo = trackGeo(new THREE.BoxGeometry(0.012, 0.012, 0.008));

      // Map normalized label coordinates u in [0..1] across 1.88 width
      const uToX = (u: number) => (0.5 - u) * 1.88;

      // 1. DC 12V Locking Barrel Jack (u = 0.11)
      const dcRing = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 18)),
        trimCollarMat,
      );
      dcRing.rotation.x = Math.PI / 2;
      dcRing.position.set(uToX(0.11), -0.022, -0.018);
      g.add(dcRing);
      const dcCore = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.036, 16)),
        darkRecessMat,
      );
      dcCore.rotation.x = Math.PI / 2;
      dcCore.position.set(uToX(0.11), -0.022, -0.02);
      g.add(dcCore);

      // 2. Physical Hardware Privacy Cloud-Kill Rocker Switch (u = 0.21)
      const swFrame = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.09, 0.048, 0.025)),
        nickelShieldMat,
      );
      swFrame.position.set(uToX(0.21), -0.022, -0.018);
      const swNub = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.034, 0.032, 0.036)),
        killSwitchMat,
      );
      swNub.position.set(uToX(0.21) + 0.016, -0.022, -0.026);
      g.add(swFrame, swNub);

      // 3. Dual USB-C HSM Ports (u = 0.31, 0.39)
      const usbcCageGeo = trackGeo(new THREE.BoxGeometry(0.085, 0.034, 0.024));
      const usbcVoidGeo = trackGeo(new THREE.BoxGeometry(0.068, 0.02, 0.028));
      [0.31, 0.39].forEach((u) => {
        const px = uToX(u);
        const cage = new THREE.Mesh(usbcCageGeo, nickelShieldMat);
        cage.position.set(px, -0.022, -0.018);
        const slot = new THREE.Mesh(usbcVoidGeo, darkRecessMat);
        slot.position.set(px, -0.022, -0.02);
        g.add(cage, slot);
      });

      // 4. 10G SFP+ Optical Fiber Cage (u = 0.50)
      const sfpX = uToX(0.5);
      const sfpCage = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.145, 0.09, 0.04)),
        trimCollarMat,
      );
      sfpCage.position.set(sfpX, -0.022, -0.022);
      const sfpSlot = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.118, 0.062, 0.045)),
        darkRecessMat,
      );
      sfpSlot.position.set(sfpX, -0.022, -0.024);
      g.add(sfpCage, sfpSlot);

      // 5. 10G WAN + 4x 2.5GbE RJ45 Ports (u = 0.62, 0.71, 0.79, 0.87, 0.94)
      const rj45Cols = [
        { u: 0.62, isWan: true },
        { u: 0.71, isWan: false },
        { u: 0.79, isWan: false },
        { u: 0.87, isWan: false },
        { u: 0.94, isWan: false },
      ];

      rj45Cols.forEach((port) => {
        const px = uToX(port.u);
        const hood = new THREE.Mesh(portHoodGeo, port.isWan ? trimCollarMat : nickelShieldMat);
        hood.position.set(px, -0.022, -0.02);

        const cavity = new THREE.Mesh(portVoidGeo, darkRecessMat);
        cavity.position.set(px, -0.026, -0.023);

        g.add(hood, cavity);

        // 8 delicate gold Ethernet pins visible inside top of jack
        for (let p = 0; p < 8; p++) {
          const pin = new THREE.Mesh(pinGeo, copperMat);
          pin.position.set(px - 0.028 + p * 0.008, -0.012, -0.036);
          g.add(pin);
        }

        // Tiny green + amber link activity LED pips at bottom corners of each jack
        const ledLeft = new THREE.Mesh(ledPipGeo, greenLedMat);
        ledLeft.position.set(px - 0.038, 0.015, -0.037);
        const ledRight = new THREE.Mesh(ledPipGeo, port.isWan ? amberLedMat : greenLedMat);
        ledRight.position.set(px + 0.038, 0.015, -0.037);
        g.add(ledLeft, ledRight);
      });
    },
  );

  // =========================================================================
  // 8. SCULPTED ANODIZED TOP DECK LID + LOUVERED COOLING SPINE + ARK EMBLEM
  // =========================================================================
  registerPart(
    'top_louver_deck',
    'Aerodynamic Anodized Top Deck & Convection Louvers',
    'Precision milled top canopy with 18 angled thermal exhaust louvers and inlaid ARK Innovative monogram plate.',
    new THREE.Vector3(0, 0.275, 0),
    new THREE.Vector3(0, 0.92, 0),
    (g) => {
      // Main Top Lid Shell with Rear-Center Thermal Vent Cutout
      const deckShape = createStealthChassisShape(0.99, 0.99);
      deckShape.holes.push(createVentSlotCutout());

      const deckGeo = trackGeo(
        prepareIndexedGeometry(
          new THREE.ExtrudeGeometry(deckShape, {
            depth: 0.055,
            bevelEnabled: true,
            bevelThickness: 0.038,
            bevelSize: 0.045,
            bevelSegments: 4,
          }),
        ),
      );
      deckGeo.rotateX(-Math.PI / 2);

      const deckMesh = new THREE.Mesh(deckGeo, shellMat);
      deckMesh.castShadow = !isSoftwareGl;
      deckMesh.receiveShadow = true;
      g.add(deckMesh);

      // Machined Metallic Frame Ring framing the cooling vent channel
      const ventFrameGeo = trackGeo(new THREE.BoxGeometry(1.66, 0.018, 0.024));
      const vfFront = new THREE.Mesh(ventFrameGeo, trimCollarMat);
      vfFront.position.set(0, 0.088, -0.035);
      const vfRear = new THREE.Mesh(ventFrameGeo, trimCollarMat);
      vfRear.position.set(0, 0.088, -0.45);
      g.add(vfFront, vfRear);

      // 18 Angled Anodized Thermal Louver Slats bridging the top vent opening (InstancedMesh)
      const louverCount = 18;
      const slatGeo = trackGeo(new THREE.BoxGeometry(0.016, 0.026, 0.42));
      const louvers = new THREE.InstancedMesh(slatGeo, louverMat, louverCount);
      louvers.castShadow = !isSoftwareGl;
      louvers.receiveShadow = true;

      const dummy = new THREE.Object3D();
      for (let i = 0; i < louverCount; i++) {
        const lx = -0.72 + (i / (louverCount - 1)) * 1.44;
        dummy.position.set(lx, 0.068, -0.245);
        dummy.rotation.set(0, 0, -0.35); // precision diagonal louvered pitch
        dummy.updateMatrix();
        louvers.setMatrixAt(i, dummy.matrix);
      }
      louvers.instanceMatrix.needsUpdate = true;
      louvers.computeBoundingSphere();
      g.add(louvers);

      // Inlaid ARK Innovative Geometric Crest & Wordmark Nameplate on Front Deck
      const emblem = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.06, 0.012, 0.27)),
        emblemPlateMat,
      );
      emblem.position.set(0, 0.094, 0.25);
      g.add(emblem);
    },
  );

  // =========================================================================
  // 9. INSTANCED M2 TORX CASE FASTENERS (Top & Rear Framing Accent)
  // =========================================================================
  registerPart(
    'torx_fasteners',
    'Machined Tamper-Evident Torx Fasteners',
    'Precision perimeter fasteners securing the top aluminum canopy and coaxial antenna bulkheads.',
    new THREE.Vector3(0, 0.27, 0),
    new THREE.Vector3(0, 1.15, 0),
    (g) => {
      const screwGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.016, 12));
      const coords: [number, number][] = [
        [-0.84, 0.48],
        [0.84, 0.48],
        [-1.08, 0.14],
        [1.08, 0.14],
        [-0.96, -0.49],
        [0.96, -0.49],
        [-0.3, -0.52],
        [0.3, -0.52],
      ];
      const screws = new THREE.InstancedMesh(screwGeo, trimCollarMat, coords.length);
      const dummy = new THREE.Object3D();
      coords.forEach(([sx, sz], i) => {
        dummy.position.set(sx, 0.088, sz);
        dummy.updateMatrix();
        screws.setMatrixAt(i, dummy.matrix);
      });
      screws.instanceMatrix.needsUpdate = true;
      screws.computeBoundingSphere();
      g.add(screws);
    },
  );

  const applyFinish = (finishId: RouterFinishId) => {
    const spec = ROUTER_FINISHES[finishId];
    shellMat.color.setHex(spec.shellColor);
    shellMat.roughness = spec.shellRoughness;
    shellMat.metalness = spec.shellMetalness;
    shellMat.clearcoat = spec.shellClearcoat;
    shellMat.needsUpdate = true;

    antennaMat.color.setHex(spec.antennaColor);
    antennaMat.needsUpdate = true;

    trimCollarMat.color.setHex(spec.trimColor);
    trimCollarMat.roughness = spec.trimRoughness;
    trimCollarMat.needsUpdate = true;

    louverMat.color.setHex(spec.louverColor);
    louverMat.needsUpdate = true;
  };

  const setExplodeFactor = (factor: number) => {
    const clamped = THREE.MathUtils.clamp(factor, 0, 1);
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      p.group.position.set(
        p.restPos.x + p.explodeOffset.x * clamped,
        Math.max(0, p.restPos.y + p.explodeOffset.y * clamped),
        p.restPos.z + p.explodeOffset.z * clamped,
      );
    }
  };

  const highlightPart = (partId: string | null) => {
    frontOledMat.emissiveIntensity = partId ? 1.35 : 1.05;
  };

  return {
    root,
    parts,
    interactableMeshes,
    applyFinish,
    setExplodeFactor,
    highlightPart,
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
