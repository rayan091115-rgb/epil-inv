import { DEMO_USER, tables } from "./data";

/** Répond à la place de Supabase, en mémoire : rien n'est enregistré, tout revient au rechargement. */

const user = {
  ...DEMO_USER,
  aud: "authenticated",
  role: "authenticated",
  app_metadata: {},
  user_metadata: {},
  created_at: new Date().toISOString(),
};

const session = JSON.stringify({
  access_token: "demo",
  refresh_token: "demo",
  token_type: "bearer",
  expires_in: 31536000,
  expires_at: Math.floor(Date.now() / 1000) + 31536000,
  user,
});

export const demoStorage = {
  getItem: (key: string) => (key.endsWith("-auth-token") ? session : null),
  setItem: () => {},
  removeItem: () => {},
};

const json = (body: unknown, status = 200) =>
  new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "content-range": `0-0/${Array.isArray(body) ? body.length : 1}` },
  });

export const demoFetch: typeof fetch = async (input, init) => {
  const request = new Request(input, init);
  const url = new URL(request.url);

  if (url.pathname.startsWith("/auth/")) return json(user);

  const name = url.pathname.split("/").pop() ?? "";
  const rows = tables[name] ?? (tables[name] = []);
  const filters = [...url.searchParams].filter(([, value]) => /^(eq|in)\./.test(value));
  const matches = (row: Record<string, unknown>) =>
    filters.every(([key, value]) =>
      value.startsWith("eq.")
        ? String(row[key]) === value.slice(3)
        : value.slice(4, -1).split(",").includes(String(row[key])),
    );
  const single = request.headers.get("accept")?.includes("vnd.pgrst.object");
  const answer = (found: unknown[]) => (single ? json(found[0] ?? {}, found.length ? 200 : 406) : json(found));

  if (request.method === "POST") {
    const body = await request.json();
    const now = new Date().toISOString();
    const added = (Array.isArray(body) ? body : [body]).map((row) => ({
      id: crypto.randomUUID(),
      created_at: now,
      updated_at: now,
      ...row,
    }));
    rows.unshift(...added);
    return answer(added);
  }

  const found = rows.filter(matches);

  if (request.method === "PATCH") {
    const patch = await request.json();
    found.forEach((row) => Object.assign(row, patch, { updated_at: new Date().toISOString() }));
    return answer(found);
  }
  if (request.method === "DELETE") {
    tables[name] = rows.filter((row) => !matches(row));
    return json(null, 204);
  }
  return answer(found);
};
