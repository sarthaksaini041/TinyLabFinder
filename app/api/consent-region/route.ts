// Proxy normalizes the deployment's geo header before this request reaches the route.
// Keep location data out of the shared page cache.
export function GET(req: Request) {
  const region = req.headers.get("x-tlf-consent-region");
  return Response.json({ region: region === "regulated" || region === "other" ? region : "unknown" }, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
