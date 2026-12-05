import { inputRuntime, type RawStickInput } from '../stores/runtimeRefs';
import { useGameStore } from '../stores/useGameStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { audioController } from '../audio/AudioController';
import { clamp, mapSticksToCommand } from './inputMapper';

class InputManager {
  private pressedKeys = new Set<string>();
  private keyLeft: RawStickInput = { x: 0, y: 0 };
  private keyRight: RawStickInput = { x: 0, y: 0 };
  private initialized = false;

  init(): () => void {
    if (this.initialized) return () => {};
    this.initialized = true;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const code = e.code;

      // Global shortcuts during play
      const gameState = useGameStore.getState();
      if (gameState.screen === 'playing') {
        if (code === 'Space' || code === 'Tab') {
          e.preventDefault();
          if (gameState.playStatus === 'running') {
            gameState.toggleControlMode();
            audioController.playModeSwitch();
            const nextMode = useGameStore.getState().controlMode;
            gameState.showToast(
              nextMode === 'drive' ? '走行モードに切替' : '作業モードに切替',
              'info'
            );
          }
          return;
        }
        if (code === 'KeyC') {
          if (gameState.playStatus === 'running') {
            gameState.cycleCameraMode();
          }
          return;
        }
        if (code === 'Escape') {
          if (gameState.playStatus === 'running') {
            gameState.pauseGame('manual');
          } else if (gameState.playStatus === 'paused' && gameState.pauseReason === 'manual') {
            gameState.resumeGame();
          }
          return;
        }
      }

      this.pressedKeys.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      this.pressedKeys.delete(e.code);
    };

    const onBlur = () => {
      this.pressedKeys.clear();
      this.keyLeft = { x: 0, y: 0 };
      this.keyRight = { x: 0, y: 0 };
      inputRuntime.leftStick = { x: 0, y: 0 };
      inputRuntime.rightStick = { x: 0, y: 0 };
      inputRuntime.activeLeftStick = { x: 0, y: 0 };
      inputRuntime.activeRightStick = { x: 0, y: 0 };
      inputRuntime.touchActiveLeft = false;
      inputRuntime.touchActiveRight = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      this.initialized = false;
    };
  }

  private approach(current: number, target: number, dt: number): number {
    const rate = target === 0 ? 12 : 7; // ~0.14s ramp-up
    const alpha = 1 - Math.exp(-rate * dt);
    const next = current + (target - current) * alpha;
    return Math.abs(next) < 0.005 && target === 0 ? 0 : next;
  }

  private pollKeyboard(dt: number): { left: RawStickInput; right: RawStickInput } {
    const k = this.pressedKeys;
    const targetLeftX = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0);
    const targetLeftY = (k.has('KeyW') ? 1 : 0) - (k.has('KeyS') ? 1 : 0);

    const targetRightX =
      (k.has('ArrowRight') || k.has('KeyL') ? 1 : 0) -
      (k.has('ArrowLeft') || k.has('KeyJ') ? 1 : 0);
    const targetRightY =
      (k.has('ArrowUp') || k.has('KeyI') ? 1 : 0) -
      (k.has('ArrowDown') || k.has('KeyK') ? 1 : 0);

    this.keyLeft.x = this.approach(this.keyLeft.x, targetLeftX, dt);
    this.keyLeft.y = this.approach(this.keyLeft.y, targetLeftY, dt);
    this.keyRight.x = this.approach(this.keyRight.x, targetRightX, dt);
    this.keyRight.y = this.approach(this.keyRight.y, targetRightY, dt);

    return { left: this.keyLeft, right: this.keyRight };
  }

  private pollGamepad(): { left: RawStickInput; right: RawStickInput } | null {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return null;
    const pads = navigator.getGamepads();
    for (let i = 0; i < pads.length; i++) {
      const pad = pads[i];
      if (!pad || !pad.connected) continue;
      return {
        left: {
          x: clamp(pad.axes[0] ?? 0, -1, 1),
          y: clamp(-(pad.axes[1] ?? 0), -1, 1),
        },
        right: {
          x: clamp(pad.axes[2] ?? 0, -1, 1),
          y: clamp(-(pad.axes[3] ?? 0), -1, 1),
        },
      };
    }
    return null;
  }

  update(dt: number): void {
    const game = useGameStore.getState();
    const settings = useSettingsStore.getState();

    const kb = this.pollKeyboard(dt);
    const gp = this.pollGamepad();

    const mergedLeft: RawStickInput = {
      x: inputRuntime.touchActiveLeft
        ? inputRuntime.leftStick.x
        : Math.abs(gp?.left.x ?? 0) > 0.12
          ? gp!.left.x
          : kb.left.x,
      y: inputRuntime.touchActiveLeft
        ? inputRuntime.leftStick.y
        : Math.abs(gp?.left.y ?? 0) > 0.12
          ? gp!.left.y
          : kb.left.y,
    };

    const mergedRight: RawStickInput = {
      x: inputRuntime.touchActiveRight
        ? inputRuntime.rightStick.x
        : Math.abs(gp?.right.x ?? 0) > 0.12
          ? gp!.right.x
          : kb.right.x,
      y: inputRuntime.touchActiveRight
        ? inputRuntime.rightStick.y
        : Math.abs(gp?.right.y ?? 0) > 0.12
          ? gp!.right.y
          : kb.right.y,
    };

    inputRuntime.activeLeftStick.x = mergedLeft.x;
    inputRuntime.activeLeftStick.y = mergedLeft.y;
    inputRuntime.activeRightStick.x = mergedRight.x;
    inputRuntime.activeRightStick.y = mergedRight.y;

    inputRuntime.command = mapSticksToCommand(
      mergedLeft,
      mergedRight,
      game.controlMode,
      settings.controlPattern,
      settings.driveModeType,
      settings.invertBoomY,
      settings.stickSensitivity
    );
  }
}

export const inputManager = new InputManager();
