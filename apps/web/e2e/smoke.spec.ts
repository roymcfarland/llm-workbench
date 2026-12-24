import { test, expect } from "@playwright/test";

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
