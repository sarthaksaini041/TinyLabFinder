// ISO 3166-1 codes for EEA member states, the UK and Switzerland.
const CONSENT_COUNTRIES = new Set("AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE GB CH".split(" "));

export function consentRegion(country: string | null): "regulated" | "other" | "unknown" {
  const code = country?.trim().toUpperCase();
  if (!code || !/^[A-Z]{2}$/.test(code) || code === "XX") return "unknown";
  return CONSENT_COUNTRIES.has(code) ? "regulated" : "other";
}
