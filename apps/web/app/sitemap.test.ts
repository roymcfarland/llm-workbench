import { describe, expect, it, vi } from "vitest";

import {
  getAllPostsForList,
  getAllTags,
  MIN_POSTS_FOR_INDEXED_TAG,
} from "@/lib/blog";

import { API_REFERENCE_SECTIONS } from "@/lib/landing/api-reference-sections";

import sitemap from "./sitemap";

vi.mock("@/lib/site", () => ({
  siteOrigin: async () => "https://www.llmworkbench.io",
}));

const ORIGIN = "https://www.llmworkbench.io";

describe("sitemap", () => {
  it("includes every API section just below the index priority", async () => {
    const entries = await sitemap();
    const index = entries.find((entry) => entry.url === `${ORIGIN}/docs/api`)!;
    expect(API_REFERENCE_SECTIONS).toHaveLength(8);
    for (const section of API_REFERENCE_SECTIONS) {
      const matches = entries.filter((entry) => entry.url === `${ORIGIN}/docs/api/${section.slug}`);
      expect(matches, section.slug).toHaveLength(1);
      expect(matches[0]!.priority).toBeLessThan(index.priority!);
      expect(matches[0]!.priority).toBeGreaterThan(0.7);
    }
  });

  it("submits only indexable HTML URLs", async () => {
    const entries = await sitemap();

    for (const entry of entries) {
      const pathname = new URL(entry.url).pathname;
      expect(pathname, entry.url).not.toMatch(/\.(?:xml|json|txt|md)$/);
      const isApiReferenceSection = API_REFERENCE_SECTIONS.some(
        (section) => pathname === `/docs/api/${section.slug}`,
      );
      if (!isApiReferenceSection) {
        expect(pathname, entry.url).not.toContain("/api/");
      }
      expect(pathname, entry.url).not.toContain("/.well-known/");
    }
  });

  it("includes only tags with enough posts for an indexable page", async () => {
    expect(MIN_POSTS_FOR_INDEXED_TAG).toBe(3);
    const entries = await sitemap();
    const expectedTagSlugs = new Set(
      getAllTags()
        .filter((tag) => tag.count >= MIN_POSTS_FOR_INDEXED_TAG)
        .map((tag) => tag.slug),
    );
    const sitemapTagSlugs = new Set(
      entries.flatMap((entry) => {
        const pathname = new URL(entry.url).pathname;
        const prefix = "/blog/tags/";
        return pathname.startsWith(prefix)
          ? [pathname.slice(prefix.length)]
          : [];
      }),
    );

    expect(sitemapTagSlugs).toEqual(expectedTagSlugs);
  });

  it("omits lastModified unless a content date is known", async () => {
    const entries = await sitemap();
    const byUrl = new Map(entries.map((entry) => [entry.url, entry]));

    for (const path of ["/", "/docs/protocol", "/runs/demo", "/faq"]) {
      const url = path === "/" ? `${ORIGIN}/` : `${ORIGIN}${path}`;
      expect(byUrl.get(url)?.lastModified).toBeUndefined();
    }

    expect(byUrl.get(`${ORIGIN}/blog`)?.lastModified).toBeDefined();

    for (const post of getAllPostsForList()) {
      expect(
        byUrl.get(`${ORIGIN}/blog/${post.slug}`)?.lastModified,
      ).toBeDefined();
    }
  });

  it("keeps the root and blog index in the sitemap", async () => {
    const entries = await sitemap();
    const urls = entries.map((entry) => entry.url);

    expect(urls).toContain(`${ORIGIN}/`);
    expect(urls).toContain(`${ORIGIN}/blog`);
  });
});
