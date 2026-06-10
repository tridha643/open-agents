import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import type { MCPConnection } from "@/lib/db/schema";
import { encrypt } from "@/lib/crypto";
import { resolveAuthHeaders } from "./auth";

const originalEncryptionKey = process.env.ENCRYPTION_KEY;

function createConnection(overrides: Partial<MCPConnection>): MCPConnection {
  const now = new Date("2026-01-01T00:00:00.000Z");
  return {
    id: "conn-1",
    userId: "user-1",
    provider: "custom",
    name: "Custom MCP",
    url: "https://mcp.example.com/mcp",
    transportType: "http",
    authType: "none",
    accessToken: null,
    refreshToken: null,
    tokenExpiresAt: null,
    oauthScopes: null,
    oauthClientId: null,
    oauthClientSecret: null,
    customHeaders: null,
    enabledByDefault: true,
    status: "active",
    lastError: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe("resolveAuthHeaders", () => {
  beforeEach(() => {
    process.env.ENCRYPTION_KEY = "test-encryption-key";
  });

  afterEach(() => {
    if (originalEncryptionKey === undefined) {
      delete process.env.ENCRYPTION_KEY;
    } else {
      process.env.ENCRYPTION_KEY = originalEncryptionKey;
    }
  });

  test("decrypts custom headers for header-auth MCP connections", async () => {
    const connection = createConnection({
      provider: "composio",
      name: "Composio",
      url: "https://connect.composio.dev/mcp",
      authType: "headers",
      customHeaders: {
        "x-consumer-api-key": encrypt("composio-secret"),
      },
    });

    await expect(resolveAuthHeaders(connection)).resolves.toEqual({
      headers: {
        "x-consumer-api-key": "composio-secret",
      },
    });
  });
});
