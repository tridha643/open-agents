import { describe, expect, test } from "bun:test";
import { getCatalogEntry, MCP_CATALOG } from "./catalog";

describe("MCP catalog", () => {
  test("includes Composio as a predefined header-auth provider", () => {
    const composio = getCatalogEntry("composio");

    expect(composio).toEqual({
      provider: "composio",
      name: "Composio",
      description: "Use your connected Composio apps and tools",
      url: "https://connect.composio.dev/mcp",
      transportType: "http",
      icon: "composio",
      authType: "headers",
      credential: {
        type: "header",
        headerName: "x-consumer-api-key",
        label: "Composio consumer API key",
        placeholder: "ck_...",
        helpText:
          "Use the ck_ consumer API key from your Composio account settings.",
      },
    });
  });

  test("keeps provider ids unique", () => {
    const providerIds = MCP_CATALOG.map((entry) => entry.provider);

    expect(new Set(providerIds).size).toBe(providerIds.length);
  });
});
