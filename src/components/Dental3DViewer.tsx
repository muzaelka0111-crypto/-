import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Eye, Layers, PenTool, RotateCcw } from 'lucide-react';
import type { Language } from '../types.ts';
import { getTranslation } from '../i18n/translations.ts';

export type DentalModelKey = 'implant' | 'prosthesis' | 'veneer' | 'pediatric';
export type ViewpointKey = 'side' | 'perspective' | 'front' | 'top';

interface Dental3DViewerProps {
  lang: Language;
  initialModel?: DentalModelKey;
  onBookService?: (serviceSlug: string) => void;
  compact?: boolean;
}

interface ExplodablePart {
  object: THREE.Object3D;
  basePos: THREE.Vector3;
  explodeOffset: THREE.Vector3;
}

interface BuildResult {
  group: THREE.Group;
  explodables: ExplodablePart[];
  sketchLines: THREE.LineSegments[];
  solidMeshes: Array<{ mesh: THREE.Mesh; realMat: THREE.Material; sketchMat: THREE.Material }>;
}

const CAMERA_PRESETS: Record<ViewpointKey, { pos: [number, number, number]; target: [number, number, number] }> = {
  side: { pos: [5.2, 1.05, 1.6], target: [0, 0.35, 0] },
  perspective: { pos: [3.9, 2.35, 4.4], target: [0, 0.35, 0] },
  front: { pos: [0, 0.95, 5.4], target: [0, 0.35, 0] },
  top: { pos: [0, 5.3, 1.85], target: [0, 0.25, 0] },
};

const MODEL_TO_SERVICE_SLUG: Record<DentalModelKey, string> = {
  implant: 'implantology',
  prosthesis: 'prosthetics',
  veneer: 'veneers',
  pediatric: 'pediatric-dentistry',
};

function detectSoftwareWebGL(): boolean {
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|Software Rasterizer/i.test(rendererStr);
  } catch {
    return false;
  }
}

function createRoundedBoxShape(w: number, d: number, r: number): THREE.Shape {
  const hw = w / 2;
  const hd = d / 2;
  const radius = Math.min(r, hw * 0.45, hd * 0.45);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + radius, -hd);
  shape.lineTo(hw - radius, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + radius);
  shape.lineTo(hw, hd - radius);
  shape.quadraticCurveTo(hw, hd, hw - radius, hd);
  shape.lineTo(-hw + radius, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - radius);
  shape.lineTo(-hw, -hd + radius);
  shape.quadraticCurveTo(-hw, -hd, -hw + radius, -hd);
  return shape;
}

function createMolarCrownGroup(enamelMat: THREE.Material, collarMat: THREE.Material, scale = 1): THREE.Group {
  const crown = new THREE.Group();

  // Cervical & waist body via Lathe
  const profile = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.36, 0.02),
    new THREE.Vector2(0.46, 0.18),
    new THREE.Vector2(0.55, 0.48),
    new THREE.Vector2(0.54, 0.72),
    new THREE.Vector2(0.42, 0.84),
    new THREE.Vector2(0.01, 0.82),
  ];
  const bodyGeo = new THREE.LatheGeometry(profile, 36);
  bodyGeo.scale(1.05, 1.0, 0.94);
  const bodyMesh = new THREE.Mesh(bodyGeo, enamelMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  crown.add(bodyMesh);

  // Subtle cervical collar rim
  const collarGeo = new THREE.TorusGeometry(0.37, 0.032, 12, 32);
  collarGeo.rotateX(Math.PI / 2);
  const collarMesh = new THREE.Mesh(collarGeo, collarMat);
  collarMesh.position.y = 0.03;
  crown.add(collarMesh);

  // 4 sculpted anatomical cusps on occlusal table
  const cuspOffsets: Array<[number, number, number]> = [
    [-0.22, 0.78, 0.19],
    [0.22, 0.79, 0.19],
    [-0.21, 0.76, -0.19],
    [0.21, 0.77, -0.19],
  ];
  cuspOffsets.forEach(([cx, cy, cz]) => {
    const cuspGeo = new THREE.SphereGeometry(0.24, 22, 16);
    cuspGeo.scale(1.12, 0.68, 1.02);
    const cusp = new THREE.Mesh(cuspGeo, enamelMat);
    cusp.position.set(cx, cy, cz);
    cusp.castShadow = true;
    cusp.receiveShadow = true;
    crown.add(cusp);
  });

  crown.scale.setScalar(scale);
  return crown;
}

function createIncisorToothGroup(enamelMat: THREE.Material, rootMat: THREE.Material | null, scale = 1): THREE.Group {
  const g = new THREE.Group();

  // Tapered anterior crown profile
  const crownGeo = new THREE.CylinderGeometry(0.36, 0.27, 1.05, 28, 8);
  crownGeo.scale(1.15, 1, 0.62);
  const pos = crownGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = (y + 0.525) / 1.05; // 0 cervical -> 1 incisal
    // Narrow labio-lingually toward the incisal edge
    const taperZ = 1 - t * 0.56;
    // Slight natural labial convexity
    const curveZ = Math.sin(t * Math.PI) * 0.08;
    pos.setZ(i, z * taperZ + curveZ);
  }
  crownGeo.computeVertexNormals();
  const crownMesh = new THREE.Mesh(crownGeo, enamelMat);
  crownMesh.position.y = 0.55;
  crownMesh.castShadow = true;
  crownMesh.receiveShadow = true;
  g.add(crownMesh);

  if (rootMat) {
    const rootProfile = [
      new THREE.Vector2(0.01, -0.95),
      new THREE.Vector2(0.11, -0.7),
      new THREE.Vector2(0.21, -0.25),
      new THREE.Vector2(0.26, 0.05),
      new THREE.Vector2(0.01, 0.08),
    ];
    const rootGeo = new THREE.LatheGeometry(rootProfile, 24);
    rootGeo.scale(1.08, 1, 0.72);
    const rootMesh = new THREE.Mesh(rootGeo, rootMat);
    rootMesh.castShadow = true;
    g.add(rootMesh);
  }

  g.scale.setScalar(scale);
  return g;
}

function createGingivaCollarMesh(mat: THREE.Material, radius = 0.44): THREE.Mesh {
  const geo = new THREE.TorusGeometry(radius, 0.085, 16, 36);
  geo.rotateX(Math.PI / 2);
  geo.scale(1.06, 0.75, 0.96);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function buildDentalModel(key: DentalModelKey): BuildResult {
  const group = new THREE.Group();
  const explodables: ExplodablePart[] = [];
  const sketchLines: THREE.LineSegments[] = [];
  const solidMeshes: Array<{ mesh: THREE.Mesh; realMat: THREE.Material; sketchMat: THREE.Material }> = [];

  // Shared PBR Materials with deliberate roughness delta >= 0.25
  const porcelainMat = new THREE.MeshPhysicalMaterial({
    color: 0xf7f3ea,
    roughness: 0.13,
    metalness: 0.0,
    clearcoat: 0.88,
    clearcoatRoughness: 0.12,
    sheen: 0.2,
    sheenColor: new THREE.Color(0xfffcf5),
  });

  const porcelainAdjacentMat = new THREE.MeshPhysicalMaterial({
    color: 0xefe9db,
    roughness: 0.19,
    metalness: 0.0,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18,
  });

  const dentinMat = new THREE.MeshStandardMaterial({
    color: 0xe3d4b4,
    roughness: 0.56,
    metalness: 0.0,
  });

  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0x9aa4b0,
    roughness: 0.26,
    metalness: 0.92,
  });

  const goldAbutmentMat = new THREE.MeshStandardMaterial({
    color: 0xc9a565,
    roughness: 0.22,
    metalness: 0.9,
  });

  const gingivaMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9878b,
    roughness: 0.44,
    metalness: 0.0,
    clearcoat: 0.38,
    clearcoatRoughness: 0.28,
  });

  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xe8ddc8,
    roughness: 0.84,
    metalness: 0.0,
  });

  const sealantMat = new THREE.MeshPhysicalMaterial({
    color: 0xfdfaf3,
    roughness: 0.11,
    metalness: 0.0,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
  });

  const sketchFillMat = new THREE.MeshStandardMaterial({
    color: 0x16263a,
    roughness: 0.72,
    metalness: 0.12,
    transparent: true,
    opacity: 0.65,
  });

  const sketchGoldFillMat = new THREE.MeshStandardMaterial({
    color: 0xb5945b,
    roughness: 0.5,
    metalness: 0.35,
    transparent: true,
    opacity: 0.75,
  });

  const edgeLineMat = new THREE.LineBasicMaterial({
    color: 0xdfceae,
    transparent: true,
    opacity: 0.78,
  });

  const registerExplodable = (obj: THREE.Object3D, offset: THREE.Vector3) => {
    explodables.push({
      object: obj,
      basePos: obj.position.clone(),
      explodeOffset: offset.clone(),
    });
  };

  if (key === 'implant') {
    // 1. Jawbone Pedestal (with cutaway aesthetic proportions)
    const boneShape = createRoundedBoxShape(4.4, 1.55, 0.32);
    const boneGeo = new THREE.ExtrudeGeometry(boneShape, {
      depth: 1.12,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 3,
    });
    boneGeo.rotateX(Math.PI / 2);
    boneGeo.translate(0, -0.05, 0);
    const boneMesh = new THREE.Mesh(boneGeo, boneMat);
    boneMesh.receiveShadow = true;
    group.add(boneMesh);

    // 2. Gingiva Gum Cushion sitting atop bone
    const gumShape = createRoundedBoxShape(4.46, 1.62, 0.34);
    const gumGeo = new THREE.ExtrudeGeometry(gumShape, {
      depth: 0.32,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.07,
      bevelSegments: 4,
    });
    gumGeo.rotateX(Math.PI / 2);
    gumGeo.translate(0, 0.29, 0);
    const gumMesh = new THREE.Mesh(gumGeo, gingivaMat);
    gumMesh.receiveShadow = true;
    gumMesh.castShadow = true;
    group.add(gumMesh);

    // Adjacent Natural Teeth (Left & Right) so user sees how implant looks from the outside/side
    [-1.42, 1.42].forEach((xPos) => {
      const adjGroup = new THREE.Group();
      const rootGeo = new THREE.ConeGeometry(0.32, 1.05, 24);
      rootGeo.rotateX(Math.PI);
      const rootMesh = new THREE.Mesh(rootGeo, dentinMat);
      rootMesh.position.y = -0.35;
      adjGroup.add(rootMesh);

      const adjCrown = createMolarCrownGroup(porcelainAdjacentMat, dentinMat, 0.94);
      adjCrown.position.y = 0.25;
      adjGroup.add(adjCrown);

      const collar = createGingivaCollarMesh(gingivaMat, 0.41);
      collar.position.y = 0.27;
      adjGroup.add(collar);

      adjGroup.position.set(xPos, 0, 0);
      group.add(adjGroup);
    });

    // Central Collar on Gum for Implant
    const centerCollar = createGingivaCollarMesh(gingivaMat, 0.41);
    centerCollar.position.set(0, 0.27, 0);
    group.add(centerCollar);

    // 3. Threaded Titanium Implant Fixture (LatheGeometry with crisp 9-ring thread steps)
    const implantPoints: THREE.Vector2[] = [
      new THREE.Vector2(0.01, -1.16),
      new THREE.Vector2(0.14, -1.12),
      new THREE.Vector2(0.18, -1.04),
    ];
    for (let i = 0; i < 8; i++) {
      const yBase = -0.98 + i * 0.11;
      const rCore = 0.18 + i * 0.012;
      implantPoints.push(new THREE.Vector2(rCore, yBase));
      implantPoints.push(new THREE.Vector2(rCore + 0.068, yBase + 0.045));
      implantPoints.push(new THREE.Vector2(rCore + 0.005, yBase + 0.09));
    }
    implantPoints.push(new THREE.Vector2(0.28, -0.06));
    implantPoints.push(new THREE.Vector2(0.3, 0.05));
    implantPoints.push(new THREE.Vector2(0.24, 0.08));
    implantPoints.push(new THREE.Vector2(0.01, 0.08));

    const implantGeo = new THREE.LatheGeometry(implantPoints, 40);
    const implantMesh = new THREE.Mesh(implantGeo, titaniumMat);
    implantMesh.position.set(0, 0.08, 0);
    implantMesh.castShadow = true;
    implantMesh.receiveShadow = true;
    group.add(implantMesh);
    registerExplodable(implantMesh, new THREE.Vector3(0, 0.42, 0));

    // 4. Gold/Champagne Anodized Abutment (tapered emergence cone + internal hex)
    const abutmentPoints = [
      new THREE.Vector2(0.01, -0.18),
      new THREE.Vector2(0.15, -0.18),
      new THREE.Vector2(0.16, 0.02),
      new THREE.Vector2(0.29, 0.07),
      new THREE.Vector2(0.32, 0.18),
      new THREE.Vector2(0.24, 0.25),
      new THREE.Vector2(0.19, 0.62),
      new THREE.Vector2(0.01, 0.64),
    ];
    const abutmentGeo = new THREE.LatheGeometry(abutmentPoints, 36);
    const abutmentMesh = new THREE.Mesh(abutmentGeo, goldAbutmentMat);
    abutmentMesh.position.set(0, 0.14, 0);
    abutmentMesh.castShadow = true;
    group.add(abutmentMesh);
    registerExplodable(abutmentMesh, new THREE.Vector3(0, 1.05, 0));

    // 5. Anatomical Zirconia Ceramic Crown
    const mainCrown = createMolarCrownGroup(porcelainMat, dentinMat, 1.02);
    mainCrown.position.set(0, 0.26, 0);
    group.add(mainCrown);
    registerExplodable(mainCrown, new THREE.Vector3(0, 1.85, 0));
  } else if (key === 'prosthesis') {
    // Bone + Gingival Ridge
    const ridgeBoneShape = createRoundedBoxShape(4.7, 1.55, 0.34);
    const ridgeBoneGeo = new THREE.ExtrudeGeometry(ridgeBoneShape, {
      depth: 1.05,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 3,
    });
    ridgeBoneGeo.rotateX(Math.PI / 2);
    ridgeBoneGeo.translate(0, -0.05, 0);
    const ridgeBone = new THREE.Mesh(ridgeBoneGeo, boneMat);
    ridgeBone.receiveShadow = true;
    group.add(ridgeBone);

    const ridgeGumShape = createRoundedBoxShape(4.76, 1.62, 0.36);
    const ridgeGumGeo = new THREE.ExtrudeGeometry(ridgeGumShape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.07,
      bevelSegments: 4,
    });
    ridgeGumGeo.rotateX(Math.PI / 2);
    ridgeGumGeo.translate(0, 0.3, 0);
    const ridgeGum = new THREE.Mesh(ridgeGumGeo, gingivaMat);
    ridgeGum.castShadow = true;
    ridgeGum.receiveShadow = true;
    group.add(ridgeGum);

    // 2 Prepared Natural Abutment Teeth (x = -1.25, +1.25)
    [-1.25, 1.25].forEach((xPos) => {
      const prepPoints = [
        new THREE.Vector2(0.01, -0.8),
        new THREE.Vector2(0.14, -0.7),
        new THREE.Vector2(0.28, -0.15),
        new THREE.Vector2(0.39, 0.25),
        new THREE.Vector2(0.36, 0.33),
        new THREE.Vector2(0.27, 0.78),
        new THREE.Vector2(0.18, 0.88),
        new THREE.Vector2(0.01, 0.88),
      ];
      const prepGeo = new THREE.LatheGeometry(prepPoints, 32);
      const prepMesh = new THREE.Mesh(prepGeo, dentinMat);
      prepMesh.position.set(xPos, 0.05, 0);
      prepMesh.castShadow = true;
      group.add(prepMesh);

      const collar = createGingivaCollarMesh(gingivaMat, 0.42);
      collar.position.set(xPos, 0.28, 0);
      group.add(collar);
    });

    // 3-Unit Zirconia Bridge Prosthesis (Retainer + Pontic + Retainer + Connectors)
    const bridgeGroup = new THREE.Group();
    [-1.25, 0, 1.25].forEach((xPos, i) => {
      const unitCrown = createMolarCrownGroup(porcelainMat, goldAbutmentMat, i === 1 ? 1.03 : 1.0);
      unitCrown.position.set(xPos, 0.28, 0);
      bridgeGroup.add(unitCrown);
    });

    // Interproximal zirconia bridge connectors linking the 3 crowns smoothly
    [-0.625, 0.625].forEach((xConn) => {
      const connGeo = new THREE.CylinderGeometry(0.22, 0.24, 0.56, 20);
      connGeo.rotateZ(Math.PI / 2);
      connGeo.scale(1, 0.88, 0.78);
      const connMesh = new THREE.Mesh(connGeo, porcelainMat);
      connMesh.position.set(xConn, 0.74, 0);
      connMesh.castShadow = true;
      bridgeGroup.add(connMesh);
    });

    group.add(bridgeGroup);
    registerExplodable(bridgeGroup, new THREE.Vector3(0, 1.45, 0));
  } else if (key === 'veneer') {
    // Anterior Gum & Bone Base
    const antBoneShape = createRoundedBoxShape(4.0, 1.35, 0.32);
    const antBoneGeo = new THREE.ExtrudeGeometry(antBoneShape, {
      depth: 0.95,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 3,
    });
    antBoneGeo.rotateX(Math.PI / 2);
    antBoneGeo.translate(0, -0.05, 0);
    const antBone = new THREE.Mesh(antBoneGeo, boneMat);
    antBone.receiveShadow = true;
    group.add(antBone);

    const antGumShape = createRoundedBoxShape(4.08, 1.44, 0.34);
    const antGumGeo = new THREE.ExtrudeGeometry(antGumShape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.09,
      bevelSize: 0.07,
      bevelSegments: 4,
    });
    antGumGeo.rotateX(Math.PI / 2);
    antGumGeo.translate(0, 0.3, 0);
    const antGum = new THREE.Mesh(antGumGeo, gingivaMat);
    antGum.castShadow = true;
    antGum.receiveShadow = true;
    group.add(antGum);

    // Two adjacent natural lateral/central incisors
    [-1.08, 1.08].forEach((xPos, i) => {
      const adjIncisor = createIncisorToothGroup(porcelainAdjacentMat, dentinMat, 0.94);
      adjIncisor.position.set(xPos, 0.25, -0.06);
      adjIncisor.rotation.y = i === 0 ? 0.14 : -0.14;
      group.add(adjIncisor);

      const collar = createGingivaCollarMesh(gingivaMat, 0.34);
      collar.scale.set(1.1, 0.75, 0.72);
      collar.position.set(xPos, 0.28, -0.06);
      group.add(collar);
    });

    // Prepared Natural Tooth Substrate in center
    const preparedTooth = createIncisorToothGroup(dentinMat, dentinMat, 0.95);
    preparedTooth.position.set(0, 0.25, -0.03);
    group.add(preparedTooth);

    const centerCollar = createGingivaCollarMesh(gingivaMat, 0.36);
    centerCollar.scale.set(1.12, 0.75, 0.72);
    centerCollar.position.set(0, 0.28, -0.02);
    group.add(centerCollar);

    // Ultra-Thin E.max Porcelain Veneer Shell (Curved front shell hugging labial face)
    const veneerShape = new THREE.Shape();
    veneerShape.moveTo(-0.34, 0.0);
    veneerShape.quadraticCurveTo(0, -0.07, 0.34, 0.0);
    veneerShape.quadraticCurveTo(0.41, 0.55, 0.37, 1.02);
    veneerShape.quadraticCurveTo(0, 1.08, -0.37, 1.02);
    veneerShape.quadraticCurveTo(-0.41, 0.55, -0.34, 0.0);

    const veneerGeo = new THREE.ExtrudeGeometry(veneerShape, {
      depth: 0.065,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 4,
      curveSegments: 24,
    });
    // Curve the veneer gently across X so it wraps the labial tooth convexity
    const vPos = veneerGeo.attributes.position;
    for (let i = 0; i < vPos.count; i++) {
      const vx = vPos.getX(i);
      const vy = vPos.getY(i);
      const vz = vPos.getZ(i);
      const archCurveZ = -Math.pow(vx * 1.15, 2) * 0.45 + Math.sin(Math.min(Math.max(vy, 0), 1.05) * Math.PI * 0.85) * 0.06;
      vPos.setZ(i, vz + archCurveZ);
    }
    veneerGeo.computeVertexNormals();

    const veneerMesh = new THREE.Mesh(veneerGeo, porcelainMat);
    veneerMesh.position.set(0, 0.28, 0.24);
    veneerMesh.castShadow = true;
    veneerMesh.receiveShadow = true;
    group.add(veneerMesh);
    registerExplodable(veneerMesh, new THREE.Vector3(0, 0.12, 1.15));
  } else {
    // pediatric: Primary Molar + Splayed Roots + Protective Fissure Sealant / Cap + Permanent Bud Below
    const pedBoneShape = createRoundedBoxShape(3.6, 1.6, 0.34);
    const pedBoneGeo = new THREE.ExtrudeGeometry(pedBoneShape, {
      depth: 1.25,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 3,
    });
    pedBoneGeo.rotateX(Math.PI / 2);
    pedBoneGeo.translate(0, -0.1, 0);
    const pedBone = new THREE.Mesh(pedBoneGeo, boneMat);
    pedBone.receiveShadow = true;
    group.add(pedBone);

    const pedGumShape = createRoundedBoxShape(3.68, 1.68, 0.36);
    const pedGumGeo = new THREE.ExtrudeGeometry(pedGumShape, {
      depth: 0.3,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.07,
      bevelSegments: 4,
    });
    pedGumGeo.rotateX(Math.PI / 2);
    pedGumGeo.translate(0, 0.22, 0);
    const pedGum = new THREE.Mesh(pedGumGeo, gingivaMat);
    pedGum.castShadow = true;
    pedGum.receiveShadow = true;
    group.add(pedGum);

    // Developing Permanent Tooth Bud nestled safely underneath primary roots
    const permBud = createMolarCrownGroup(porcelainAdjacentMat, dentinMat, 0.72);
    permBud.position.set(0, -0.82, 0);
    group.add(permBud);

    // Primary Baby Molar + Splayed Curved Roots
    const primaryToothGroup = new THREE.Group();
    const leftRootCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.18, 0.22, 0),
      new THREE.Vector3(-0.46, -0.2, 0),
      new THREE.Vector3(-0.56, -0.78, 0),
    ]);
    const rightRootCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.18, 0.22, 0),
      new THREE.Vector3(0.46, -0.2, 0),
      new THREE.Vector3(0.56, -0.78, 0),
    ]);
    [leftRootCurve, rightRootCurve].forEach((curve) => {
      const tubeGeo = new THREE.TubeGeometry(curve, 20, 0.13, 14, false);
      const rootMesh = new THREE.Mesh(tubeGeo, dentinMat);
      rootMesh.castShadow = true;
      primaryToothGroup.add(rootMesh);
    });

    const primaryCrown = createMolarCrownGroup(porcelainMat, dentinMat, 0.92);
    primaryCrown.position.y = 0.22;
    primaryToothGroup.add(primaryCrown);

    group.add(primaryToothGroup);
    registerExplodable(primaryToothGroup, new THREE.Vector3(0, 0.65, 0));

    // Protective Fissure Sealant / Pediatric Aesthetic Crown Cap
    const sealantGroup = new THREE.Group();
    const capGeo = new THREE.CylinderGeometry(0.44, 0.48, 0.16, 28);
    capGeo.scale(1.04, 1, 0.92);
    const capMesh = new THREE.Mesh(capGeo, sealantMat);
    capMesh.position.y = 0.98;
    capMesh.castShadow = true;
    sealantGroup.add(capMesh);

    const fissureSealGeo = new THREE.BoxGeometry(0.62, 0.08, 0.14);
    const fissureSealA = new THREE.Mesh(fissureSealGeo, goldAbutmentMat);
    fissureSealA.position.y = 1.07;
    sealantGroup.add(fissureSealA);

    const fissureSealB = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.56), goldAbutmentMat);
    fissureSealB.position.y = 1.07;
    sealantGroup.add(fissureSealB);

    group.add(sealantGroup);
    registerExplodable(sealantGroup, new THREE.Vector3(0, 1.55, 0));
  }

  // Register meshes for sketch blueprint toggle + add crisp architectural EdgesGeometry overlay
  group.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      const realMat = child.material as THREE.Material;
      const isGoldOrMetal = realMat === goldAbutmentMat || realMat === titaniumMat;
      const sketchMat = isGoldOrMetal ? sketchGoldFillMat : sketchFillMat;
      solidMeshes.push({ mesh: child, realMat, sketchMat });

      const edges = new THREE.EdgesGeometry(child.geometry, 20);
      const lineSeg = new THREE.LineSegments(edges, edgeLineMat);
      lineSeg.visible = false;
      child.add(lineSeg);
      sketchLines.push(lineSeg);
    }
  });

  return { group, explodables, sketchLines, solidMeshes };
}

export function Dental3DViewer({ lang, initialModel = 'implant', onBookService, compact = false }: Dental3DViewerProps) {
  const t = getTranslation(lang);
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [selectedModel, setSelectedModel] = useState<DentalModelKey>(initialModel);
  const [viewpoint, setViewpoint] = useState<ViewpointKey>('side');
  const [explodeTarget, setExplodeTarget] = useState<number>(0);
  const [sketchMode, setSketchMode] = useState<boolean>(false);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [contextLost, setContextLost] = useState<boolean>(false);

  // Refs synced into the Three.js loop without re-creating the WebGL context
  const modelRef = useRef<DentalModelKey>(selectedModel);
  const viewpointRef = useRef<ViewpointKey>(viewpoint);
  const explodeTargetRef = useRef<number>(explodeTarget);
  const sketchModeRef = useRef<boolean>(sketchMode);
  const userInteractingRef = useRef<boolean>(false);
  const cameraAnimatingRef = useRef<boolean>(false);
  const desiredCamPosRef = useRef<THREE.Vector3>(new THREE.Vector3(...CAMERA_PRESETS.side.pos));
  const desiredTargetRef = useRef<THREE.Vector3>(new THREE.Vector3(...CAMERA_PRESETS.side.target));

  // Scene hook callbacks updated when Three mounts
  const sceneActionsRef = useRef<{
    switchModel: (key: DentalModelKey) => void;
    applySketch: (enabled: boolean) => void;
    triggerRender: () => void;
  } | null>(null);

  useEffect(() => {
    modelRef.current = selectedModel;
    sceneActionsRef.current?.switchModel(selectedModel);
  }, [selectedModel]);

  useEffect(() => {
    viewpointRef.current = viewpoint;
    const preset = CAMERA_PRESETS[viewpoint];
    desiredCamPosRef.current.set(...preset.pos);
    desiredTargetRef.current.set(...preset.target);
    cameraAnimatingRef.current = true;
    sceneActionsRef.current?.triggerRender();
  }, [viewpoint]);

  useEffect(() => {
    explodeTargetRef.current = explodeTarget;
    sceneActionsRef.current?.triggerRender();
  }, [explodeTarget]);

  useEffect(() => {
    sketchModeRef.current = sketchMode;
    sceneActionsRef.current?.applySketch(sketchMode);
    sceneActionsRef.current?.triggerRender();
  }, [sketchMode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 520;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f1d2e);
    scene.fog = new THREE.Fog(0x0f1d2e, 9, 20);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 45);
    camera.position.set(...CAMERA_PRESETS[viewpointRef.current].pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: isSoftwareGl ? 'low-power' : 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = !isSoftwareGl;
    if (!isSoftwareGl) {
      renderer.shadowMap.type = THREE.PCFShadowMap;
    }

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Environment map for lifelike ceramic/titanium speculars
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;

    // 3-Point Warm/Cool Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xfaf9f6, 0x16263a, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6ea, 1.55);
    keyLight.position.set(4.5, 6.5, 5.0);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 18;
      keyLight.shadow.camera.left = -4;
      keyLight.shadow.camera.right = 4;
      keyLight.shadow.camera.top = 4;
      keyLight.shadow.camera.bottom = -4;
      keyLight.shadow.bias = -0.0004;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xc8dcf5, 0.68);
    fillLight.position.set(-5.0, 3.0, -3.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xf3d7aa, 0.55);
    rimLight.position.set(0.5, 4.0, -5.5);
    scene.add(rimLight);

    // Subtle luxury architectural stage plinth underneath the specimen
    const plinthGeo = new THREE.CylinderGeometry(3.2, 3.35, 0.14, 64);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x16263a,
      roughness: 0.75,
      metalness: 0.18,
    });
    const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
    plinthMesh.position.y = -1.26;
    plinthMesh.receiveShadow = true;
    scene.add(plinthMesh);

    const plinthRimGeo = new THREE.TorusGeometry(3.22, 0.018, 12, 72);
    plinthRimGeo.rotateX(Math.PI / 2);
    const plinthRimMat = new THREE.MeshStandardMaterial({
      color: 0xb5945b,
      roughness: 0.28,
      metalness: 0.85,
    });
    const plinthRim = new THREE.Mesh(plinthRimGeo, plinthRimMat);
    plinthRim.position.y = -1.19;
    scene.add(plinthRim);

    const gridHelper = new THREE.GridHelper(10, 20, 0x2a3f5c, 0x192a40);
    gridHelper.position.y = -1.33;
    scene.add(gridHelper);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.8;
    controls.maxDistance = 9.5;
    controls.maxPolarAngle = Math.PI * 0.84;
    controls.target.set(...CAMERA_PRESETS[viewpointRef.current].target);

    const onControlStart = () => {
      userInteractingRef.current = true;
      cameraAnimatingRef.current = false;
    };
    const onControlEnd = () => {
      userInteractingRef.current = false;
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);

    let activeModel: BuildResult | null = null;
    let currentExplode = explodeTargetRef.current;

    const disposeBuildResult = (res: BuildResult | null) => {
      if (!res) return;
      scene.remove(res.group);
      const disposedGeos = new Set<THREE.BufferGeometry>();
      const disposedMats = new Set<THREE.Material>();
      res.group.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          if (obj.geometry && !disposedGeos.has(obj.geometry)) {
            disposedGeos.add(obj.geometry);
            obj.geometry.dispose();
          }
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => {
              if (!disposedMats.has(m)) {
                disposedMats.add(m);
                m.dispose();
              }
            });
          } else if (obj.material && !disposedMats.has(obj.material)) {
            disposedMats.add(obj.material);
            obj.material.dispose();
          }
        }
      });
      res.solidMeshes.forEach((item) => {
        if (!disposedMats.has(item.realMat)) {
          disposedMats.add(item.realMat);
          item.realMat.dispose();
        }
        if (!disposedMats.has(item.sketchMat)) {
          disposedMats.add(item.sketchMat);
          item.sketchMat.dispose();
        }
      });
    };

    const applySketchToActive = (enabled: boolean) => {
      if (!activeModel) return;
      activeModel.solidMeshes.forEach(({ mesh, realMat, sketchMat }) => {
        mesh.material = enabled ? sketchMat : realMat;
      });
      activeModel.sketchLines.forEach((line) => {
        line.visible = enabled;
      });
    };

    const loadModel = (key: DentalModelKey) => {
      disposeBuildResult(activeModel);
      activeModel = buildDentalModel(key);
      applySketchToActive(sketchModeRef.current);
      // Snap current explode immediately on model switch then allow smooth damping
      activeModel.explodables.forEach((part) => {
        part.object.position.copy(part.basePos).addScaledVector(part.explodeOffset, currentExplode);
      });
      scene.add(activeModel.group);
    };

    loadModel(modelRef.current);

    let rafId = 0;
    let lastTime = performance.now();
    let isDisposed = false;

    const renderFrame = (now: number) => {
      if (isDisposed) return;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      let needsMore = false;

      if (Math.abs(currentExplode - explodeTargetRef.current) > 0.001) {
        currentExplode = THREE.MathUtils.damp(currentExplode, explodeTargetRef.current, 7, dt);
        if (Math.abs(currentExplode - explodeTargetRef.current) < 0.002) {
          currentExplode = explodeTargetRef.current;
        } else {
          needsMore = true;
        }
        activeModel?.explodables.forEach((part) => {
          part.object.position.copy(part.basePos).addScaledVector(part.explodeOffset, currentExplode);
        });
      }

      if (cameraAnimatingRef.current && !userInteractingRef.current) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamPosRef.current.x, 6.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamPosRef.current.y, 6.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamPosRef.current.z, 6.5, dt);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredTargetRef.current.x, 6.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredTargetRef.current.y, 6.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredTargetRef.current.z, 6.5, dt);

        const posDist = camera.position.distanceTo(desiredCamPosRef.current);
        const tgtDist = controls.target.distanceTo(desiredTargetRef.current);
        if (posDist < 0.015 && tgtDist < 0.015) {
          camera.position.copy(desiredCamPosRef.current);
          controls.target.copy(desiredTargetRef.current);
          cameraAnimatingRef.current = false;
        } else {
          needsMore = true;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        const ctx = renderer.getContext();
        if (ctx && typeof ctx.finish === 'function') {
          // Non-blocking flush check keeps headless/software previews deterministic
          ctx.flush();
        }
      }

      if (needsMore || userInteractingRef.current) {
        rafId = requestAnimationFrame(renderFrame);
      } else {
        rafId = 0;
      }
    };

    const requestRender = () => {
      if (isDisposed || rafId !== 0) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(renderFrame);
    };

    const onControlsChange = () => {
      requestRender();
    };
    controls.addEventListener('change', onControlsChange);

    sceneActionsRef.current = {
      switchModel: (key) => {
        loadModel(key);
        requestRender();
      },
      applySketch: (enabled) => {
        applySketchToActive(enabled);
        requestRender();
      },
      triggerRender: () => {
        requestRender();
      },
    };

    // Initial render
    requestRender();

    // ResizeObserver handles fluid responsive container resizing
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
          requestRender();
        }
      }
    });
    resizeObserver.observe(container);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    return () => {
      isDisposed = true;
      if (rafId !== 0) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      controls.removeEventListener('change', onControlsChange);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      disposeBuildResult(activeModel);
      plinthGeo.dispose();
      plinthMat.dispose();
      plinthRimGeo.dispose();
      plinthRimMat.dispose();
      gridHelper.dispose();
      envTarget.dispose();
      roomEnv.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      sceneActionsRef.current = null;
    };
  }, []);

  const currentInfo = t.models3d.models[selectedModel];
  const modelKeys: DentalModelKey[] = ['implant', 'prosthesis', 'veneer', 'pediatric'];
  const viewpointKeys: ViewpointKey[] = ['side', 'perspective', 'front', 'top'];

  const handleReset = () => {
    setViewpoint('side');
    setExplodeTarget(0);
    setSketchMode(false);
    const preset = CAMERA_PRESETS.side;
    desiredCamPosRef.current.set(...preset.pos);
    desiredTargetRef.current.set(...preset.target);
    cameraAnimatingRef.current = true;
    sceneActionsRef.current?.triggerRender();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
      {/* 3D Interactive Canvas Stage (Single Collapsible Bottom Dock — Zero Blur Over Canvas) */}
      <div className="lg:col-span-8 relative rounded-2xl overflow-hidden border border-[#1E2F44] bg-[#0F1D2E] shadow-[0_24px_60px_-24px_rgba(15,29,46,0.35)]">
        <div
          ref={mountRef}
          className={`w-full ${compact ? 'h-[430px] sm:h-[500px]' : 'h-[480px] sm:h-[560px] lg:h-[620px]'} cursor-grab active:cursor-grabbing`}
          aria-label={currentInfo.title}
        />

        {contextLost && (
          <div className="absolute inset-0 bg-[#0F1D2E] text-white flex flex-col items-center justify-center p-6 text-center space-y-3">
            <p className="font-serif text-xl">{currentInfo.title}</p>
            <p className="text-xs text-[#CBD5E1]">{currentInfo.sideNote}</p>
          </div>
        )}

        {/* Top-left subtle model identity label (opaque solid surface, no blur) */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-3 pointer-events-none">
          <div className="bg-[#0F1D2E]/95 border border-[#2C425E] rounded-lg px-3.5 py-2 text-white pointer-events-auto">
            <div className="text-[10px] uppercase tracking-[0.12em] text-[#DFCEAE]">{currentInfo.badge}</div>
            <div className="font-serif text-base sm:text-lg leading-tight">{currentInfo.title}</div>
          </div>

          <button
            type="button"
            onClick={handleReset}
            title="Reset camera"
            aria-label="Reset camera"
            className="pointer-events-auto inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#0F1D2E]/95 border border-[#2C425E] text-[#DFCEAE] hover:border-[#B5945B] hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Single Collapsible Bottom Control Dock (solid matte dark surface, zero backdrop-blur) */}
        <div className="absolute bottom-3 left-3 right-3 bg-[#0B1624] border border-[#2A3F5B] rounded-xl text-white shadow-xl">
          <div className="flex items-center justify-between px-3.5 py-2 border-b border-[#1E3148]">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {modelKeys.map((mKey) => {
                const active = selectedModel === mKey;
                return (
                  <button
                    key={mKey}
                    type="button"
                    onClick={() => setSelectedModel(mKey)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#B5945B] text-[#0F1D2E]'
                        : 'bg-[#152438] text-[#CBD5E1] hover:text-white hover:bg-[#1E324D]'
                    }`}
                  >
                    {t.models3d.models[mKey].shortLabel}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setDockCollapsed((c) => !c)}
              aria-label={dockCollapsed ? 'Expand controls' : 'Collapse controls'}
              className="ml-2 p-1.5 rounded-md text-[#DFCEAE] hover:bg-[#152438] transition-colors cursor-pointer shrink-0"
            >
              {dockCollapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          {!dockCollapsed && (
            <div className="p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                {/* Camera angle presets — including explicit Side Profile! */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-[#DFCEAE] mr-1 hidden sm:inline" />
                  {viewpointKeys.map((vp) => (
                    <button
                      key={vp}
                      type="button"
                      onClick={() => setViewpoint(vp)}
                      className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        viewpoint === vp
                          ? 'bg-white text-[#0F1D2E]'
                          : 'bg-[#152438] text-[#CBD5E1] hover:text-white'
                      }`}
                    >
                      {t.models3d.viewpoints[vp]}
                    </button>
                  ))}
                </div>

                {/* Sketch / Realistic Mode Toggle */}
                <button
                  type="button"
                  onClick={() => setSketchMode((s) => !s)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                    sketchMode
                      ? 'bg-[#DFCEAE] text-[#0F1D2E] border-[#DFCEAE]'
                      : 'bg-[#152438] text-[#DFCEAE] border-[#2C425E] hover:border-[#B5945B]'
                  }`}
                >
                  <PenTool className="w-3.5 h-3.5" />
                  {sketchMode ? t.models3d.sketchMode : t.models3d.realMode}
                </button>
              </div>

              {/* Explode Layers Slider */}
              <div className="flex items-center gap-3 pt-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[#CBD5E1] whitespace-nowrap">
                  <Layers className="w-3.5 h-3.5 text-[#DFCEAE]" />
                  {t.models3d.explodeLabel}:
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={explodeTarget}
                  onChange={(e) => setExplodeTarget(Number(e.target.value))}
                  aria-label={t.models3d.explodeLabel}
                  className="flex-1 accent-[#B5945B] cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => setExplodeTarget(explodeTarget > 0.5 ? 0 : 1)}
                  className="px-2.5 py-1 rounded bg-[#152438] text-[11px] text-[#DFCEAE] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  {explodeTarget > 0.5 ? t.models3d.assembled : t.models3d.exploded}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Anatomical & Side-Profile Breakdown Panel (outside WebGL canvas) */}
      <div className="lg:col-span-4 rounded-2xl border border-[#E5E0D5] bg-white p-7 sm:p-8 flex flex-col justify-between space-y-6 shadow-[0_14px_40px_-24px_rgba(15,29,46,0.1)]">
        <div className="space-y-6">
          <div className="space-y-2 border-b border-[#E5E0D5] pb-5">
            <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#8F713D]">
              {currentInfo.badge}
            </div>
            <h3 className="font-serif text-2xl sm:text-3xl text-[#0F1D2E] leading-tight">
              {currentInfo.title}
            </h3>
          </div>

          <div className="p-4 sm:p-5 rounded-xl bg-[#FAF9F6] border border-[#E5E0D5] space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8F713D]">
              {t.models3d.sideViewNoteLabel}
            </div>
            <p className="text-sm text-[#374151] leading-[1.65]">{currentInfo.sideNote}</p>
          </div>

          <div className="space-y-3">
            <div className="text-xs font-medium uppercase tracking-[0.1em] text-[#6B7280]">
              {t.models3d.layersLabel}
            </div>
            <ul className="space-y-2.5">
              {currentInfo.layers.map((layer, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-[#1F2937] leading-relaxed">
                  <span className="font-serif font-semibold text-[#B5945B] tabular-nums shrink-0">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span>{layer}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {onBookService && (
          <div className="pt-4 border-t border-[#E5E0D5]">
            <button
              type="button"
              onClick={() => onBookService(MODEL_TO_SERVICE_SLUG[selectedModel])}
              className="w-full py-3.5 px-5 rounded-md bg-[#0F1D2E] text-white text-sm font-medium hover:bg-[#192D46] shadow-[0_4px_14px_rgba(15,29,46,0.16)] transition-all cursor-pointer"
            >
              {t.sections.bookNow}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
