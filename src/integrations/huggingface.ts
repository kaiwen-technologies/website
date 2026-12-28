import { z } from "astro/zod";
import { trustedHubOwners } from "../config/sources.ts";
import { hubData, type HubData } from "../schemas/snapshot.ts";
import { getJson, type HttpOptions } from "./http.ts";

const apiItem = z.object({
  id: z.string(),
  private: z.boolean(),
  lastModified: z.string(),
  downloads: z.number(),
  likes: z.number(),
  cardData: z.object({ license: z.string().nullish(), license_name: z.string().nullish() }).nullish(),
});

export function normalizeHub(type: "model" | "dataset", payload: unknown): HubData {
  const item = apiItem.parse(payload);
  if (item.private) throw new Error(`${item.id} is private`);
  if (!(trustedHubOwners as readonly string[]).includes(item.id.split("/")[0]!)) throw new Error(`${item.id} is not from a trusted account`);
  return hubData.parse({
    id: item.id,
    type,
    url: `https://huggingface.co/${type === "dataset" ? "datasets/" : ""}${item.id}`,
    updatedAt: item.lastModified,
    license: item.cardData?.license_name ?? item.cardData?.license ?? null,
    metrics: { downloads: item.downloads, likes: item.likes, window: "last-month" },
  });
}

export const fetchHub = async (type: "model" | "dataset", id: string, options: HttpOptions = {}) =>
  normalizeHub(type, await getJson(`https://huggingface.co/api/${type}s/${id}`, options));
