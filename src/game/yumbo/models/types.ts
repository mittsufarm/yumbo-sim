import type { MutableRefObject, RefObject } from 'react';
import * as THREE from 'three';

export interface LinkageRefs {
  guideLinkRef: RefObject<THREE.Group>;
  powerLinkRef: RefObject<THREE.Group>;
  jointPinRef: RefObject<THREE.Group>;
}

export interface YumboModelRefs {
  leftTrackTex: THREE.CanvasTexture;
  rightTrackTex: THREE.CanvasTexture;
  leftCabinStickRef: RefObject<THREE.Group>;
  rightCabinStickRef: RefObject<THREE.Group>;
  leftTravelLeverRef: RefObject<THREE.Group>;
  rightTravelLeverRef: RefObject<THREE.Group>;
  leftWorkGripRef: MutableRefObject<THREE.Object3D | null>;
  rightWorkGripRef: MutableRefObject<THREE.Object3D | null>;
  leftTravelGripRef: MutableRefObject<THREE.Object3D | null>;
  rightTravelGripRef: MutableRefObject<THREE.Object3D | null>;
  beaconRef: RefObject<THREE.Mesh>;
  boomCylA1: MutableRefObject<THREE.Object3D | null>;
  boomCylB1: MutableRefObject<THREE.Object3D | null>;
  boomCylA2: MutableRefObject<THREE.Object3D | null>;
  boomCylB2: MutableRefObject<THREE.Object3D | null>;
  armCylA: MutableRefObject<THREE.Object3D | null>;
  armCylB: MutableRefObject<THREE.Object3D | null>;
  bucketCylA: MutableRefObject<THREE.Object3D | null>;
  bucketCylB: MutableRefObject<THREE.Object3D | null>;
  linkage?: LinkageRefs;
}

/**
 * Extrudes a 2D side-profile shape defined in (z, y) coordinates (where shape.x = +Z forward
 * and shape.y = +Y up) symmetrically around X = 0.
 */
export function createSideProfileGeometry(
  shape: THREE.Shape,
  width: number,
  bevelSize = 0.02,
  bevelSegments = 2
): THREE.ExtrudeGeometry {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: bevelSize > 0,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments,
    curveSegments: 18,
  });
  geo.translate(0, 0, -width * 0.5);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}
