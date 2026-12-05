import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { GRAPHICS_PRESETS } from '../config/graphicsPresets';
import { useGameStore } from '../stores/useGameStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { CameraRig } from './camera/CameraRig';
import { MissionManager } from './mission/MissionManager';
import { ModelViewerScene } from './viewer/ModelViewerScene';

export function GameCanvas() {
  const graphicsQuality = useSettingsStore((s) => s.graphicsQuality);
  const preset = GRAPHICS_PRESETS[graphicsQuality];
  const sessionKey = useGameStore((s) => s.sessionKey);
  const playStatus = useGameStore((s) => s.playStatus);
  const screen = useGameStore((s) => s.screen);

  const physicsPaused = screen === 'playing' && playStatus !== 'running';

  return (
    <div className="fixed inset-0 w-full h-full">
      <Canvas
        shadows={preset.shadows}
        dpr={preset.dpr}
        camera={{ fov: 50, near: 0.1, far: 140, position: [-4, 5.5, -7] }}
        gl={{ antialias: preset.antialias, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          const canvas = gl.domElement;
          canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            useGameStore.getState().setWebglLost(true);
          });
          canvas.addEventListener('webglcontextrestored', () => {
            useGameStore.getState().setWebglLost(false);
          });
        }}
      >
        <Suspense fallback={null}>
          {screen === 'model_viewer' ? (
            <ModelViewerScene />
          ) : (
            <>
              <CameraRig />
              <Physics gravity={[0, -9.81, 0]} timeStep={1 / 60} paused={physicsPaused}>
                <MissionManager key={sessionKey} />
              </Physics>
            </>
          )}
        </Suspense>
      </Canvas>
    </div>
  );
}
