/**
 * The voices of REGENESIS, shared by its chapters: one voice per person, the same in every chapter. Watchtower's, Raven Two's and the
 * narrator's ElevenLabs voices are chosen and recorded; the others have a description and no voice yet, and are shown as text until they do.
 */
import type { CampaignDef, Speaker } from "./types";

const WATCHTOWER_ID = "Qbw4VpyUrHEG7NigKzty";

export const watchtower = (voice: string): Speaker => ({ id: "watchtower", name: "WATCHTOWER", elevenLabsVoiceId: WATCHTOWER_ID, radio: "ground", voice: `Radio operator, woman in her forties. ${voice}` });

export const RAVEN: Speaker = {
  id: "raven", name: "RAVEN TWO", elevenLabsVoiceId: "SAxJUlDKRc79XAyeWyMu", radio: "aircraft",
  voice: "Helicopter pilot, man. Clipped aviation radio, rotor noise behind the voice. Matter-of-fact, never hurried until the landing.",
};

/** One of the eleven from the cellar, who speaks for the group from mission 01 to 13. Never named. */
export const SURVIVOR: Speaker = {
  id: "survivor", name: "SURVIVOR", radio: "ground",
  voice: "One of the eleven from the cellar, the one who talks for the group. A man in his fifties, ordinary and worn, slight local accent, used to speaking quietly. Warm underneath the fear. Must be recognised at once after weeks away, through a door, on a bad recording and face to face: pick a voice with a grain of its own. Generate clean; the radio and recording treatment is added afterwards.",
};

export const ELENA: Speaker = {
  id: "elena", name: "ELENA VOSS", radio: "ground",
  voice: "Researcher, woman around fifty-five. Precise, low, educated, a trace of a central European accent. Controlled because she has to be; exhausted by it. Takes responsibility without asking for sympathy. Must not be possible to mistake for Watchtower: darker, slower, drier. Generate clean; the radio and recording treatment is added afterwards.",
};

/** The anonymous receiver outside the region (mission 14). Three short lines, never explained. */
export const UNKNOWN_STATION: Speaker = {
  id: "unknown", name: "UNKNOWN STATION", radio: "ground",
  voice: "A receiving operator very far away. Neutral international English, any gender, level and careful. Long-distance shortwave: thin, drifting. Generate clean; the radio treatment is added afterwards.",
};

/** Reads the screens between missions, in every chapter. */
export const NARRATOR: NonNullable<CampaignDef["narrator"]> = {
  elevenLabsVoiceId: "Vep3bcB7LhKa3wfjMiI6",
  voice: "Narrator, man, deep and low. Reads the story between missions like a film's opening: unhurried, grave, never theatrical. Clean studio voice, no radio.",
};
