import axios from "axios";

export async function resolveUserNames(usersUrl: string, ids: string[]) {
  const uniq = Array.from(new Set(ids.map(String).filter(Boolean)));
  if (!uniq.length) return new Map<string, string>();

  const res = await axios.get(`${usersUrl}/users/public`, {
    params: { ids: uniq.join(",") },
  });

  const map = new Map<string, string>();
  for (const u of res.data ?? []) map.set(String(u.userId), String(u.displayName));
  return map;
}
