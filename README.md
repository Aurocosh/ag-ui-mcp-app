# ag-ui-mcp-app

Cursor MCP App that shows chat cards for button layouts, checkbox multi-select, and questions.

`show_buttons` renders nested vertical, horizontal, and grid layouts over stdio. `show_checkboxes` renders a vertical multi-select form. `show_questions` renders an AskQuestion-style form and returns immediately. Omitted `wait` means the agent should then call `await_questions` and wait for submit. Each question always has a custom text box and a small A/C toggle before it. A means alternative answer; C means comment. Optional `customMode` sets the starting toggle; omitted means alternative answer. The user can still toggle.

Requires Node.js 18 or later. Source: [Aurocosh/ag-ui-mcp-app](https://github.com/Aurocosh/ag-ui-mcp-app). License: MIT.

## Install and launch

Add this stdio server to Cursor MCP config:

```json
{
  "mcpServers": {
    "ag-ui-mcp-app": {
      "command": "npx",
      "args": ["-y", "ag-ui-mcp-app"]
    }
  }
}
```

`npx` downloads the published package and starts the built server. Pin a version with `ag-ui-mcp-app@0.1.0` if you do not want npm to re-resolve on each launch.

## Develop locally

```bash
npm install
npm run build
```

Launch `node` against `dist/index.js`. `npm start` does the same. After a source change, rebuild and reconnect the MCP server.

Do not add Cursor config files to this repository.
