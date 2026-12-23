# ag-ui-mcp-app

Cursor MCP App that shows chat cards for button layouts, checkbox multi-select, and questions.

`show_buttons` renders nested vertical, horizontal, and grid layouts over stdio. `show_checkboxes` renders a vertical multi-select form. `show_questions` renders an AskQuestion-style form and returns immediately. Omitted `wait` means the agent should then call `await_questions` and wait for submit. Each question always has a custom text box and a small A/C toggle before it. A means alternative answer; C means comment. Optional `customMode` sets the starting toggle; omitted means alternative answer. The user can still toggle.

## Build

```bash
npm install
npm run build
```

Cursor should launch `node` against `dist/index.js`. Do not add Cursor config files to this repository.
