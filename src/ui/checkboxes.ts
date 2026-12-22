/**
 * Static MCP App HTML for the checkbox multi-select card.
 * Live data arrives after the handshake. Do not interpolate tool input into this template.
 */
export function CHECKBOXES_UI(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Checkboxes</title>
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
      padding: 10px 12px 12px;
      background: var(--bg);
      color: var(--text);
    }
    h1 { font-size: 14px; font-weight: 600; margin-bottom: 6px; }
    .prompt { margin-bottom: 8px; }
    .list {
      display: flex;
      flex-direction: column;
      gap: 6px;
      max-height: 360px;
      overflow: auto;
      margin-bottom: 10px;
    }
    label.row {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      cursor: pointer;
    }
    label.row input { margin-top: 2px; }
    button.submit {
      appearance: none;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      border-radius: 4px;
      font: inherit;
      padding: 6px 10px;
      cursor: pointer;
    }
    button.submit:disabled { opacity: 0.55; cursor: default; }
    .status { margin-top: 8px; color: var(--muted); font-size: 11px; }
  </style>
</head>
<body>
  <h1 id="title">Waiting for data...</h1>
  <p class="prompt" id="prompt"></p>
  <div class="list" id="list"></div>
  <button class="submit" id="submit" type="button" disabled>Submit</button>
  <div class="status" id="status">Connecting...</div>

  <script>
    let nextRequestId = 1;
    const pendingRequests = new Map();
    let card = null;
    let locked = false;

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

    function selectedBoxes() {
      return Array.prototype.slice.call(document.querySelectorAll("#list input[type=checkbox]:checked"));
    }

    function minSelected() {
      return card && typeof card.minSelected === "number" ? card.minSelected : 0;
    }

    function maxSelected() {
      return card && typeof card.maxSelected === "number" ? card.maxSelected : null;
    }

    function syncSubmitState() {
      const submit = document.getElementById("submit");
      if (locked || !card) {
        submit.disabled = true;
        return;
      }
      const count = selectedBoxes().length;
      const min = minSelected();
      const max = maxSelected();
      submit.disabled = count < min || (max != null && count > max);
    }

    function onToggle(box) {
      const max = maxSelected();
      if (max != null && box.checked && selectedBoxes().length > max) {
        box.checked = false;
      }
      syncSubmitState();
    }

    function render(data) {
      if (!data) return;
      card = data;
      locked = false;
      document.getElementById("title").textContent = String(data.title || data.id || "Checkboxes");
      document.getElementById("prompt").textContent = String(data.prompt || "");
      document.getElementById("submit").textContent = String(data.submitLabel || "Submit");
      const list = document.getElementById("list");
      list.replaceChildren();
      const options = Array.isArray(data.options) ? data.options : [];
      options.forEach((option, index) => {
        const row = document.createElement("label");
        row.className = "row";
        const box = document.createElement("input");
        box.type = "checkbox";
        box.value = String(option.id == null ? "" : option.id);
        box.dataset.label = String(option.label == null ? "" : option.label);
        box.id = "opt-" + index;
        box.addEventListener("change", () => onToggle(box));
        const text = document.createElement("span");
        text.textContent = String(option.label == null ? "" : option.label);
        row.appendChild(box);
        row.appendChild(text);
        list.appendChild(row);
      });
      syncSubmitState();
    }

    function followUpText(selected) {
      if (!selected.length) {
        return "User submitted card " + String(card.id) + " with no selection.";
      }
      const parts = selected.map((box) => box.dataset.label + " (" + box.value + ")");
      return "User submitted card " + String(card.id) + ": " + parts.join(", ") + ".";
    }

    async function onSubmit() {
      if (!card || locked) return;
      const selected = selectedBoxes();
      const count = selected.length;
      if (count < minSelected()) return;
      const max = maxSelected();
      if (max != null && count > max) return;
      locked = true;
      document.querySelectorAll("#list input, #submit").forEach((el) => { el.disabled = true; });
      try {
        await sendRequest("ui/message", {
          role: "user",
          content: [{ type: "text", text: followUpText(selected) }]
        });
        document.getElementById("status").textContent = "Sent";
      } catch (error) {
        locked = false;
        document.querySelectorAll("#list input").forEach((el) => { el.disabled = false; });
        syncSubmitState();
        document.getElementById("status").textContent = "Could not send: " + (error && error.message ? error.message : error);
      }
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

    document.getElementById("submit").addEventListener("click", onSubmit);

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
        render({
          id: "preview",
          title: "Preview checkboxes",
          prompt: "Handshake runs inside Cursor.",
          options: [
            { id: "one", label: "One" },
            { id: "two", label: "Two" }
          ]
        });
      }
    }

    initialize();
  <\/script>
</body>
</html>`;
}
