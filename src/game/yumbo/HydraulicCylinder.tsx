import { useRef, forwardRef, useImperativeHandle } from 'react';
import * as THREE from 'three';

export interface HydraulicCylinderHandle {
  sync: (anchorA: THREE.Object3D | null, anchorB: THREE.Object3D | null) => void;
}

interface HydraulicCylinderProps {
  tubeLength?: number;
  rodLength?: number;
  tubeRadius?: number;
  rodRadius?: number;
  tubeColor?: string;
  rodEndColor?: string;
}

const _posA = new THREE.Vector3();
const _posB = new THREE.Vector3();

export const HydraulicCylinder = forwardRef<HydraulicCylinderHandle, HydraulicCylinderProps>(
  function HydraulicCylinder(
    {
      tubeLength = 1.25,
      rodLength = 1.2,
      tubeRadius = 0.065,
      rodRadius = 0.04,
      tubeColor = '#25282c',
      rodEndColor = '#25282c',
    },
    ref
  ) {
    const tubeGroupRef = useRef<THREE.Group>(null);
    const rodGroupRef = useRef<THREE.Group>(null);

    useImperativeHandle(ref, () => ({
      sync(anchorA, anchorB) {
        if (!anchorA || !anchorB || !tubeGroupRef.current || !rodGroupRef.current) return;
        anchorA.getWorldPosition(_posA);
        anchorB.getWorldPosition(_posB);

        tubeGroupRef.current.position.copy(_posA);
        tubeGroupRef.current.lookAt(_posB);

        rodGroupRef.current.position.copy(_posB);
        rodGroupRef.current.lookAt(_posA);
      },
    }));

    return (
      <group>
        <group ref={tubeGroupRef}>
          {/* Base clevis eye & pivot pin collar */}
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[tubeRadius * 1.1, tubeRadius * 1.1, tubeRadius * 2.1, 10]} />
            <meshStandardMaterial color={tubeColor} roughness={0.42} metalness={0.6} />
          </mesh>
          {/* Main hydraulic cylinder barrel */}
          <mesh position={[0, 0, tubeLength * 0.5]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[tubeRadius, tubeRadius, tubeLength, 12]} />
            <meshStandardMaterial color={tubeColor} roughness={0.42} metalness={0.55} />
          </mesh>
          {/* Hydraulic hose port nipples near barrel ends */}
          <mesh position={[0, tubeRadius * 1.05, Math.min(0.14, tubeLength * 0.16)]}>
            <cylinderGeometry args={[tubeRadius * 0.24, tubeRadius * 0.24, tubeRadius * 0.7, 8]} />
            <meshStandardMaterial color="#181b1f" roughness={0.35} metalness={0.75} />
          </mesh>
          <mesh position={[0, tubeRadius * 1.05, Math.max(tubeLength - 0.14, tubeLength * 0.84)]}>
            <cylinderGeometry args={[tubeRadius * 0.24, tubeRadius * 0.24, tubeRadius * 0.7, 8]} />
            <meshStandardMaterial color="#181b1f" roughness={0.35} metalness={0.75} />
          </mesh>
          {/* Gland nut / wiper seal collar */}
          <mesh position={[0, 0, tubeLength]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[tubeRadius * 1.18, tubeRadius * 1.18, 0.085, 12]} />
            <meshStandardMaterial color="#16181a" roughness={0.35} metalness={0.75} />
          </mesh>
          <mesh position={[0, 0, tubeLength + 0.045]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[rodRadius * 1.25, rodRadius * 1.25, 0.02, 12]} />
            <meshStandardMaterial color="#9aa3ad" roughness={0.22} metalness={0.9} />
          </mesh>
        </group>

        <group ref={rodGroupRef}>
          {/* Rod-end clevis eye */}
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[rodRadius * 1.45, rodRadius * 1.45, rodRadius * 2.4, 10]} />
            <meshStandardMaterial color={rodEndColor} roughness={0.45} metalness={0.6} />
          </mesh>
          {/* Bright chrome piston rod */}
          <mesh position={[0, 0, rodLength * 0.5]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[rodRadius, rodRadius, rodLength, 12]} />
            <meshStandardMaterial color="#e8eef4" roughness={0.12} metalness={0.96} />
          </mesh>
        </group>
      </group>
    );
  }
);
