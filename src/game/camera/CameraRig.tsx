import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { YUMBO_PIVOTS } from '../../config/yumboSpecs';
import { freeOrbitRuntime, telemetryRuntime } from '../../stores/runtimeRefs';
import { useGameStore } from '../../stores/useGameStore';
import { clamp } from '../../input/inputMapper';

const _desiredPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _currentTarget = new THREE.Vector3(0, 1.5, 2);
const _offset = new THREE.Vector3();
const _cabinEye = new THREE.Vector3();
const _cabinLook = new THREE.Vector3();

export function CameraRig() {
  const { camera, gl } = useThree();
  const draggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const initializedRef = useRef(false);

  useEffect(() => {
    const dom = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      const { screen, cameraMode } = useGameStore.getState();
      if (screen !== 'playing' || cameraMode !== 'free_orbit') return;
      draggingRef.current = true;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
      freeOrbitRuntime.yaw -= dx * 0.007;
      freeOrbitRuntime.pitch = clamp(freeOrbitRuntime.pitch + dy * 0.006, 0.12, 1.35);
    };

    const onPointerUp = () => {
      draggingRef.current = false;
    };

    const onWheel = (e: WheelEvent) => {
      const { screen, cameraMode } = useGameStore.getState();
      if (screen !== 'playing' || cameraMode !== 'free_orbit') return;
      freeOrbitRuntime.distance = clamp(freeOrbitRuntime.distance + e.deltaY * 0.008, 4.5, 20);
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
    };
  }, [gl]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const { screen, cameraMode } = useGameStore.getState();
    const upperPos = telemetryRuntime.upperBodyPos;
    const upperQuat = telemetryRuntime.upperBodyQuat;
    const tipPos = telemetryRuntime.bucketTipWorldPos;

    if (!initializedRef.current) {
      initializedRef.current = true;
      camera.position.set(-4, 5.5, -7);
      _currentTarget.set(0, 1.5, 2);
      camera.lookAt(_currentTarget);
    }

    let smoothLambda = 6.5;

    if (screen !== 'playing') {
      // Title / Stage Select gentle orbiting showcase
      const t = state.clock.elapsedTime * 0.22;
      _desiredPos.set(
        upperPos.x + Math.sin(t) * 8.5,
        upperPos.y + 3.4 + Math.sin(t * 0.7) * 0.5,
        upperPos.z + Math.cos(t) * 8.5
      );
      _desiredTarget.set(upperPos.x, upperPos.y + 0.9, upperPos.z + 1.2);
      smoothLambda = 4.0;
    } else if (cameraMode === 'fps_cabin') {
      _cabinEye.set(...YUMBO_PIVOTS.CABIN_EYE_LOCAL).applyQuaternion(upperQuat).add(upperPos);
      _cabinLook.set(0.35, 1.15, 4.8).applyQuaternion(upperQuat).add(upperPos);
      _desiredPos.copy(_cabinEye);
      _desiredTarget.copy(_cabinLook);
      smoothLambda = 24.0;
    } else if (cameraMode === 'bucket_focus') {
      _offset.set(-4.2, 3.8, -1.6).applyQuaternion(upperQuat);
      _desiredPos.copy(upperPos).add(_offset);
      _desiredTarget.copy(tipPos).add(new THREE.Vector3(0, 0.35, 0));
      smoothLambda = 7.5;
    } else if (cameraMode === 'free_orbit') {
      const { yaw, pitch, distance } = freeOrbitRuntime;
      _desiredTarget.set(upperPos.x, upperPos.y + 0.9, upperPos.z);
      _desiredPos.set(
        _desiredTarget.x + Math.sin(yaw) * Math.cos(pitch) * distance,
        _desiredTarget.y + Math.sin(pitch) * distance,
        _desiredTarget.z + Math.cos(yaw) * Math.cos(pitch) * distance
      );
      smoothLambda = 10.0;
    } else {
      // tps_follow (default)
      _offset.set(-3.0, 5.2, -7.2).applyQuaternion(upperQuat);
      _desiredPos.copy(upperPos).add(_offset);
      _desiredTarget.set(0, 0.85, 3.2).applyQuaternion(upperQuat).add(upperPos);
      smoothLambda = 5.5;
    }

    // Clamp above ground for exterior views
    if (cameraMode !== 'fps_cabin' || screen !== 'playing') {
      _desiredPos.y = Math.max(0.8, _desiredPos.y);
    }

    const alpha = 1 - Math.exp(-smoothLambda * dt);
    camera.position.lerp(_desiredPos, alpha);
    _currentTarget.lerp(_desiredTarget, alpha);
    camera.lookAt(_currentTarget);
  });

  return null;
}
