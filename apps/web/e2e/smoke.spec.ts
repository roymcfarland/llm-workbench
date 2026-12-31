import { test, expect, type Locator, type Page } from "@playwright/test";

import { API_REFERENCE_SECTIONS } from "../lib/landing/api-reference-sections";

test.describe("Public smoke (no sign-in)", () => {
  test("unmatched dotted paths render a normal 404 without a Clerk error", async ({
    request,
  }) => {
    for (const path of ["/.env", "/some.file.txt"]) {
      const res = await request.get(path);
      expect(res.status()).toBe(404);
      const html = await res.text();
      expect(html).toContain("Not found");
      expect(html).not.toContain('E{\\"digest\\":');
    }
  });

  test("API index and sections stay below crawler limits with valid symbol links", async ({ request }) => {
    const pages = new Map<string, string>();
    for (const path of ["/docs/api", ...API_REFERENCE_SECTIONS.map((s) => `/docs/api/${s.slug}`)]) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
      const html = await res.text();
      expect(html, path).not.toContain("not yet generated");
      // Googlebot reads the first 2 MB. If this trips, split further rather than
      // raise the number; leave room for the reference to grow.
      expect(Buffer.byteLength(html, "utf8"), path).toBeLessThan(path === "/docs/api" ? 400_000 : 1_400_000);
      pages.set(path, html);
    }
    const index = pages.get("/docs/api")!;
    for (const packageName of ["runtime", "ui", "adapters-react", "ai-sdk", "mcp"]) {
      expect(index).toContain(`id="${packageName}"`);
    }
    const links = [...index.matchAll(/<a[^>]+href="(\/docs\/api\/[^"#]+)#([^"#]+)"/g)];
    expect(links.length).toBeGreaterThan(100);
    for (const [, path, id] of links) {
      expect(pages.get(path!), `${path}#${id}`).toContain(`id="${id}"`);
      expect(index).toContain(`id="${id}"`);
    }
  });

  test("an unknown API section returns 404", async ({ request }) => {
    expect((await request.get("/docs/api/not-a-section")).status()).toBe(404);
  });

  test("GET /docs redirects signed-out visitors to getting started", async ({ request }) => {
    const res = await request.get("/docs?utm_source=test", { maxRedirects: 0 });
    expect(res.status()).toBe(307);
    expect(res.headers()["location"]).toBe("/docs/getting-started?utm_source=test");
    expect((await request.get("/docs")).status()).toBe(200);
  });

  test("GET /api/health", async ({ request }) => {
    const res = await request.get("/api/health");
    expect(res.ok()).toBeTruthy();
    expect(res.status()).toBe(200);
    await expect(res.json()).resolves.toEqual({ ok: true });
  });

  test("GET /llms.txt (route handler, no document handshake)", async ({
    request,
  }) => {
    const res = await request.get("/llms.txt");
    expect(res.ok()).toBeTruthy();
    expect(res.status()).toBe(200);
    const text = await res.text();
    expect(text).toMatch(/LLM Workbench/);
    expect(text).toMatch(/Protocol overview/u);
  });

  test("GET / renders under strict CSP without script violations", async ({
    page,
  }) => {
    const cspViolations: string[] = [];
    await page.context().addCookies([
      {
        name: "__clerk_db_jwt",
        value: "e2e-dev-browser",
        domain: "localhost",
        path: "/",
        sameSite: "Lax",
      },
    ]);

    page.on("console", (msg) => {
      if (/Refused to (execute|load)[^]*script/i.test(msg.text())) {
        cspViolations.push(msg.text());
      }
    });

    const response = await page.goto("/");

    expect(response?.status()).toBe(200);
    expect(response?.headers()["content-security-policy"]).toContain(
      "'strict-dynamic'",
    );
    await expect(page.locator("body")).toBeVisible();
    expect(cspViolations).toEqual([]);
  });

  test("GET / loads fonts under CSP without font-src or style-src violations", async ({
    page,
  }) => {
    const cspViolations: string[] = [];
    const fontFailures: string[] = [];
    await page.context().addCookies([
      {
        name: "__clerk_db_jwt",
        value: "e2e-dev-browser",
        domain: "localhost",
        path: "/",
        sameSite: "Lax",
      },
    ]);

    page.on("console", (msg) => {
      const text = msg.text();
      if (
        /violates the following Content Security Policy/i.test(text) &&
        /font-src|style-src/i.test(text)
      ) {
        cspViolations.push(text);
      }
    });
    page.on("requestfailed", (request) => {
      if (request.resourceType() === "font") {
        fontFailures.push(`${request.url()}: ${request.failure()?.errorText}`);
      }
    });
    page.on("response", (response) => {
      if (response.request().resourceType() === "font" && !response.ok()) {
        fontFailures.push(`${response.url()}: HTTP ${response.status()}`);
      }
    });

    const response = await page.goto("/");
    await page.evaluate(() => document.fonts.ready);

    expect(response?.status()).toBe(200);
    expect(cspViolations).toEqual([]);
    expect(fontFailures).toEqual([]);
    const loadedFaces = await page.evaluate(
      () =>
        Array.from(document.fonts).filter((face) => face.status === "loaded")
          .length,
    );
    expect(loadedFaces).toBeGreaterThan(0);
  });

  test("GET /runs/demo renders the workbench under strict CSP without script or eval violations", async ({
    page,
  }) => {
    const scriptOrEvalViolations: string[] = [];
    await page.context().addCookies([
      {
        name: "__clerk_db_jwt",
        value: "e2e-dev-browser",
        domain: "localhost",
        path: "/",
        sameSite: "Lax",
      },
    ]);

    page.on("console", (msg) => {
      const text = msg.text();
      if (
        (/violates the following Content Security Policy/i.test(text) &&
          /script-src/i.test(text)) ||
        /Refused to evaluate|unsafe-eval|EvalError/i.test(text)
      ) {
        scriptOrEvalViolations.push(text);
      }
    });

    page.on("pageerror", (error) => {
      if (/Refused to evaluate|unsafe-eval|EvalError/i.test(error.message)) {
        scriptOrEvalViolations.push(error.message);
      }
    });

    const response = await page.goto("/runs/demo");
    const csp = response?.headers()["content-security-policy"];

    expect(response?.status()).toBe(200);
    expect(csp).toContain("'strict-dynamic'");
    expect(csp).not.toContain("'unsafe-eval'");
    await expect(page.getByText("Public demo")).toBeVisible();
    await expect(page.locator("h1").filter({ hasText: /^run_/ })).toBeVisible();
    expect(scriptOrEvalViolations).toEqual([]);
  });

  test("navigating to a new demo run via the header does not hang on hydration", async ({
    page,
  }) => {
    await page.context().addCookies([
      {
        name: "__clerk_db_jwt",
        value: "e2e-dev-browser",
        domain: "localhost",
        path: "/",
        sameSite: "Lax",
      },
    ]);

    await page.goto("/runs/demo?s=ring");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("Hydrating run…")).toHaveCount(0);

    await page.getByRole("link", { name: "Demo", exact: true }).first().click();
    await page.waitForURL("**/runs/demo");

    await expect(page.getByText("Hydrating run…")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});

test.describe("Home hero", () => {
  test.beforeEach(async ({ context, page }) => {
    await context.addCookies([
      {
        name: "__clerk_db_jwt",
        value: "e2e-dev-browser",
        domain: "localhost",
        path: "/",
        sameSite: "Lax",
      },
    ]);
    await page.emulateMedia({ reducedMotion: "no-preference" });
  });

  test("headline and intro are visible without an entry animation", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    for (const text of [page.locator("#hero-heading"), page.locator("#hero-heading + p")]) {
      await expect(text).toHaveCSS("animation-name", "none");
      await expect(text).toHaveCSS("opacity", "1");
    }
  });

  for (const width of [1440, 1211, 1024, 768, 390]) {
    test(`all workflow steps and trace rows fit at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto("/");
      const figure = page.locator("figure").filter({ has: page.locator(".hero-step") });
      await expect(figure).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await expect(figure.locator(".hero-step > span:first-child")).toHaveText([
        "setCircuits", "power", "launch",
      ]);
      const measurements = await figure.evaluate((element) => {
        const outer = element.getBoundingClientRect();
        const inside = (node: Element) => {
          const box = node.getBoundingClientRect();
          return box.left >= outer.left && box.right <= outer.right &&
            box.top >= outer.top && box.bottom <= outer.bottom &&
            node.scrollWidth <= node.clientWidth + 1;
        };
        return {
          stepsFit: [...element.querySelectorAll(".hero-step")].every(inside),
          traceFits: [...element.querySelectorAll(".hero-trace, .hero-trace > span")].every(inside),
          traceRows: element.querySelectorAll(".hero-trace").length,
          wordsIntact: [...element.querySelectorAll(".hero-trace > span")].every((span) => {
            const text = span.firstChild;
            if (!text) return true;
            return [...(text.textContent ?? "").matchAll(/\S+/g)].every((word) => {
              const range = document.createRange();
              range.setStart(text, word.index);
              range.setEnd(text, word.index + word[0].length);
              return range.getClientRects().length === 1;
            });
          }),
          pageWidth: document.documentElement.scrollWidth,
          viewportWidth: window.innerWidth,
        };
      });
      expect(measurements.stepsFit).toBe(true);
      expect(measurements.traceFits).toBe(true);
      expect(measurements.wordsIntact).toBe(true);
      expect(measurements.traceRows).toBe(14);
      expect(measurements.pageWidth).toBeLessThanOrEqual(measurements.viewportWidth);
    });
  }

  test("home loads no React Flow or three.js script", async ({ page }) => {
    const scripts: Promise<{ url: string; body: string }>[] = [];
    page.on("response", (response) => {
      if (response.request().resourceType() === "script" && response.ok()) {
        scripts.push(response.text().then((body) => ({ url: response.url(), body })));
      }
    });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const loaded = await Promise.all(scripts);
    expect(loaded.length).toBeGreaterThan(0);
    for (const script of loaded) {
      expect(script.body, script.url).not.toContain("react-flow__");
      expect(script.body, script.url).not.toContain("Multiple instances of Three.js");
    }
    expect(await page.evaluate(() => "__THREE__" in window)).toBe(false);
  });

  test("reduced motion disables workflow highlights", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const steps = page.locator(".hero-step");
    await expect(steps).toHaveCount(3);
    for (const step of await steps.all()) {
      await expect(step).toHaveCSS("animation-name", "none");
    }
    for (const row of await page.locator(".hero-trace").all()) {
      await expect(row).toHaveCSS("animation-name", "none");
    }
  });
});

test.describe("Site background", () => {
  test.beforeEach(async ({ context }) => {
    await context.addCookies([
      {
        name: "__clerk_db_jwt",
        value: "e2e-dev-browser",
        domain: "localhost",
        path: "/",
        sameSite: "Lax",
      },
    ]);
  });

  const CANVAS = "[data-site-background] canvas";
  const snapshot = (page: Page) =>
    page.locator(CANVAS).evaluate((el) => (el as HTMLCanvasElement).toDataURL());

  for (const path of ["/", "/blog", "/blog/anatomy-of-a-run-bundle", "/faq", "/docs/protocol", "/runs/demo"]) {
    test(`moves behind the content of ${path}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto(path);
      const canvas = page.locator(CANVAS);
      await expect(canvas).toHaveCount(1);
      const box = await canvas.boundingBox();
      const viewport = page.viewportSize()!;
      expect(box!.width).toBeGreaterThanOrEqual(viewport.width - 20);
      expect(box!.height).toBeGreaterThanOrEqual(viewport.height);
      const first = await snapshot(page);
      await expect.poll(() => snapshot(page)).not.toBe(first);
      // The canvas must never sit on top of the page.
      await expect(page.locator("[data-site-background]")).toHaveCSS("pointer-events", "none");
      await expect(page.locator("[data-site-background]")).toHaveCSS("z-index", "-10");
      await expect(page.locator("body")).toHaveCSS("isolation", "isolate");
    });
  }

  test("reduced motion keeps it still, and a theme switch repaints it", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/faq");
    await page.waitForLoadState("networkidle");
    const dark = await snapshot(page);
    await page.waitForTimeout(400);
    expect(await snapshot(page)).toBe(dark);

    await page.getByRole("button", { name: "Toggle theme" }).locator("visible=true").click();
    await expect(page.locator("html")).toHaveClass(/light/);
    await expect.poll(() => snapshot(page)).not.toBe(dark);
    const light = await snapshot(page);
    await page.waitForTimeout(400);
    expect(await snapshot(page)).toBe(light);
  });
});

test.describe("Light theme text", () => {
  test.beforeEach(async ({ context, page }) => {
    await context.addCookies([
      {
        name: "__clerk_db_jwt",
        value: "e2e-dev-browser",
        domain: "localhost",
        path: "/",
        sameSite: "Lax",
      },
    ]);
    await page.addInitScript(() => localStorage.setItem("theme", "light"));
  });

  /** Expects at least `min` matches, each with a text color of 4.5:1 or more on white. */
  async function expectReadable(text: Locator, min: number) {
    const ratios = await text.evaluateAll((nodes) => {
      const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
      // Paint the text color over white: this resolves oklch() and alpha to sRGB.
      const contrastOnWhite = (color: string) => {
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, 1, 1);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => {
          const c = v / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 1.05 / (0.2126 * r! + 0.7152 * g! + 0.0722 * b! + 0.05);
      };
      return nodes.map((node) => ({
        ratio: contrastOnWhite(getComputedStyle(node).color),
        text: `${node.tagName}: ${node.textContent?.trim().slice(0, 40)}`,
      }));
    });
    expect(ratios.length).toBeGreaterThanOrEqual(min);
    expect(ratios.filter(({ ratio }) => ratio < 4.5)).toEqual([]);
  }

  // Reading pages render text through the blog and docs markdown, or through the
  // compact `.api-reference` styles.
  for (const path of [
    "/blog/anatomy-of-a-run-bundle",
    "/docs/protocol",
    "/docs/getting-started",
    `/docs/api/${API_REFERENCE_SECTIONS[0]!.slug}`,
  ]) {
    test(`text and links are readable on ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("html")).toHaveClass(/light/);
      await expectReadable(page.locator("article").first().locator("p, li, a, td, code"), 10);
    });
  }

  test("home page code samples and their trace events are readable", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/light/);
    const samples = page.locator("figure:has(pre)");
    await expect(samples).toHaveCount(2);
    await expectReadable(samples.locator("figcaption span, code span"), 50);

    await samples.getByRole("button").nth(3).click();
    await expectReadable(page.locator("[aria-live] li", { hasText: "model_io" }), 1);
  });

  test("the demo run notice is readable", async ({ page }) => {
    await page.goto("/runs/demo");
    await expect(page.locator("html")).toHaveClass(/light/);
    const notice = page.locator("div:has(> strong)", { hasText: "Public demo" });
    await expectReadable(notice.locator("strong, span"), 2);
  });
});
