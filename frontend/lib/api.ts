export type Destination = { slug: string; name: string; country: string; hero: string; cards: string[] };

// NEXT_PUBLIC_ values are baked in at BUILD time: redeploy after changing them.
const configured = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
const API_URL = configured || (process.env.NODE_ENV === "development" ? "http://localhost:10000" : "");

export const apiUrl = (path: string) => `${API_URL}${path}`;

export async function fetchShowcase(signal: AbortSignal): Promise<Destination[]> {
  if (!API_URL) throw new Error("NEXT_PUBLIC_API_URL was not set when this site was built.");
  const res = await fetch(apiUrl("/api/destinations/showcase"), { signal });
  if (!res.ok) throw new Error(`The API returned status ${res.status}.`);
  const data: unknown = await res.json();
  if (!Array.isArray(data)) throw new Error("The API returned an unexpected response.");
  return (data as Destination[]).map((d) => ({ ...d, hero: apiUrl(d.hero), cards: d.cards.map(apiUrl) }));
}