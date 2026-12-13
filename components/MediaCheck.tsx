"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { mediaModelFromSearch } from "../lib/media-deeplink";
import { CPUS } from "../data/cpus";
import { mediaHardwarePath, SOURCE_CODECS, type SourceCodec } from "../lib/media-check";

const PLAYBACK = {
  direct: ["Direct Play", "Neither audio nor video is converted. This session is not evidence that a faster video engine is needed."],
  remux: ["Remux", "Only the container changes. The video and audio streams are copied; this is not a video transcode."],
  stream: ["Direct Stream", "Jellyfin converts audio while copying the video. A different video encoder is not the first thing to investigate for this session."],
  transcode: ["Transcode", "Jellyfin is converting video. Check the reported reason, source codec and exact CPU below. This label alone does not prove hardware acceleration is working."],
} as const;
type PlaybackMode = keyof typeof PLAYBACK;
type Choice = { slug: string; name: string; cpus: string[] };

export function MediaCheck({ models }: { models: Choice[] }) {
  const [playback, setPlayback] = useState<PlaybackMode | "">("");
  const syncedModel = useRef<string | null>(null);
  const modelControl = useRef<HTMLSelectElement>(null);
  const sourceControl = useRef<HTMLSelectElement>(null);
  const sessionControl = useRef<HTMLSelectElement>(null);
  const [slug, setSlug] = useState("");
  const [cpuId, setCpuId] = useState("");
  const [codec, setCodec] = useState<SourceCodec>("hevc10");
  const model = models.find((option) => option.slug === slug);
  const cpu = model?.cpus.includes(cpuId) ? CPUS[cpuId] : undefined;
  const result = cpu ? mediaHardwarePath(cpu.igpuFamily, codec) : null;

  function updateModelParam(next: string) {
    syncedModel.current = next;
    const url = new URL(window.location.href);
    if (next) url.searchParams.set("model", next); else url.searchParams.delete("model");
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
  }

  useEffect(() => {
    const sync = () => {
      const search = new URLSearchParams(window.location.search);
      const requested = mediaModelFromSearch(search, models);
      const next = requested?.slug ?? "";
      const sameModel = syncedModel.current === next;
      if (!requested && search.has("model")) updateModelParam("");
      if (sameModel) return;
      syncedModel.current = next;
      setSlug(next);
      setCpuId(requested?.cpus.length === 1 ? requested.cpus[0] : "");
      setCodec("hevc10");
    };
    // Native selects are usable before the client bundle arrives. A real
    // selection takes precedence over a deep link on first load only.
    if (syncedModel.current === null) {
      const early = models.find(item => item.slug === modelControl.current?.value);
      if (early) {
        updateModelParam(early.slug);
        setSlug(early.slug);
        setCpuId(early.cpus.length === 1 ? early.cpus[0] : "");
      } else {
        sync();
      }
      const source = SOURCE_CODECS.find(item => item.value === sourceControl.current?.value);
      if (source) setCodec(source.value);
      const method = sessionControl.current?.value;
      if (method && Object.hasOwn(PLAYBACK, method)) setPlayback(method as PlaybackMode);
    } else {
      sync();
    }
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [models]);

  return (
    <section id="media-check" className="panel field" style={{ scrollMarginTop: "80px" }} aria-labelledby="media-check-title">
      <h2 id="media-check-title" style={{ marginTop: 0 }}>Check hardware decoding and H.264 output</h2>
      <p className="small">Pick the full CPU number from the seller’s listing or BIOS photo, not just “Core i5.” Check the source codec and bit depth in your media player’s file information.</p>
      <details>
        <summary>Does my Jellyfin session need video transcoding?</summary>
        <p className="small">Play the file on the client you care about, then look at that session in the Jellyfin dashboard. Use the playback method shown there, not the file extension.</p>
        <div className="field">
          <label htmlFor="media-session-method">Jellyfin playback method</label>
          <select id="media-session-method" ref={sessionControl} value={playback} onChange={e => setPlayback(e.currentTarget.value as PlaybackMode | "")}>
            <option value="">Unknown or not checked</option>
            {Object.entries(PLAYBACK).map(([value, choice]) => <option key={value} value={value}>{choice[0]}</option>)}
          </select>
        </div>
        <p className="small" role="status">{playback ? PLAYBACK[playback][1] : "No session result yet. One playback method does not predict what another file or client will need."}</p>
        <p className="small"><a href="https://jellyfin.org/docs/general/server/transcoding/#types-of-transcoding">Jellyfin’s playback method definitions</a></p>
      </details>
      <div className="two-col">
        <div className="field">
          <label htmlFor="media-model">Mini PC model</label>
          <select id="media-model" ref={modelControl} value={slug} onChange={(event) => {
            setSlug(event.currentTarget.value);
            updateModelParam(event.currentTarget.value);
            const next = models.find((item) => item.slug === event.currentTarget.value);
            setCpuId(next?.cpus.length === 1 ? next.cpus[0] : "");
          }}>
            <option value="">Choose a model</option>
            {models.map((option) => <option key={option.slug} value={option.slug}>{option.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="media-cpu">Exact CPU</label>
          <select id="media-cpu" value={cpuId} disabled={!model} onChange={(event) => setCpuId(event.currentTarget.value)}>
            <option value="">{model ? "Choose the CPU in the listing" : "Choose a model first"}</option>
            {model?.cpus.map((id) => <option key={id} value={id}>{CPUS[id].name}</option>)}
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="media-source">Source video codec</label>
        <select id="media-source" ref={sourceControl} value={codec} onChange={(event) => setCodec(event.currentTarget.value as SourceCodec)}>
          {SOURCE_CODECS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      {(codec === "hevc8" || codec === "hevc10") && <p className="small muted">Use the bit depth from the file’s video track, not its extension. A 6th-gen Core i5-6500T can hardware-decode 8-bit HEVC Main, but not Main 10 in the same fixed-function hardware. <a href="https://jellyfin.org/docs/general/administration/hardware-acceleration/intel/">Jellyfin’s Intel codec support guide</a>.</p>}
      <div><button type="button" className="btn" disabled={!slug && codec === "hevc10"} onClick={() => {
        setSlug("");
        setCpuId("");
        setCodec("hevc10");
        updateModelParam("");
        modelControl.current?.focus();
      }}>Reset hardware check</button></div>
      <div aria-live="polite" className="small">
        {result ? (
          <>
            <p><strong>{result.engine}</strong></p>
            <ul>
              <li>Decode the selected source codec in hardware: <strong>{result.sourceDecode ? "Yes" : "No"}</strong></li>
              <li>Encode the H.264 output in hardware: <strong>{result.h264Encode ? "Yes" : "No"}</strong></li>
            </ul>
            <p>{result.sourceDecode && result.h264Encode
              ? "Both video stages have hardware support on paper. Verify that your server actually uses the video engine."
              : "At least one video stage lacks hardware support. If conversion is required, the affected stage may use the CPU."}</p>
          </>
        ) : (
          <p>{model ? "If the exact CPU is missing, don’t assume the result for a different CPU applies." : "Choose a model and exact CPU to see the hardware result."}</p>
        )}
      </div>
      <p className="small muted">This checks the CPU’s integrated graphics and an H.264 transcode, not Direct Play, HDR tone mapping, or the number of simultaneous streams.</p>
      {model && <Link href={`/models/${model.slug}`}>View {model.name} specs</Link>}
    </section>
  );
}
