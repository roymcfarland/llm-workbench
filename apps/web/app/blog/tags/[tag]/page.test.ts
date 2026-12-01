import { describe, expect, it, vi } from "vitest";

import { getAllTags, MIN_POSTS_FOR_INDEXED_TAG } from "@/lib/blog";

import { generateMetadata } from "./page";

vi.mock("@/lib/site", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/site")>()),
  siteOrigin: async () => "https://www.llmworkbench.io",
}));

async function metadataFor(slug: string) {
  return generateMetadata({ params: Promise.resolve({ tag: slug }) });
}

describe("blog tag page metadata", () => {
  it("keeps topics with enough posts indexable", async () => {
    const big = getAllTags().find(
      (t) => t.count >= MIN_POSTS_FOR_INDEXED_TAG,
    );
    expect(big).toBeDefined();
    const metadata = await metadataFor(big!.slug);
    expect(metadata.robots).toBeUndefined();
    expect(metadata.alternates?.canonical).toBe(`/blog/tags/${big!.slug}`);
  });

  it("marks thin topics noindex but keeps their links followed", async () => {
    const thin = getAllTags().filter(
      (t) => t.count < MIN_POSTS_FOR_INDEXED_TAG,
    );
    expect(thin.length).toBeGreaterThan(0);
    for (const tag of thin) {
      const metadata = await metadataFor(tag.slug);
      expect(metadata.robots, tag.slug).toEqual({
        index: false,
        follow: true,
      });
    }
  });
});
