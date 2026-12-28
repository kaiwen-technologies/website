import type { ProductRecord } from "../schemas/product.ts";

type Checked = Pick<ProductRecord, "id" | "slug" | "visibility" | "related"> & { packages: { registry: string; name: string }[] };

/** Rules that span several records. Returns readable problems; an empty list means the catalog is valid. */
export function catalogProblems(entries: { file: string; data: Checked }[]): string[] {
  const problems: string[] = [];
  const ids = new Map<string, string>();
  const slugs = new Map<string, string>();
  const packages = new Map<string, string>();
  const claim = (seen: Map<string, string>, value: string, file: string, what: string) => {
    if (seen.has(value)) problems.push(`${file}: ${what} "${value}" is already used by ${seen.get(value)}`);
    else seen.set(value, file);
  };
  for (const { file, data } of entries) {
    if (data.id !== file) problems.push(`${file}: id "${data.id}" must match the file name`);
    claim(ids, data.id, file, "id");
    claim(slugs, data.slug, file, "slug");
    for (const item of data.packages) claim(packages, `${item.registry}:${item.name}`, file, "package");
  }
  for (const { file, data } of entries) {
    for (const { id } of data.related) {
      if (id === data.id) problems.push(`${file}: a product cannot be related to itself`);
      else if (!ids.has(id)) problems.push(`${file}: related product "${id}" does not exist`);
    }
  }
  return problems;
}

export const isPublished = (item: { visibility: string }) => item.visibility === "published";

interface Relatable {
  id: string;
  category: string;
  tags: string[];
  related: { id: string; note: { en: string; tr: string } }[];
}

/** Explicit relations first. Without any, up to `limit` published products that share a category or tag. */
export function relatedProducts<T extends Relatable>(product: T, published: T[], limit = 3): { product: T; note: { en: string; tr: string } | null }[] {
  const explicit = product.related.flatMap(({ id, note }) => {
    const match = published.find((item) => item.id === id);
    return match ? [{ product: match, note }] : [];
  });
  if (explicit.length > 0) return explicit.slice(0, limit);
  const score = (item: T) => (item.category === product.category ? 2 : 0) + item.tags.filter((tag) => product.tags.includes(tag)).length;
  return published
    .filter((item) => item.id !== product.id && score(item) > 0)
    .sort((a, b) => score(b) - score(a))
    .slice(0, limit)
    .map((item) => ({ product: item, note: null }));
}
