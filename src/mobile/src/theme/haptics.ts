import * as Haptics from 'expo-haptics';

/** A light tick for a main action or a change of tab. Phones without a motor ignore it. */
export function tick() {
  Haptics.selectionAsync().catch(() => {});
}
