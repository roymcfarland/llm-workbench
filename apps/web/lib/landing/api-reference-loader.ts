import "server-only";

import { promises as fs } from "node:fs";
import path from "node:path";

import {
  API_REFERENCE_NOT_GENERATED,
  normalizeApiReferenceMarkdown,
  splitApiReferenceMarkdown,
  type ApiReferencePackageName,
} from "./api-reference-sections";

export type { ApiReferencePackageName } from "./api-reference-sections";

const API_REFERENCE_FILES = {
  runtime: { title: "Runtime", fileName: "runtime.src.md" },
  ui: { title: "UI", fileName: "ui.src.md" },
  "adapters-react": {
    title: "Adapters-React",
    fileName: "adapters-react.src.md",
  },
  "ai-sdk": { title: "AI SDK", fileName: "ai-sdk.src.md" },
  mcp: { title: "MCP", fileName: "mcp.src.md" },
} as const;

export const API_REFERENCE_PACKAGES = [
  { name: "runtime", ...API_REFERENCE_FILES.runtime },
  { name: "ui", ...API_REFERENCE_FILES.ui },
  { name: "adapters-react", ...API_REFERENCE_FILES["adapters-react"] },
  { name: "ai-sdk", ...API_REFERENCE_FILES["ai-sdk"] },
  { name: "mcp", ...API_REFERENCE_FILES.mcp },
] as const;

async function readApiReferenceMarkdown(
  packageName: ApiReferencePackageName,
): Promise<string> {
  const { fileName } = API_REFERENCE_FILES[packageName];
  const filePath = path.join(process.cwd(), ".typedoc-cache", fileName);

  try {
    return await fs.readFile(filePath, "utf8");
  } catch {
    return API_REFERENCE_NOT_GENERATED;
  }
}

export async function getApiReferenceMarkdown(packageName: ApiReferencePackageName) {
  return normalizeApiReferenceMarkdown(await readApiReferenceMarkdown(packageName));
}

export async function getApiReferenceSections(packageName: ApiReferencePackageName) {
  return splitApiReferenceMarkdown(packageName, await readApiReferenceMarkdown(packageName));
}
