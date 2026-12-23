#!/usr/bin/env node
/**
 * Stdio MCP App server for Cursor chat cards.
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { checkboxError } from "./checkboxes.js";
import {
  inputsError,
  readInputSubmit,
  registerInputCard,
  storeInputSubmit,
  type InputField,
} from "./inputs.js";
import { layoutError, layoutNodeSchema } from "./layout.js";
import { customModeOf, questionsError } from "./questions.js";
import { BUTTONS_UI } from "./ui/buttons.js";
import { CHECKBOXES_UI } from "./ui/checkboxes.js";
import { INPUTS_UI } from "./ui/inputs.js";
import { QUESTIONS_UI } from "./ui/questions.js";

const BUTTONS_URI = "ui://ag-ui-mcp-app/buttons";
const CHECKBOXES_URI = "ui://ag-ui-mcp-app/checkboxes";
const QUESTIONS_URI = "ui://ag-ui-mcp-app/questions";
const INPUTS_URI = "ui://ag-ui-mcp-app/inputs";
const MIME = "text/html;profile=mcp-app";

const questionOptionSchema = z.object({
  id: z.string(),
  label: z.string(),
  recommended: z.boolean().optional(),
});

const questionSchema = z.object({
  id: z.string(),
  prompt: z.string(),
  options: z.array(questionOptionSchema),
  allowMultiple: z.boolean().optional(),
  customMode: z.enum(["option", "comment"]).optional().describe("Starting custom-text mode. option = alternative answer (A). comment = comment (C). Omitted means option. The user can still toggle."),
});

const comboOptionSchema = z.object({
  id: z.string(),
  label: z.string(),
});

const inputFieldSchema = z.object({
  id: z.string(),
  type: z.enum(["text", "textarea", "integer", "float", "combo", "spin"]),
  label: z.string(),
  value: z.union([z.string(), z.number()]).optional().describe("Suggested value the person can leave or edit"),
  required: z.boolean().optional(),
  placeholder: z.string().optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  step: z.number().optional(),
  maxLength: z.number().int().optional(),
  options: z.array(comboOptionSchema).optional().describe("Closed combo options. Required when type is combo."),
  labelLayout: z.enum(["inline", "stacked"]).optional().describe("Override the card label layout for this field. Textarea stays stacked."),
});

const fieldSubmitSchema = z.object({
  id: z.string(),
  value: z.union([z.string(), z.number()]),
});

const server = new McpServer({
  name: "ag-ui-mcp-app",
  version: "0.1.0",
});

server.resource(
  "buttons-ui",
  BUTTONS_URI,
  {
    description: "Button layout card",
    mimeType: MIME,
  },
  async (uri) => ({
    contents: [
      {
        uri: uri.href,
        mimeType: MIME,
        text: BUTTONS_UI(),
        _meta: {
          ui: {
            csp: {},
            prefersBorder: false,
          },
        },
      },
    ],
  })
);

server.registerTool(
  "show_buttons",
  {
    description:
      "Drop a nested button card into the chat. Layout nodes are stack (vertical or horizontal), grid (columns), and button. Size tokens: compact, hug, stretch, plus optional width/height. clickMode once disables the other buttons after the first click; repeat leaves them clickable. This tool returns immediately. Do not wait for a click. After calling it, complete your reply. If the user later clicks a button, a new chat message will arrive with that choice.",
    inputSchema: {
      id: z.string().describe("Card id"),
      title: z.string().optional().describe("Optional card title"),
      prompt: z.string().optional().describe("Optional prompt shown on the card"),
      clickMode: z.enum(["once", "repeat"]).optional().describe("once locks other buttons after a click; repeat keeps them clickable. Default once."),
      root: layoutNodeSchema.describe("Root layout node"),
    },
    _meta: {
      ui: {
        resourceUri: BUTTONS_URI,
        visibility: ["model", "app"],
      },
    },
  },
  async ({ id, title, prompt, clickMode, root }) => {
    const error = layoutError(root);
    if (error) {
      return {
        content: [{ type: "text" as const, text: error }],
        isError: true,
      };
    }
    const mode = clickMode ?? "once";
    return {
      content: [
        {
          type: "text" as const,
          text: "Button card displayed. Do not wait for a click.",
        },
      ],
      structuredContent: {
        id,
        title,
        prompt,
        clickMode: mode,
        root,
        waitForClick: false,
      },
    };
  }
);

server.resource(
  "checkboxes-ui",
  CHECKBOXES_URI,
  {
    description: "Checkbox multi-select card",
    mimeType: MIME,
  },
  async (uri) => ({
    contents: [
      {
        uri: uri.href,
        mimeType: MIME,
        text: CHECKBOXES_UI(),
        _meta: {
          ui: {
            csp: {},
            prefersBorder: false,
          },
        },
      },
    ],
  })
);

server.registerTool(
  "show_checkboxes",
  {
    description:
      "Drop a vertical checkbox multi-select card into the chat. Options are { id, label }. minSelected defaults to 0 and maxSelected is optional. Empty submit is allowed when min is 0. This tool returns immediately. Do not wait for submit. After calling it, complete your reply. If the user later submits, a new chat message will arrive with the selected set.",
    inputSchema: {
      id: z.string().describe("Card id"),
      title: z.string().optional().describe("Optional card title"),
      prompt: z.string().optional().describe("Optional prompt shown on the card"),
      options: z
        .array(
          z.object({
            id: z.string(),
            label: z.string(),
          })
        )
        .describe("Checkbox options"),
      minSelected: z.number().int().optional().describe("Minimum selected count. Default 0."),
      maxSelected: z.number().int().optional().describe("Maximum selected count. Omit for no max."),
      submitLabel: z.string().optional().describe("Submit button label. Default Submit."),
    },
    _meta: {
      ui: {
        resourceUri: CHECKBOXES_URI,
        visibility: ["model", "app"],
      },
    },
  },
  async ({ id, title, prompt, options, minSelected, maxSelected, submitLabel }) => {
    const error = checkboxError({ options, minSelected, maxSelected });
    if (error) {
      return {
        content: [{ type: "text" as const, text: error }],
        isError: true,
      };
    }
    return {
      content: [
        {
          type: "text" as const,
          text: "Checkbox card displayed. Do not wait for submit.",
        },
      ],
      structuredContent: {
        id,
        title,
        prompt,
        options,
        minSelected: minSelected ?? 0,
        maxSelected,
        submitLabel: submitLabel ?? "Submit",
        waitForSubmit: false,
      },
    };
  }
);

server.resource(
  "questions-ui",
  QUESTIONS_URI,
  {
    description: "AskQuestion-style questions card",
    mimeType: MIME,
  },
  async (uri) => ({
    contents: [
      {
        uri: uri.href,
        mimeType: MIME,
        text: QUESTIONS_UI(),
        _meta: {
          ui: {
            csp: {},
            prefersBorder: false,
          },
        },
      },
    ],
  })
);

server.registerTool(
  "show_questions",
  {
    description:
      "Drop an AskQuestion-style questions card into the chat. Each question has options and always allows custom text. A small A/C toggle before the custom box sets whether that text is an alternative answer or a comment. Optional customMode sets the starting toggle; omitted means option. The user can still toggle. allowMultiple defaults to single select. This tool returns immediately. Do not wait for submit. After calling it, complete your reply. If the user later submits, a new chat message will arrive with the answers.",
    inputSchema: {
      id: z.string().describe("Card id"),
      title: z.string().optional().describe("Optional card title"),
      questions: z.array(questionSchema).describe("Questions to show, max 8"),
    },
    _meta: {
      ui: {
        resourceUri: QUESTIONS_URI,
        visibility: ["model", "app"],
      },
    },
  },
  async ({ id, title, questions }) => {
    const error = questionsError(questions);
    if (error) {
      return {
        content: [{ type: "text" as const, text: error }],
        isError: true,
      };
    }
    const card = {
      id,
      title,
      questions: questions.map((question) => ({
        ...question,
        customMode: customModeOf(question),
      })),
      waitForSubmit: false,
    };
    return {
      content: [
        {
          type: "text" as const,
          text: "Questions card displayed. Do not wait for submit.",
        },
      ],
      structuredContent: card,
    };
  }
);

server.resource(
  "inputs-ui",
  INPUTS_URI,
  {
    description: "Typed inputs card",
    mimeType: MIME,
  },
  async (uri) => ({
    contents: [
      {
        uri: uri.href,
        mimeType: MIME,
        text: INPUTS_UI(),
        _meta: {
          ui: {
            csp: {},
            prefersBorder: false,
          },
        },
      },
    ],
  })
);

server.registerTool(
  "show_inputs",
  {
    description:
      "Drop a typed inputs card into the chat. Fields: text, textarea, integer, float, combo, spin. Max 12 fields. Optional suggested value, required, placeholder, and validation. labelLayout inline (default) puts the label and input on one line; stacked puts the label above. A field may override labelLayout. Textarea stays stacked. layout stack (default) or grid with columns 1-8. submitMode immediate (default) stores values and starts the next chat turn; deferred stores values only. This tool returns immediately. Do not wait for submit. After calling it, complete your reply. Immediate Submit later arrives as a new chat message. Use read_inputs to check stored values.",
    inputSchema: {
      id: z.string().describe("Card id"),
      title: z.string().optional().describe("Optional card title"),
      prompt: z.string().optional().describe("Optional prompt shown on the card"),
      fields: z.array(inputFieldSchema).describe("Typed fields, max 12"),
      submitLabel: z.string().optional().describe("Submit button label. Default Submit."),
      submitMode: z.enum(["immediate", "deferred"]).optional().describe("immediate stores and starts the next turn. deferred stores only. Default immediate."),
      labelLayout: z.enum(["inline", "stacked"]).optional().describe("Card default label layout. inline = label and input on one line. stacked = label above input. Default inline."),
      layout: z.enum(["stack", "grid"]).optional().describe("stack fills top to bottom. grid fills left to right. Default stack."),
      columns: z.number().int().min(1).max(8).optional().describe("Grid column count, 1-8. Required when layout is grid."),
    },
    _meta: {
      ui: {
        resourceUri: INPUTS_URI,
        visibility: ["model", "app"],
      },
    },
  },
  async ({ id, title, prompt, fields, submitLabel, submitMode, labelLayout, layout, columns }) => {
    const error = inputsError({
      id,
      title,
      prompt,
      fields: fields as InputField[],
      submitLabel,
      submitMode,
      labelLayout,
      layout,
      columns,
    });
    if (error) {
      return {
        content: [{ type: "text" as const, text: error }],
        isError: true,
      };
    }
    const card = registerInputCard({
      id,
      title,
      prompt,
      fields: fields as InputField[],
      submitLabel,
      submitMode,
      labelLayout,
      layout,
      columns,
    });
    return {
      content: [
        {
          type: "text" as const,
          text: "Inputs card displayed. Do not wait for submit.",
        },
      ],
      structuredContent: {
        ...card,
        waitForSubmit: false,
      },
    };
  }
);

server.registerTool(
  "submit_inputs",
  {
    description: "App-only callback that stores the last submitted inputs-card values.",
    inputSchema: {
      id: z.string().describe("Card id of the inputs form"),
      values: z.array(fieldSubmitSchema).describe("Submitted field values"),
    },
    _meta: {
      ui: {
        visibility: ["app"],
      },
    },
  },
  async ({ id, values }) => {
    const error = storeInputSubmit(id, values);
    if (error) {
      return {
        content: [{ type: "text" as const, text: error }],
        isError: true,
      };
    }
    return {
      content: [{ type: "text" as const, text: "Inputs stored." }],
      structuredContent: { id, stored: true },
    };
  }
);

server.registerTool(
  "read_inputs",
  {
    description:
      "Read the last submitted values for an inputs card. Returns submitted true with values, or submitted false when nothing has been submitted yet. Live unsubmitted keystrokes are not published. If nothing was submitted, use the defaults you offered.",
    inputSchema: {
      id: z.string().describe("Card id of the inputs form"),
    },
  },
  async ({ id }) => {
    const result = readInputSubmit(id);
    if ("error" in result) {
      return {
        content: [{ type: "text" as const, text: result.error }],
        isError: true,
      };
    }
    const text = result.submitted
      ? `Inputs card ${id} last submit: ${result.values.map((item) => `${item.id}=${item.value === "" ? '""' : String(item.value)}`).join("; ")}.`
      : `Inputs card ${id} has not been submitted.`;
    return {
      content: [{ type: "text" as const, text }],
      structuredContent: result,
    };
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("ag-ui-mcp-app running on stdio");
