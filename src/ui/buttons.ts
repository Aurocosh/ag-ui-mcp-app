/**
 * Static MCP App HTML for nested button layouts.
 * Live data arrives after the handshake. Do not interpolate tool input into this template.
 */
export function BUTTONS_UI(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Buttons</title>
  <style>
    :root {
      color-scheme: light dark;
      --bg: Canvas;
      --text: CanvasText;
      --muted: GrayText;
      --border: ButtonBorder;
      --surface: ButtonFace;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { height: auto; }
    body {
      font: 13px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      padding: 8px 10px;
      background: var(--bg);
      color: var(--text);
    }
    h1 { font-size: 14px; font-weight: 600; margin-bottom: 4px; }
    .prompt { margin-bottom: 6px; }
    .prompt:empty { display: none; }
    .status { margin-top: 6px; color: var(--muted); font-size: 11px; }
    .status.idle { display: none; }
    .stack-vertical, .stack-horizontal, .grid { display: flex; }
    .stack-vertical { flex-direction: column; }
    .stack-horizontal { flex-direction: row; flex-wrap: wrap; align-items: stretch; }
    .grid { display: grid; }
    .gap-sm { gap: 4px; }
    .gap-md { gap: 8px; }
    .gap-lg { gap: 12px; }
    button {
      appearance: none;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      border-radius: 4px;
      font: inherit;
      cursor: pointer;
      text-align: left;
    }
    button:disabled { opacity: 0.55; cursor: default; }
    button.size-compact { padding: 4px 8px; width: auto; }
    button.size-hug { padding: 6px 10px; width: auto; white-space: normal; }
    button.size-stretch { padding: 8px 10px; width: 100%; }
  </style>
</head>
<body>
  <h1 id="title">Waiting for data...</h1>
  <p class="prompt" id="prompt"></p>
  <div id="root"></div>
  <div class="status" id="status">Connecting...</div>

  <script>
    let nextRequestId = 1;
    const pendingRequests = new Map();
    let card = null;
    let locked = false;
    let lastReportedHeight = 0;
    let measuring = false;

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

    function setStatus(text, idle) {
      const status = document.getElementById("status");
      status.textContent = text;
      status.classList.toggle("idle", !!idle);
      reportSize();
    }

    function measureContentHeight() {
      const html = document.documentElement;
      const body = document.body;
      const previousHtmlHeight = html.style.height;
      const previousBodyHeight = body.style.height;
      measuring = true;
      html.style.height = "max-content";
      body.style.height = "max-content";
      const height = Math.ceil(body.getBoundingClientRect().height);
      html.style.height = previousHtmlHeight;
      body.style.height = previousBodyHeight;
      measuring = false;
      return height;
    }

    function reportSize() {
      if (measuring) return;
      const height = measureContentHeight();
      if (!height) return;
      const frameHeight = Math.ceil(window.innerHeight);
      if (height === lastReportedHeight && Math.abs(frameHeight - height) <= 1) return;
      lastReportedHeight = height;
      sendNotification("ui/notifications/size-changed", { height: height });
    }

    function cssSize(value) {
      if (value == null || value === "") return "";
      return typeof value === "number" ? value + "px" : String(value);
    }

    function gapClass(gap) {
      if (gap === "sm" || gap === "lg") return "gap-" + gap;
      return "gap-md";
    }

    function renderNode(node) {
      if (!node || typeof node !== "object") return document.createTextNode("");
      if (node.type === "button") {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = String(node.label == null ? "" : node.label);
        button.dataset.buttonId = String(node.id == null ? "" : node.id);
        const size = node.size === "compact" || node.size === "stretch" ? node.size : "hug";
        button.className = "size-" + size;
        const width = cssSize(node.width);
        const height = cssSize(node.height);
        if (width) button.style.width = width;
        if (height) button.style.height = height;
        button.addEventListener("click", () => onButtonClick(node, button));
        return button;
      }
      const wrap = document.createElement("div");
      if (node.type === "grid") {
        wrap.className = "grid " + gapClass(node.gap);
        const columns = Math.max(1, Number(node.columns) || 1);
        wrap.style.gridTemplateColumns = "repeat(" + columns + ", minmax(0, 1fr))";
      } else {
        const direction = node.direction === "horizontal" ? "horizontal" : "vertical";
        wrap.className = "stack-" + direction + " " + gapClass(node.gap);
      }
      const children = Array.isArray(node.children) ? node.children : [];
      for (const child of children) wrap.appendChild(renderNode(child));
      return wrap;
    }

    function setButtonsDisabled(disabled) {
      document.querySelectorAll("#root button").forEach((button) => {
        button.disabled = disabled;
      });
    }

    async function onButtonClick(node, button) {
      if (!card || locked) return;
      const mode = card.clickMode === "repeat" ? "repeat" : "once";
      if (mode === "once") {
        locked = true;
        setButtonsDisabled(true);
      } else {
        button.disabled = true;
      }
      const text = node.message
        ? String(node.message)
        : 'User clicked "' + String(node.label || node.id) + '" on card ' + String(card.id) + ".";
      try {
        await sendRequest("ui/message", {
          role: "user",
          content: [{ type: "text", text }]
        });
        setStatus(mode === "once" ? "Sent" : "Sent. You can click again.", false);
      } catch (error) {
        setStatus("Could not send: " + (error && error.message ? error.message : error), false);
        locked = false;
        setButtonsDisabled(false);
        return;
      }
      if (mode === "repeat") button.disabled = false;
    }

    function render(data) {
      if (!data) return;
      card = data;
      locked = false;
      document.getElementById("title").textContent = String(data.title || data.id || "Buttons");
      document.getElementById("prompt").textContent = String(data.prompt || "");
      const root = document.getElementById("root");
      root.replaceChildren();
      if (data.root) root.appendChild(renderNode(data.root));
      reportSize();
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
        setStatus("Ready", true);
      }

      if (message.method === "ui/notifications/tool-result") {
        const result = message.params || {};
        render(result.structuredContent || result);
        setStatus("Ready", true);
      }
    });

    async function initialize() {
      try {
        const initResult = await sendRequest("ui/initialize", {
          protocolVersion: "2025-06-18",
          capabilities: {},
          clientInfo: { name: "ag-ui-mcp-app", version: "0.2.0" }
        });
        if (initResult && initResult.hostContext && initResult.hostContext.theme) {
          document.documentElement.style.colorScheme = initResult.hostContext.theme;
        }
        sendNotification("ui/notifications/initialized", {});
        setStatus("Waiting for data...", false);
        reportSize();
      } catch (error) {
        setStatus("Standalone preview", false);
        render({
          id: "preview",
          title: "Preview card",
          prompt: "Handshake runs inside Cursor.",
          root: {
            type: "stack",
            direction: "vertical",
            children: [{ type: "button", id: "preview", label: "Preview", size: "stretch" }]
          }
        });
      }
    }

    if (typeof ResizeObserver === "function") {
      const resizeObserver = new ResizeObserver(() => reportSize());
      resizeObserver.observe(document.documentElement);
      resizeObserver.observe(document.body);
    }
    window.addEventListener("load", reportSize);
    initialize();
  <\/script>
</body>
</html>`;
}
