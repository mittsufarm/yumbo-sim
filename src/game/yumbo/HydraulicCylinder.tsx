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
          <mesh position={[0, 0, tubeLength * 0.5]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[tubeRadius, tubeRadius, tubeLength, 10]} />
            <meshStandardMaterial color={tubeColor} roughness={0.45} metalness={0.5} />
          </mesh>
          <mesh position={[0, 0, tubeLength]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[tubeRadius * 1.15, tubeRadius * 1.15, 0.08, 10]} />
            <meshStandardMaterial color="#16181a" roughness={0.35} metalness={0.7} />
          </mesh>
        </group>

        <group ref={rodGroupRef}>
          <mesh position={[0, 0, rodLength * 0.5]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[rodRadius, rodRadius, rodLength, 10]} />
            <meshStandardMaterial color="#d8dfe6" roughness={0.18} metalness={0.92} />
          </mesh>
        </group>
      </group>
    );
  }
);
