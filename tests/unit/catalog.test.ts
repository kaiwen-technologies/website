import { describe, expect, it } from "vitest";
import { loadRecords } from "../../scripts/records.ts";
import { catalogProblems, isPublished, relatedProducts } from "../../src/lib/catalog.ts";
import { planJobs } from "../../src/integrations/sync.ts";
import { plainProductSchema } from "../../src/schemas/product.ts";
import { product } from "../fixtures/records.ts";

const note = { en: "n", tr: "n" };

describe("the catalog in this repository", () => {
  it("is valid", async () => {
    const { products } = await loadRecords();
    expect(products.length).toBeGreaterThan(0);
    expect(catalogProblems(products.map((data) => ({ file: data.id, data })))).toEqual([]);
  });
});

describe("catalog rules", () => {
  it("reports duplicates, unknown relations and a wrong file name", () => {
    const entries = [
      { file: "one", data: product("one", { related: [{ id: "ghost", note }] }) },
      { file: "two", data: product("two", { slug: "one", related: [{ id: "two", note }] }) },
      { file: "three", data: product("renamed") },
    ];
    expect(catalogProblems(entries)).toHaveLength(4);
  });
  it("rejects unknown fields and a missing translation", () => {
    const { tagline: _tagline, ...rest } = product("one");
    expect(plainProductSchema.safeParse({ ...rest, tagline: { en: "Only English" } }).success).toBe(false);
    expect(plainProductSchema.safeParse({ ...product("one"), secret: 1 }).success).toBe(false);
  });
});

describe("hidden products", () => {
  const open = product("open");
  const hidden = product("quiet", { visibility: "hidden", packages: [{ registry: "npm", name: "quiet", install: "x", role: note }] });
  it("are neither published nor requested from any provider", () => {
    expect([open, hidden].filter(isPublished)).toEqual([open]);
    expect(planJobs([open, hidden], [], {}).map((job) => job.key)).toEqual(["kaiwen-technologies/open"]);
  });
  it("never appear as a related product", () => {
    const linked = product("linked", { related: [{ id: "quiet", note }] });
    expect(relatedProducts(linked, [linked, open]).map((item) => item.product.id)).not.toContain("quiet");
  });
});

it("prefers explicit relations and otherwise uses category and tags", () => {
  const a = product("a", { tags: ["audio"] });
  const b = product("b", { tags: ["audio"] });
  const c = product("c");
  const d = product("d", { category: "models" });
  expect(relatedProducts(a, [a, b, c, d]).map((item) => item.product.id)).toEqual(["b", "c"]);
  const explicit = product("e", { related: [{ id: "d", note }] });
  expect(relatedProducts(explicit, [b, d, explicit])).toEqual([{ product: d, note }]);
});
