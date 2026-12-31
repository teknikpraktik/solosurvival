import { RECORDING_VERSION } from "./voice-manifest";

/** "?v=<content hash>" for a recorded file (they are cached for a week under a fixed name), nothing for one that is not recorded. */
export const recordingQuery = (campaignId: string, id: string): string => {
  const v = RECORDING_VERSION[campaignId]?.[id];
  return v ? `?v=${v}` : "";
};
