import type { IgpuFamily } from "../data/cpus";
import { MEDIA } from "./media";

export const SOURCE_CODECS = [
  { value: "hevc10", label: "10-bit HEVC (H.265 Main 10, 4:2:0)" },
  { value: "hevc8", label: "8-bit HEVC (H.265 Main, 4:2:0)" },
  { value: "av1", label: "AV1" },
  { value: "h264", label: "8-bit H.264 (AVC)" },
  { value: "h264high10", label: "10-bit H.264 (AVC High 10)" },
] as const;

export type SourceCodec = (typeof SOURCE_CODECS)[number]["value"];

/** An on-paper source decode and H.264 output check, not a playback estimate. */
export function mediaHardwarePath(family: IgpuFamily, source: SourceCodec) {
  const media = MEDIA[family];
  return { engine: media.label, sourceDecode: source === "h264high10" ? false : media.decode[source], h264Encode: media.encode.h264 };
}
