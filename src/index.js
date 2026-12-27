import { change, view } from "./room.js";
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Cache-Control": "no-store",
};
const url = Deno.env.get("SUPABASE_URL") + "/rest/v1/rooms";
const secret =
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ||
  JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default;
async function db(path, method = "GET", body = undefined) {
  const res = await fetch(url + path, {
    method,
    headers: {
      apikey: secret,
      ...(secret.startsWith("ey") ? { Authorization: "Bearer " + secret } : {}),
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    console.error("Room storage error", res.status);
    throw new Error("Room storage is unavailable.");
  }
  return (await res.json())[0];
}
function code() {
  return Array.from(
    crypto.getRandomValues(new Uint8Array(8)),
    (n) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[n % 32],
  ).join("");
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  const reply = (data, status = 200) =>
    Response.json(data, { status, headers });
  try {
    if (req.method !== "POST") return reply({ error: "Use POST" }, 405);
    const text = await req.text();
    if (text.length > 6500) return reply({ error: "Settings too large" }, 413);
    const { room, key, action } = JSON.parse(text);
    const start = action.type === "start";
    if (!start && !/^[A-Z2-9]{8}$/.test(room))
      return reply({ error: "Check the room code" }, 400);
    const id = start ? code() : room,
      path = "?code=eq." + id;
    for (let tries = 0; tries < 6; tries++) {
      const current = start ? null : await db(path);
      if (!start && !current)
        return reply({ error: "Room closed or code not found." }, 404);
      // Recheck on every optimistic write retry. A newly arrived score
      // must not turn Undo into a different action on another player's turn.
      if (current && action.seen != null && action.seen !== current.version)
        return reply(
          {
            ...view(current.state, key),
            room: id,
            version: current.version,
            stale: true,
          },
          409,
        );
      const state = change(current?.state, key, action);
      let version = (current?.version || 0) + 1;
      if (start) await db("", "POST", { code: id, state });
      else if (action.type === "read") version = current.version;
      else {
        const saved = await db(
          path + "&version=eq." + current.version,
          state ? "PATCH" : "DELETE",
          state
            ? { version, state, updated_at: new Date().toISOString() }
            : undefined,
        );
        if (!saved) continue;
      }
      return reply(
        state ? { ...view(state, key), version, room: id } : { closed: true },
      );
    }
    return reply({ error: "Busy room. Try again." }, 409);
  } catch (e) {
    return reply(
      { error: e instanceof TypeError ? "Invalid request." : e.message },
      400,
    );
  }
});
