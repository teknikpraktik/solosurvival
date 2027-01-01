/**
 * Mission and chapter pictures that are still to be made. A definition names both the picture it should have (`art`, `coverArt`) and the
 * existing one it uses until then (`image`, `cover`). Which of the new ones exist is in art-manifest.ts, written by
 * `npm run campaign:voice` from what is in /public: put the file in place, run it, and the game uses it.
 */
import { AVAILABLE_ART } from "./art-manifest";

export const effectiveImage = (fallback: string, art: string | undefined, available: readonly string[] = AVAILABLE_ART): string => (art && available.includes(art) ? art : fallback);
