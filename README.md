# ag-ui-mcp-app

Cursor MCP App that shows chat cards for button layouts, checkbox multi-select, and questions.

`show_buttons` renders nested vertical, horizontal, and grid layouts over stdio. `show_checkboxes` renders a vertical multi-select form. `show_questions` renders an AskQuestion-style form and returns immediately. Omitted `wait` means the agent should then call `await_questions` and wait for submit. Per question, `customMode: option` treats custom text as an alternative answer; omitted or `comment` keeps it as commentary.

## Build

```bash
npm install
npm run build
```

Cursor should launch `node` against `dist/index.js`. Do not add Cursor config files to this repository.
