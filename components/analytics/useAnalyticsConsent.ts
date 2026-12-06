"use client";

import { useEffect, useState } from "react";
import { CONSENT_EVENT, getConsentRegion, readConsent, type Consent } from "../../lib/consent";

export function useAnalyticsConsent() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let active = true;
    const choice = readConsent();
    if (choice) setOn(choice.analytics);
    else getConsentRegion().then((region) => {
      if (active) setOn(readConsent()?.analytics ?? region === "other");
    });
    const onChange = (e: Event) => setOn((e as CustomEvent<Consent>).detail.analytics);
    window.addEventListener(CONSENT_EVENT, onChange);
    return () => {
      active = false;
      window.removeEventListener(CONSENT_EVENT, onChange);
    };
  }, []);
  return on;
}
