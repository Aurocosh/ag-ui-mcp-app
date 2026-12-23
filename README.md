# ag-ui-mcp-app

Cursor MCP App that drops interactive chat cards into the conversation. An agent calls a tool; Cursor mounts a small UI card; the person clicks or submits; the result comes back to the agent.

This package is a local stdio server. It currently ships three cards:

| Card | Tool | What the person sees | How the answer returns |
|------|------|----------------------|------------------------|
| Buttons | `show_buttons` | Nested vertical, horizontal, and grid button layouts | The tool returns immediately. A later click arrives as a new chat message. |
| Checkboxes | `show_checkboxes` | A vertical multi-select form with Submit | The tool returns immediately. A later submit arrives as a new chat message. |
| Questions | `show_questions` | An AskQuestion-style form: options plus custom text | The tool returns immediately so the card can mount. With wait (the default), the agent then calls `await_questions` and waits for submit. |

Requires Node.js 18 or later. Source: [Aurocosh/ag-ui-mcp-app](https://github.com/Aurocosh/ag-ui-mcp-app). License: MIT.

## Buttons

`show_buttons` takes a card `id` and a `root` layout node. Nodes are `stack` (`vertical` or `horizontal`), `grid` (`columns` 1–8), and `button`. Optional card fields: `title`, `prompt`, `clickMode` (`once` locks the other buttons after the first click; `repeat` leaves them clickable). Layout depth is capped at 4. A card can hold at most 24 buttons. Button size tokens: `compact`, `hug`, `stretch`, plus optional `width` / `height`.

A button can set `message`. If it does, the follow-up chat text is that message. Otherwise the follow-up names the clicked label and card id.

![Buttons card with Staging, Canary, and Production](assets/buttons-card.png)

After `show_buttons` returns, finish the reply. Do not wait for the click in that same turn.

```json
{
  "id": "deploy-choice",
  "title": "Deploy",
  "prompt": "Pick an environment.",
  "clickMode": "once",
  "root": {
    "type": "stack",
    "direction": "vertical",
    "gap": "md",
    "children": [
      { "type": "button", "id": "staging", "label": "Staging", "size": "stretch" },
      {
        "type": "grid",
        "columns": 2,
        "gap": "sm",
        "children": [
          { "type": "button", "id": "canary", "label": "Canary", "size": "stretch" },
          { "type": "button", "id": "production", "label": "Production", "size": "stretch" }
        ]
      }
    ]
  }
}
```

## Checkboxes

`show_checkboxes` takes a card `id` and `options` (`id`, `label`). Optional: `title`, `prompt`, `minSelected` (default 0), `maxSelected` (omit for no max), `submitLabel` (default `Submit`). Empty submit is allowed when `minSelected` is 0.

![Checkboxes card with Cheese selected](assets/checkboxes-card.png)

After `show_checkboxes` returns, finish the reply. Do not wait for submit in that same turn.

```json
{
  "id": "toppings",
  "title": "Toppings",
  "prompt": "Choose extras.",
  "options": [
    { "id": "cheese", "label": "Cheese" },
    { "id": "olives", "label": "Olives" },
    { "id": "peppers", "label": "Peppers" }
  ],
  "minSelected": 1,
  "maxSelected": 2,
  "submitLabel": "Add"
}
```

## Questions

`show_questions` takes a card `id` and `questions` (max 8). Each question has `id`, `prompt`, and `options` (max 8, each `id` / `label`, optional `recommended`). Optional question fields: `allowMultiple`, `customMode` (`option` or `comment`).

Custom text is always shown. A small square toggle before the box shows `A` or `C`. `A` means the custom text is an alternative answer; on single-select it replaces the listed choice. `C` means the custom text is a comment. Optional agent `customMode` sets only the starting toggle. Omitted means `A`. The person filling the card can still toggle.

Omitted `wait` means wait. After `show_questions` returns, write the chat instructions, then call `await_questions` with the same card id. Calling `await_questions` in the same turn as the card can hide those instructions until after submit. `wait: false` means do not call `await_questions`; a later submit arrives as a new chat message.

![Questions card with A/C custom-text toggles](assets/questions-card.png)

`submit_questions` is used by the card. Do not call it from the agent.

```json
{
  "id": "release-plan",
  "title": "Release plan",
  "questions": [
    {
      "id": "channel",
      "prompt": "Which channel should this release use?",
      "options": [
        { "id": "stable", "label": "Stable", "recommended": true },
        { "id": "beta", "label": "Beta" }
      ]
    },
    {
      "id": "notes",
      "prompt": "Anything else to record?",
      "customMode": "comment",
      "options": [
        { "id": "none", "label": "Nothing else" },
        { "id": "follow-up", "label": "Needs a follow-up" }
      ]
    }
  ]
}
```

Then, after the card is visible:

```json
{ "id": "release-plan" }
```

as the arguments to `await_questions`.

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
