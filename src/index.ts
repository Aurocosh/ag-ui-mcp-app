#!/usr/bin/env node
/**
 * Stdio MCP App server for Cursor chat cards.
 * Scaffold: one UI resource and show_buttons. Later phases add layouts and the other forms.
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { SCAFFOLD_UI } from "./ui/scaffold.js";

const RESOURCE_URI = "ui://ag-ui-mcp-app/buttons";
const MIME = "text/html;profile=mcp-app";

const server = new McpServer({
  name: "ag-ui-mcp-app",
  version: "0.1.0",
});

server.resource(
  "buttons-ui",
  RESOURCE_URI,
  {
    description: "Button layout card",
    mimeType: MIME,
  },
  async (uri) => ({
    contents: [
      {
        uri: uri.href,
        mimeType: MIME,
        text: SCAFFOLD_UI(),
        _meta: {
          ui: {
            csp: {},
            prefersBorder: false,
          },
        },
      },
    ],
  })
);

server.registerTool(
  "show_buttons",
  {
    description:
      "Drop a button card into the chat. This tool returns immediately. Do not wait for a click and do not ask the user to choose before finishing. After calling it, complete your reply. If the user later clicks a button, a new chat message will arrive with that choice.",
    inputSchema: {
      id: z.string().describe("Card id"),
      title: z.string().optional().describe("Optional card title"),
      prompt: z.string().optional().describe("Optional prompt shown on the card"),
    },
    _meta: {
      ui: {
        resourceUri: RESOURCE_URI,
        visibility: ["model", "app"],
      },
    },
  },
  async ({ id, title, prompt }) => ({
    content: [
      {
        type: "text" as const,
        text: "Button card displayed. Do not wait for a click.",
      },
    ],
    structuredContent: {
      id,
      title,
      prompt,
      waitForClick: false,
    },
  })
);

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("ag-ui-mcp-app running on stdio");
