import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";
import type { NextRequest } from "next/server";
import type { MCPConnection, NewMCPConnection } from "@/lib/db/schema";
import { decrypt } from "@/lib/crypto";

type TestSession = {
  user: {
    id: string;
  };
} | null;

let session: TestSession;
let connections: MCPConnection[];
let createdConnectionInput: Omit<NewMCPConnection, "id"> | null;

const originalEncryptionKey = process.env.ENCRYPTION_KEY;

function createConnection(
  overrides: Partial<MCPConnection> = {},
): MCPConnection {
  const now = new Date("2026-01-01T00:00:00.000Z");
  return {
    id: "conn-1",
    userId: "user-1",
    provider: "composio",
    name: "Composio",
    url: "https://connect.composio.dev/mcp",
    transportType: "http",
    authType: "headers",
    accessToken: "encrypted-token",
    refreshToken: "encrypted-refresh-token",
    tokenExpiresAt: null,
    oauthScopes: null,
    oauthClientId: null,
    oauthClientSecret: null,
    customHeaders: {
      "x-consumer-api-key": "encrypted-api-key",
    },
    enabledByDefault: true,
    status: "active",
    lastError: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

mock.module("@/lib/session/get-server-session", () => ({
  getServerSession: async () => session,
}));

mock.module("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: ResponseInit) => Response.json(body, init),
  },
}));

mock.module("@/lib/db/mcp-connections", () => ({
  getUserMCPConnections: async () => connections,
  createMCPConnection: async (input: Omit<NewMCPConnection, "id">) => {
    createdConnectionInput = input;
    return createConnection({
      ...input,
      id: "created-connection",
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    });
  },
}));

const routeModulePromise = import("./route");

function createRequest(body: unknown): NextRequest {
  return new Request("http://localhost/api/mcp/connections", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }) as NextRequest;
}

describe("/api/mcp/connections", () => {
  beforeEach(() => {
    process.env.ENCRYPTION_KEY = "test-encryption-key";
    session = { user: { id: "user-1" } };
    connections = [];
    createdConnectionInput = null;
  });

  afterEach(() => {
    if (originalEncryptionKey === undefined) {
      delete process.env.ENCRYPTION_KEY;
    } else {
      process.env.ENCRYPTION_KEY = originalEncryptionKey;
    }
  });

  test("strips encrypted secrets from GET responses", async () => {
    connections = [createConnection()];
    const { GET } = await routeModulePromise;

    const response = await GET();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([
      {
        id: "conn-1",
        provider: "composio",
        name: "Composio",
        url: "https://connect.composio.dev/mcp",
        transportType: "http",
        authType: "headers",
        enabledByDefault: true,
        status: "active",
        lastError: null,
        oauthScopes: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    ]);
  });

  test("encrypts Composio consumer API key custom header on create", async () => {
    const { POST } = await routeModulePromise;

    const response = await POST(
      createRequest({
        provider: "composio",
        name: "Composio",
        url: "https://connect.composio.dev/mcp",
        transportType: "http",
        authType: "headers",
        customHeaders: {
          "x-consumer-api-key": "composio-secret",
        },
      }),
    );

    expect(response.status).toBe(201);
    expect(createdConnectionInput?.provider).toBe("composio");
    expect(createdConnectionInput?.authType).toBe("headers");
    const encryptedHeader =
      createdConnectionInput?.customHeaders?.["x-consumer-api-key"];
    expect(typeof encryptedHeader).toBe("string");
    expect(encryptedHeader).not.toBe("composio-secret");
    expect(decrypt(encryptedHeader ?? "")).toBe("composio-secret");
  });

  test("rejects predefined provider configuration mismatches", async () => {
    const { POST } = await routeModulePromise;

    const response = await POST(
      createRequest({
        provider: "composio",
        name: "Composio",
        url: "https://mcp.example.com/mcp",
        transportType: "http",
        authType: "headers",
        customHeaders: {
          "x-consumer-api-key": "composio-secret",
        },
      }),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Provider configuration does not match the catalog",
    });
    expect(createdConnectionInput).toBeNull();
  });

  test("rejects blocked custom header names", async () => {
    const { POST } = await routeModulePromise;

    const response = await POST(
      createRequest({
        provider: "composio",
        name: "Composio",
        url: "https://connect.composio.dev/mcp",
        authType: "headers",
        customHeaders: {
          Host: "example.com",
        },
      }),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: 'Header "Host" is not allowed',
    });
  });
});
