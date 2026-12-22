/**
 * Static MCP App HTML for the scaffold card.
 * Live data arrives after the handshake. Do not interpolate tool input into this template.
 */
export function SCAFFOLD_UI(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ag-ui-mcp-app</title>
  <style>
    :root {
      color-scheme: light dark;
      --bg: Canvas;
      --text: CanvasText;
      --muted: GrayText;
      --border: ButtonBorder;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { height: auto; }
    body {
      font: 13px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      padding: 10px 12px 12px;
      background: var(--bg);
      color: var(--text);
    }
    h1 { font-size: 14px; font-weight: 600; margin-bottom: 6px; }
    p { margin-bottom: 6px; }
    .status { margin-top: 8px; color: var(--muted); font-size: 11px; }
  </style>
</head>
<body>
  <h1 id="title">Waiting for data...</h1>
  <p id="prompt"></p>
  <div class="status" id="status">Connecting...</div>

  <script>
    let nextRequestId = 1;
    const pendingRequests = new Map();

    function sendRequest(method, params) {
      const id = nextRequestId++;
      return new Promise((resolve, reject) => {
        pendingRequests.set(id, { resolve, reject });
        window.parent.postMessage({ jsonrpc: "2.0", id, method, params: params || {} }, "*");
      });
    }

    function sendNotification(method, params) {
      window.parent.postMessage({ jsonrpc: "2.0", method, params: params || {} }, "*");
    }

    function escapeText(value) {
      return String(value == null ? "" : value);
    }

    function render(data) {
      if (!data) return;
      const title = data.title || data.id || "Card";
      const prompt = data.prompt || "";
      document.getElementById("title").textContent = escapeText(title);
      document.getElementById("prompt").textContent = escapeText(prompt);
    }

    window.addEventListener("message", (event) => {
      const message = event.data;
      if (!message || message.jsonrpc !== "2.0") return;

      if (message.id !== undefined && (message.result !== undefined || message.error)) {
        const pending = pendingRequests.get(message.id);
        if (!pending) return;
        pendingRequests.delete(message.id);
        if (message.error) pending.reject(new Error(message.error.message || "Unknown error"));
        else pending.resolve(message.result);
        return;
      }

      if (message.method === "ui/notifications/tool-input") {
        render(message.params && message.params.arguments);
        document.getElementById("status").textContent = "Ready";
      }

      if (message.method === "ui/notifications/tool-result") {
        const result = message.params || {};
        render(result.structuredContent || result);
        document.getElementById("status").textContent = "Ready";
      }
    });

    async function initialize() {
      try {
        const initResult = await sendRequest("ui/initialize", {
          protocolVersion: "2025-06-18",
          capabilities: {},
          clientInfo: { name: "ag-ui-mcp-app", version: "0.1.0" }
        });
        if (initResult && initResult.hostContext && initResult.hostContext.theme) {
          document.documentElement.style.colorScheme = initResult.hostContext.theme;
        }
        sendNotification("ui/notifications/initialized", {});
        document.getElementById("status").textContent = "Waiting for data...";
      } catch (error) {
        document.getElementById("status").textContent = "Standalone preview";
        render({ title: "Preview card", prompt: "Handshake runs inside Cursor." });
      }
    }

    initialize();
  <\/script>
</body>
</html>`;
}
