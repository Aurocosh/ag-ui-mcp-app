/**
 * Static MCP App HTML for the typed inputs card.
 * Live data arrives after the handshake. Do not interpolate tool input into this template.
 */
export function INPUTS_UI(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Inputs</title>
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
    .fields {
      display: flex;
      flex-direction: column;
      gap: 10px;
      max-height: 360px;
      overflow: auto;
      margin-bottom: 10px;
    }
    .fields.grid { display: grid; align-items: start; }
    .field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
    .field.inline {
      flex-direction: row;
      align-items: center;
      gap: 8px;
    }
    .field.inline .label {
      flex: 0 0 auto;
      max-width: 42%;
    }
    .label { font-weight: 600; }
    .required { color: var(--muted); font-weight: 400; font-size: 11px; }
    input, textarea, select {
      width: 100%;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      border-radius: 4px;
      font: inherit;
      padding: 6px 8px;
    }
    .field.inline input, .field.inline select {
      flex: 1 1 auto;
      width: auto;
      min-width: 0;
    }
    textarea { min-height: 64px; resize: vertical; }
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
  <div class="fields" id="fields"></div>
  <button class="submit" id="submit" type="button" disabled>Submit</button>
  <div class="status" id="status">Connecting...</div>

  <script>
    let nextRequestId = 1;
    const pendingRequests = new Map();
    let card = null;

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

    function isolateKeys(el) {
      ["keydown", "keyup", "keypress"].forEach((type) => {
        el.addEventListener(type, (event) => {
          event.stopPropagation();
        });
      });
    }

    function fieldNodes() {
      return Array.prototype.slice.call(document.querySelectorAll("#fields .field"));
    }

    function fieldById(id) {
      return (card && Array.isArray(card.fields) ? card.fields : []).find((field) => String(field.id) === String(id));
    }

    function rawControlValue(control) {
      return control ? String(control.value == null ? "" : control.value) : "";
    }

    function collectValues() {
      return fieldNodes().map((block) => {
        const field = fieldById(block.dataset.fieldId);
        const control = block.querySelector("input, textarea, select");
        const raw = rawControlValue(control);
        const type = field && field.type ? field.type : "text";
        if (type === "integer" || type === "float" || type === "spin") {
          if (!raw.trim()) return { id: block.dataset.fieldId || "", value: "" };
          const numeric = Number(raw);
          return { id: block.dataset.fieldId || "", value: Number.isFinite(numeric) ? numeric : raw };
        }
        return { id: block.dataset.fieldId || "", value: raw };
      });
    }

    function fieldError(field, value) {
      const empty = value === "" || value == null;
      if (empty) {
        return field && field.required ? "required" : "";
      }
      if (!field) return "unknown";
      if (field.type === "text" || field.type === "textarea") {
        if (field.maxLength != null && String(value).length > Number(field.maxLength)) return "maxLength";
        return "";
      }
      if (field.type === "combo") {
        const options = Array.isArray(field.options) ? field.options : [];
        return options.some((option) => String(option.id) === String(value)) ? "" : "combo";
      }
      const numeric = typeof value === "number" ? value : Number(value);
      if (!Number.isFinite(numeric)) return "number";
      if (field.type === "integer" && !Number.isInteger(numeric)) return "integer";
      if (field.min != null && numeric < Number(field.min)) return "min";
      if (field.max != null && numeric > Number(field.max)) return "max";
      return "";
    }

    function canSubmit() {
      if (!card) return false;
      return collectValues().every((item) => !fieldError(fieldById(item.id), item.value));
    }

    function syncSubmitState() {
      const submit = document.getElementById("submit");
      submit.disabled = !canSubmit();
    }

    function fieldLabelLayout(field) {
      if (field && field.type === "textarea") return "stacked";
      if (field && (field.labelLayout === "stacked" || field.labelLayout === "inline")) return field.labelLayout;
      return card && card.labelLayout === "stacked" ? "stacked" : "inline";
    }

    function makeControl(field) {
      const type = field.type;
      let control;
      if (type === "textarea") {
        control = document.createElement("textarea");
      } else if (type === "combo") {
        control = document.createElement("select");
        if (!field.required || field.value == null || field.value === "") {
          const blank = document.createElement("option");
          blank.value = "";
          blank.textContent = field.placeholder ? String(field.placeholder) : "";
          control.appendChild(blank);
        }
        (Array.isArray(field.options) ? field.options : []).forEach((option) => {
          const item = document.createElement("option");
          item.value = String(option.id == null ? "" : option.id);
          item.textContent = String(option.label == null ? "" : option.label);
          control.appendChild(item);
        });
      } else {
        control = document.createElement("input");
        if (type === "integer" || type === "float" || type === "spin") {
          control.type = "number";
          if (field.min != null) control.min = String(field.min);
          if (field.max != null) control.max = String(field.max);
          if (field.step != null) control.step = String(field.step);
          else if (type === "integer") control.step = "1";
          else if (type === "float") control.step = "any";
        } else {
          control.type = "text";
        }
      }
      if (field.placeholder && type !== "combo") control.placeholder = String(field.placeholder);
      if (field.maxLength != null && (type === "text" || type === "textarea")) {
        control.maxLength = Number(field.maxLength);
      }
      if (field.value != null && field.value !== "") control.value = String(field.value);
      isolateKeys(control);
      control.addEventListener("input", syncSubmitState);
      control.addEventListener("change", syncSubmitState);
      return control;
    }

    function render(data) {
      if (!data) return;
      card = data;
      document.getElementById("title").textContent = String(data.title || data.id || "Inputs");
      document.getElementById("prompt").textContent = String(data.prompt || "");
      document.getElementById("submit").textContent = String(data.submitLabel || "Submit");
      const root = document.getElementById("fields");
      root.replaceChildren();
      const grid = data.layout === "grid";
      root.className = grid ? "fields grid" : "fields";
      root.style.gridTemplateColumns = grid ? ("repeat(" + Math.max(1, Number(data.columns) || 1) + ", minmax(0, 1fr))") : "";
      (Array.isArray(data.fields) ? data.fields : []).forEach((field) => {
        const block = document.createElement("div");
        block.className = "field " + fieldLabelLayout(field);
        block.dataset.fieldId = String(field.id == null ? "" : field.id);
        const label = document.createElement("div");
        label.className = "label";
        label.textContent = String(field.label == null ? "" : field.label);
        if (field.required) {
          const mark = document.createElement("span");
          mark.className = "required";
          mark.textContent = " required";
          label.appendChild(mark);
        }
        block.appendChild(label);
        block.appendChild(makeControl(field));
        root.appendChild(block);
      });
      syncSubmitState();
    }

    function followUpText(values) {
      const parts = values.map((item) => {
        const shown = item.value === "" ? '""' : String(item.value);
        return item.id + ": " + shown;
      });
      return "User submitted card " + String(card.id) + ": " + parts.join("; ") + ".";
    }

    function submitMode() {
      return card && card.submitMode === "deferred" ? "deferred" : "immediate";
    }

    async function onSubmit() {
      if (!card || !canSubmit()) return;
      const values = collectValues();
      const submit = document.getElementById("submit");
      submit.disabled = true;
      try {
        await sendRequest("tools/call", {
          name: "submit_inputs",
          arguments: { id: String(card.id), values }
        });
        if (submitMode() === "immediate") {
          await sendRequest("ui/message", {
            role: "user",
            content: [{ type: "text", text: followUpText(values) }]
          });
          document.getElementById("status").textContent = "Sent. You can edit and submit again.";
        } else {
          document.getElementById("status").textContent = "Stored. You can edit and submit again.";
        }
      } catch (error) {
        document.getElementById("status").textContent = "Could not submit: " + (error && error.message ? error.message : error);
      }
      syncSubmitState();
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
        const data = result.structuredContent || result;
        if (data && data.fields) render(data);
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
          title: "Preview inputs",
          prompt: "Handshake runs inside Cursor.",
          labelLayout: "inline",
          fields: [
            { id: "name", type: "text", label: "Name", value: "Ada", required: true },
            { id: "notes", type: "textarea", label: "Notes" }
          ]
        });
      }
    }

    initialize();
  <\/script>
</body>
</html>`;
}
