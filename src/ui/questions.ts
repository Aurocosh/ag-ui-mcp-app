/**
 * Static MCP App HTML for the AskQuestion-style questions card.
 * Live data arrives after the handshake. Do not interpolate tool input into this template.
 */
export function QUESTIONS_UI(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Questions</title>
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
    .questions {
      display: flex;
      flex-direction: column;
      gap: 12px;
      max-height: 360px;
      overflow: auto;
      margin-bottom: 10px;
    }
    .question { display: flex; flex-direction: column; gap: 6px; }
    .prompt { font-weight: 600; }
    label.row {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      cursor: pointer;
    }
    label.row input { margin-top: 2px; }
    .recommended { color: var(--muted); font-size: 11px; }
    .custom-row {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    button.mode-toggle {
      appearance: none;
      flex: 0 0 22px;
      width: 22px;
      height: 22px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      border-radius: 3px;
      font: inherit;
      font-size: 11px;
      font-weight: 700;
      line-height: 1;
      padding: 0;
      cursor: pointer;
    }
    button.mode-toggle:disabled { opacity: 0.55; cursor: default; }
    input.custom {
      flex: 1 1 auto;
      width: auto;
      min-width: 0;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      border-radius: 4px;
      font: inherit;
      padding: 6px 8px;
    }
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
  <div class="questions" id="questions"></div>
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

    function waitMode() {
      return !card || card.wait !== false;
    }

    function isolateKeys(el) {
      ["keydown", "keyup", "keypress"].forEach((type) => {
        el.addEventListener(type, (event) => {
          event.stopPropagation();
        });
      });
    }

    function questionBlocks() {
      return Array.prototype.slice.call(document.querySelectorAll("#questions .question"));
    }

    function customModeOf(block) {
      return block && block.dataset.customMode === "comment" ? "comment" : "option";
    }

    function modeTooltip(mode) {
      return mode === "comment"
        ? "Custom text is a comment. Click to make it an alternative answer."
        : "Custom text is an alternative answer. Click to make it a comment.";
    }

    function syncModeToggle(block) {
      const toggle = block.querySelector("button.mode-toggle");
      const mode = customModeOf(block);
      if (toggle) {
        toggle.textContent = mode === "comment" ? "C" : "A";
        toggle.title = modeTooltip(mode);
        toggle.setAttribute("aria-label", modeTooltip(mode));
      }
      const custom = block.querySelector("input.custom");
      if (custom) custom.placeholder = mode === "option" ? "Other answer" : "Comment";
    }

    function applyCustomMode(block, mode) {
      block.dataset.customMode = mode === "comment" ? "comment" : "option";
      syncModeToggle(block);
      onCustomInput(block);
    }

    function collectAnswers() {
      return questionBlocks().map((block) => {
        const selected = Array.prototype.slice.call(block.querySelectorAll("input.option:checked")).map((input) => ({
          id: input.value,
          label: input.dataset.label || ""
        }));
        const custom = block.querySelector("input.custom");
        const customText = custom && custom.value ? String(custom.value).trim() : "";
        return {
          questionId: block.dataset.questionId || "",
          selected,
          customText: customText || undefined,
          customMode: customModeOf(block)
        };
      });
    }

    function questionAnswered(answer) {
      return answer.selected.length > 0 || Boolean(answer.customText);
    }

    function syncSubmitState() {
      const submit = document.getElementById("submit");
      if (locked || !card) {
        submit.disabled = true;
        return;
      }
      submit.disabled = collectAnswers().some((answer) => !questionAnswered(answer));
    }

    function onSingleSelect(block, input) {
      if (input.checked) {
        block.querySelectorAll("input.option").forEach((other) => {
          if (other !== input) other.checked = false;
        });
        if (customModeOf(block) === "option") {
          const custom = block.querySelector("input.custom");
          if (custom) custom.value = "";
        }
      }
      syncSubmitState();
    }

    function onCustomInput(block) {
      if (customModeOf(block) === "option" && block.dataset.allowMultiple !== "true") {
        const custom = block.querySelector("input.custom");
        if (custom && String(custom.value).trim()) {
          block.querySelectorAll("input.option").forEach((input) => { input.checked = false; });
        }
      }
      syncSubmitState();
    }

    function render(data) {
      if (!data) return;
      card = data;
      locked = false;
      document.getElementById("title").textContent = String(data.title || data.id || "Questions");
      const root = document.getElementById("questions");
      root.replaceChildren();
      const questions = Array.isArray(data.questions) ? data.questions : [];
      questions.forEach((question, qIndex) => {
        const block = document.createElement("div");
        block.className = "question";
        block.dataset.questionId = String(question.id == null ? "" : question.id);
        block.dataset.customMode = question.customMode === "comment" ? "comment" : "option";
        const multiple = question.allowMultiple === true;
        block.dataset.allowMultiple = multiple ? "true" : "false";
        const prompt = document.createElement("div");
        prompt.className = "prompt";
        prompt.textContent = String(question.prompt == null ? "" : question.prompt);
        block.appendChild(prompt);
        const options = Array.isArray(question.options) ? question.options : [];
        options.forEach((option, oIndex) => {
          const row = document.createElement("label");
          row.className = "row";
          const input = document.createElement("input");
          input.className = "option";
          input.type = multiple ? "checkbox" : "radio";
          input.name = "q-" + qIndex;
          input.value = String(option.id == null ? "" : option.id);
          input.dataset.label = String(option.label == null ? "" : option.label);
          input.id = "q" + qIndex + "-o" + oIndex;
          isolateKeys(input);
          input.addEventListener("change", () => {
            if (!multiple) onSingleSelect(block, input);
            else syncSubmitState();
          });
          const text = document.createElement("span");
          text.textContent = String(option.label == null ? "" : option.label);
          row.appendChild(input);
          row.appendChild(text);
          if (option.recommended === true) {
            const mark = document.createElement("span");
            mark.className = "recommended";
            mark.textContent = " recommended";
            row.appendChild(mark);
          }
          block.appendChild(row);
        });
        const customRow = document.createElement("div");
        customRow.className = "custom-row";
        const toggle = document.createElement("button");
        toggle.className = "mode-toggle";
        toggle.type = "button";
        isolateKeys(toggle);
        toggle.addEventListener("click", () => {
          applyCustomMode(block, customModeOf(block) === "comment" ? "option" : "comment");
        });
        const custom = document.createElement("input");
        custom.className = "custom";
        custom.type = "text";
        isolateKeys(custom);
        custom.addEventListener("input", () => onCustomInput(block));
        customRow.appendChild(toggle);
        customRow.appendChild(custom);
        block.appendChild(customRow);
        syncModeToggle(block);
        root.appendChild(block);
      });
      syncSubmitState();
    }

    function followUpText(answers) {
      const parts = answers.map((answer) => {
        const selected = answer.selected.map((item) => item.label + " (" + item.id + ")");
        const custom = answer.customText ? ((answer.customMode === "option" ? "custom" : "comment") + ' "' + answer.customText + '"') : "";
        const value = selected.concat(custom ? [custom] : []).join(", ") || "no answer";
        return answer.questionId + ": " + value;
      });
      return "User submitted card " + String(card.id) + ": " + parts.join("; ") + ".";
    }

    async function onSubmit() {
      if (!card || locked) return;
      const answers = collectAnswers();
      if (answers.some((answer) => !questionAnswered(answer))) return;
      locked = true;
      document.querySelectorAll("#questions input, #questions button, #submit").forEach((el) => { el.disabled = true; });
      try {
        if (waitMode()) {
          await sendRequest("tools/call", {
            name: "submit_questions",
            arguments: { id: String(card.id), answers }
          });
          document.getElementById("status").textContent = "Submitted";
        } else {
          await sendRequest("ui/message", {
            role: "user",
            content: [{ type: "text", text: followUpText(answers) }]
          });
          document.getElementById("status").textContent = "Sent";
        }
      } catch (error) {
        locked = false;
        document.querySelectorAll("#questions input, #questions button").forEach((el) => { el.disabled = false; });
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
        const data = result.structuredContent || result;
        if (!locked && data && data.questions) render(data);
        if (!locked) document.getElementById("status").textContent = "Ready";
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
          title: "Preview questions",
          wait: false,
          questions: [
            {
              id: "preview-q",
              prompt: "Handshake runs inside Cursor.",
              options: [{ id: "ok", label: "OK", recommended: true }]
            }
          ]
        });
      }
    }

    initialize();
  <\/script>
</body>
</html>`;
}
