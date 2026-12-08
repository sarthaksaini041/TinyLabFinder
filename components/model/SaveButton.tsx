"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { errorsFrom, postJson } from "../auth/api";

type State = "loading" | "anon" | "saved" | "unsaved" | "error";

/** Save/unsave a model to the signed-in user's watchlist. */
export function SaveButton({ slug }: { slug: string }) {
  return <SaveControl key={slug} slug={slug} />;
}

function SaveControl({ slug }: { slug: string }) {
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/saved", { signal: controller.signal, cache: "no-store" }).then(async (response) => {
      if (!response.ok) throw new Error("Could not load saved models");
      const value = await response.json() as { signedIn: boolean; saved: string[] };
      if (!controller.signal.aborted) setState(!value.signedIn ? "anon" : value.saved.includes(slug) ? "saved" : "unsaved");
    }).catch(() => { if (!controller.signal.aborted) setState("error"); });
    return () => controller.abort();
  }, [slug, attempt]);

  if (state === "error") return <button className="btn" type="button" onClick={() => {
    setState("loading");
    setAttempt((n) => n + 1);
  }}>Couldn&apos;t load saved status. Retry</button>;
  if (state === "loading") return <span className="btn" aria-hidden="true" style={{ visibility: "hidden" }}>☆ Save model</span>;
  if (state === "anon") return <Link className="btn" prefetch={false} href={`/login?next=/models/${slug}`}>☆ Log in to save</Link>;
  const saved = state === "saved";
  return (
    <>
      <button type="button" className="btn" aria-pressed={saved} disabled={busy}
        onClick={async () => {
          setBusy(true);
          setNotice("");
          const response = await postJson("/api/saved", { slug, saved: !saved });
          setBusy(false);
          if (response.data.ok) setState(saved ? "unsaved" : "saved");
          else if (response.status === 401) setState("anon");
          else setNotice(errorsFrom(response).form ?? "Could not update saved models. Try again.");
        }}>
        {saved ? "★ Saved" : "☆ Save model"}
      </button>
      {notice && <span role="alert" className="small">{notice}</span>}
    </>
  );
}
