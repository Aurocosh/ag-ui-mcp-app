#!/usr/bin/env node
/**
 * Stdio MCP App server for Cursor chat cards.
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { layoutError, layoutNodeSchema } from "./layout.js";
import { BUTTONS_UI } from "./ui/buttons.js";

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
        text: BUTTONS_UI(),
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
      "Drop a nested button card into the chat. Layout nodes are stack (vertical or horizontal), grid (columns), and button. Size tokens: compact, hug, stretch, plus optional width/height. clickMode once disables the other buttons after the first click; repeat leaves them clickable. This tool returns immediately. Do not wait for a click. After calling it, complete your reply. If the user later clicks a button, a new chat message will arrive with that choice.",
    inputSchema: {
      id: z.string().describe("Card id"),
      title: z.string().optional().describe("Optional card title"),
      prompt: z.string().optional().describe("Optional prompt shown on the card"),
      clickMode: z.enum(["once", "repeat"]).optional().describe("once locks other buttons after a click; repeat keeps them clickable. Default once."),
      root: layoutNodeSchema.describe("Root layout node"),
    },
    _meta: {
      ui: {
        resourceUri: RESOURCE_URI,
        visibility: ["model", "app"],
      },
    },
  },
  async ({ id, title, prompt, clickMode, root }) => {
    const error = layoutError(root);
    if (error) {
      return {
        content: [{ type: "text" as const, text: error }],
        isError: true,
      };
    }
    const mode = clickMode ?? "once";
    return {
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
        clickMode: mode,
        root,
        waitForClick: false,
      },
    };
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("ag-ui-mcp-app running on stdio");
