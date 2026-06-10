import { beforeEach, describe, expect, mock, test } from "bun:test";
import type { NextRequest } from "next/server";
import type { MCPConnection, NewMCPConnection } from "@/lib/db/schema";

type TestSession = {
  user: {
    id: string;
  };
} | null;

let session: TestSession;
let connection: MCPConnection | null;
let updateInput: Partial<Omit<NewMCPConnection, "id" | "userId">> | null;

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
    accessToken: null,
    refreshToken: null,
    tokenExpiresAt: null,
    oauthScopes: null,
    oauthClientId: null,
    oauthClientSecret: null,
    customHeaders: null,
    enabledByDefault: true,
    status: "unchecked",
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
  getUserMCPConnections: async () => [],
  getMCPConnectionById: async () => connection,
  updateMCPConnection: async (
    _id: string,
    _userId: string,
    input: Partial<Omit<NewMCPConnection, "id" | "userId">>,
  ) => {
    updateInput = input;
  },
  deleteMCPConnection: async () => undefined,
}));

const routeModulePromise = import("./route");

function createRequest(body: unknown): NextRequest {
  return new Request("http://localhost/api/mcp/connections/conn-1", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }) as NextRequest;
}

describe("/api/mcp/connections/[id]", () => {
  beforeEach(() => {
    session = { user: { id: "user-1" } };
    connection = createConnection();
    updateInput = null;
  });

  test("rejects custom header updates for malformed predefined provider rows", async () => {
    connection = createConnection({
      url: "https://mcp.example.com/mcp",
    });
    const { PATCH } = await routeModulePromise;

    const response = await PATCH(
      createRequest({
        customHeaders: {
          "x-consumer-api-key": "composio-secret",
        },
      }),
      {
        params: Promise.resolve({ id: "conn-1" }),
      },
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Provider configuration does not match the catalog",
    });
    expect(updateInput).toBeNull();
  });
});
