export function jsonError(message: string, status: number) {
  return Response.json({ error: message }, {
    status,
    headers: { "Cache-Control": "no-store" }
  });
}

export function noStoreHeaders() {
  return { "Cache-Control": "private, no-store, max-age=0" };
}