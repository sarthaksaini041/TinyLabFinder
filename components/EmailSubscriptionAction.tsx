"use client";

import { useEffect, useState } from "react";
import { postJson } from "./auth/api";

export function EmailSubscriptionAction({ action, type }: { action: "confirm" | "unsubscribe"; type: "alert" | "digest" }) {
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  useEffect(() => {
    setToken(new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "");
  }, []);

  async function submit() {
    setBusy(true);
    setMessage("");
    const result = await postJson(action === "confirm" ? "/api/email-subscriptions/confirm" : "/api/digest/unsubscribe", { type, token });
    if (result.data.ok) {
      setDone(true);
      history.replaceState(null, "", window.location.pathname);
      setMessage(action === "unsubscribe" ? "You are unsubscribed from the weekly price digest." : type === "alert" ? "Your price alert is active." : "You are subscribed to the weekly price digest.");
    } else {
      setMessage(result.data.error || "Something went wrong. Please try again.");
    }
    setBusy(false);
  }

  return (
    <>
      {token && !done && (
        <button type="button" className="btn btn--primary" disabled={busy} onClick={submit}>
          {busy ? "Working…" : action === "unsubscribe" ? "Unsubscribe" : type === "alert" ? "Confirm price alert" : "Confirm weekly digest"}
        </button>
      )}
      {!token && !done && <p>Open the link from your email to continue.</p>}
      {message && <p role="status" className={done ? "notice notice--ok" : "notice notice--err"}>{message}</p>}
    </>
  );
}
