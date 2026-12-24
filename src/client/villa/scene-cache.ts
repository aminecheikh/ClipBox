import { createVillaScene, type VillaInput, type VillaScene } from '../../scenes/villa/scene.ts';

let last: { key: string; scene: VillaScene } | null = null;

/** Drawing the villa takes a moment, so coming back from another page uses the last one again. */
export function sceneFor(input: VillaInput): VillaScene {
  const key = JSON.stringify(input);
  if (last?.key !== key) last = { key, scene: createVillaScene(input) };
  return last.scene;
}
