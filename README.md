# ag-ui-mcp-app

Cursor MCP App that drops interactive chat cards into the conversation. An agent calls a tool; Cursor mounts a small UI card; the person clicks or submits; the result comes back to the agent.

This package is a local stdio server. It currently ships four cards:

| Card | Tool | What the person sees | How the answer returns |
|------|------|----------------------|------------------------|
| Buttons | `show_buttons` | Nested vertical, horizontal, and grid button layouts | The tool returns immediately. A later click arrives as a new chat message. |
| Checkboxes | `show_checkboxes` | A vertical multi-select form with Submit | The tool returns immediately. A later submit arrives as a new chat message. |
| Questions | `show_questions` | An AskQuestion-style form: options plus custom text | The tool returns immediately. A later submit arrives as a new chat message. |
| Inputs | `show_inputs` | Typed fields: text, textarea, integer, float, combo, spin | The tool returns immediately. Immediate Submit starts the next turn. Deferred Submit stores values for `read_inputs`. |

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

A horizontal row of `hug` buttons:

![Buttons card with Staging, Canary, and Production in a horizontal row](assets/buttons-horizontal-card.png)

```json
{
  "id": "deploy-row",
  "title": "Deploy",
  "prompt": "Pick an environment.",
  "clickMode": "once",
  "root": {
    "type": "stack",
    "direction": "horizontal",
    "gap": "sm",
    "children": [
      { "type": "button", "id": "staging", "label": "Staging", "size": "hug" },
      { "type": "button", "id": "canary", "label": "Canary", "size": "hug" },
      { "type": "button", "id": "production", "label": "Production", "size": "hug" }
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

After `show_questions` returns, finish the reply. Do not wait for submit in that same turn.

![Questions card with A/C custom-text toggles](assets/questions-card.png)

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

## Inputs

`show_inputs` takes a card `id` and `fields` (max 12). Each field has `id`, `type`, and `label`. Types: `text`, `textarea`, `integer`, `float`, `combo`, `spin`. Optional field properties: `value` (suggested default), `required`, `placeholder`, `min`, `max`, `step`, `maxLength`, `labelLayout` (`inline` or `stacked`) to override the card. Combo fields also take `options` (`id`, `label`) and accept only those ids. Spin fields need `min`, `max`, and `step`. Textarea stays stacked even when the card or field asks for inline.

Optional card fields: `title`, `prompt`, `submitLabel` (default `Submit`), `submitMode` (`immediate` or `deferred`; omitted means `immediate`), `labelLayout` (`inline` or `stacked`; omitted means `inline` — label and control on one line), `layout` (`stack` or `grid`; omitted means `stack`), and `columns` (1–8, required when `layout` is `grid`). Grid fields fill left to right.

Required empty fields block Submit. Optional empty fields come back with an empty value. The card stays editable after Submit. A later Submit replaces the stored set.

Every Submit stores the values on the server. `immediate` then sends a chat message so the next agent turn receives the values. `deferred` stores only. `read_inputs` takes the card `id` and returns the last submitted set, or not-submitted. Live unsubmitted keystrokes are not published. If nothing was submitted, use the defaults you offered.

Use `show_questions` for option lists. Use `show_inputs` for typed values, suggested text, numbers, combo, and spin.

After `show_inputs` returns, finish the reply. Do not wait for submit in that same turn.

![Inputs card with suggested subject, notes, channel, and retries](assets/inputs-card.png)

```json
{
  "id": "release-fields",
  "title": "Release fields",
  "prompt": "Edit the suggestion or leave it as is.",
  "submitMode": "immediate",
  "fields": [
    {
      "id": "subject",
      "type": "text",
      "label": "Subject",
      "value": "Add typed input cards",
      "required": true
    },
    {
      "id": "notes",
      "type": "textarea",
      "label": "Notes"
    },
    {
      "id": "channel",
      "type": "combo",
      "label": "Channel",
      "options": [
        { "id": "stable", "label": "Stable" },
        { "id": "beta", "label": "Beta" }
      ],
      "value": "stable"
    },
    {
      "id": "retries",
      "type": "spin",
      "label": "Retries",
      "min": 0,
      "max": 5,
      "step": 1,
      "value": 1
    }
  ]
}
```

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

`npx` downloads the published package and starts the built server. Pin a version with `ag-ui-mcp-app@0.2.0` if you do not want npm to re-resolve on each launch.

## Develop locally

```bash
npm install
npm run build
```

Launch `node` against `dist/index.js`. `npm start` does the same. After a source change, rebuild and reconnect the MCP server.

Do not add Cursor config files to this repository.
