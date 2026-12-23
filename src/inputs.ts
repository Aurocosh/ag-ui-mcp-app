export const MAX_INPUT_FIELDS = 12;

export type InputFieldType = "text" | "textarea" | "integer" | "float" | "combo" | "spin";
export type SubmitMode = "immediate" | "deferred";
export type LabelLayout = "inline" | "stacked";
export type FieldLayout = "stack" | "grid";
export type InputValue = string | number;

export const MAX_INPUT_COLUMNS = 8;

export type ComboOption = {
  id: string;
  label: string;
};

export type InputField = {
  id: string;
  type: InputFieldType;
  label: string;
  value?: InputValue;
  required?: boolean;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
  maxLength?: number;
  options?: ComboOption[];
  labelLayout?: LabelLayout;
};

export type InputCard = {
  id: string;
  title?: string;
  prompt?: string;
  fields: InputField[];
  submitLabel?: string;
  submitMode?: SubmitMode;
  labelLayout?: LabelLayout;
  layout?: FieldLayout;
  columns?: number;
};

export type FieldSubmit = {
  id: string;
  value: InputValue;
};

export type InputReadResult =
  | { id: string; submitted: false }
  | { id: string; submitted: true; values: FieldSubmit[] };

const cards = new Map<string, InputCard>();
const submits = new Map<string, FieldSubmit[]>();

const FIELD_TYPES = new Set<InputFieldType>(["text", "textarea", "integer", "float", "combo", "spin"]);

export function submitModeOf(card: { submitMode?: string }): SubmitMode {
  return card.submitMode === "deferred" ? "deferred" : "immediate";
}

export function labelLayoutOf(value: { labelLayout?: string } | undefined): LabelLayout {
  return value?.labelLayout === "stacked" ? "stacked" : "inline";
}

export function fieldLayoutOf(card: { layout?: string }): FieldLayout {
  return card.layout === "grid" ? "grid" : "stack";
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function fieldAppliesMinMax(type: InputFieldType): boolean {
  return type === "integer" || type === "float" || type === "spin";
}

function valueError(field: InputField, value: InputValue | undefined, requiredEmptyOk: boolean): string | null {
  const empty = value === undefined || value === "";
  if (empty) {
    if (field.required && !requiredEmptyOk) {
      return `Field ${field.id} is required.`;
    }
    return null;
  }
  if (field.type === "text" || field.type === "textarea") {
    if (typeof value !== "string") {
      return `Field ${field.id} needs a string value.`;
    }
    if (field.maxLength != null && value.length > field.maxLength) {
      return `Field ${field.id} is longer than maxLength ${field.maxLength}.`;
    }
    return null;
  }
  if (field.type === "combo") {
    if (typeof value !== "string") {
      return `Field ${field.id} needs a combo option id.`;
    }
    const options = field.options ?? [];
    if (!options.some((option) => option.id === value)) {
      return `Field ${field.id} value is not a combo option.`;
    }
    return null;
  }
  if (!isFiniteNumber(value) && !(typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value)))) {
    return `Field ${field.id} needs a number.`;
  }
  const numeric = typeof value === "number" ? value : Number(value);
  if (field.type === "integer" && !Number.isInteger(numeric)) {
    return `Field ${field.id} needs an integer.`;
  }
  if (field.min != null && numeric < field.min) {
    return `Field ${field.id} is below min ${field.min}.`;
  }
  if (field.max != null && numeric > field.max) {
    return `Field ${field.id} is above max ${field.max}.`;
  }
  return null;
}

export function inputsError(card: InputCard): string | null {
  if (!card.fields.length) {
    return "Inputs card needs at least one field.";
  }
  if (card.fields.length > MAX_INPUT_FIELDS) {
    return `Card has ${card.fields.length} fields; the cap is ${MAX_INPUT_FIELDS}.`;
  }
  if (card.submitMode != null && card.submitMode !== "immediate" && card.submitMode !== "deferred") {
    return "submitMode must be immediate or deferred.";
  }
  if (card.labelLayout != null && card.labelLayout !== "inline" && card.labelLayout !== "stacked") {
    return "labelLayout must be inline or stacked.";
  }
  if (card.layout != null && card.layout !== "stack" && card.layout !== "grid") {
    return "layout must be stack or grid.";
  }
  if (fieldLayoutOf(card) === "grid") {
    if (card.columns == null || !Number.isInteger(card.columns) || card.columns < 1 || card.columns > MAX_INPUT_COLUMNS) {
      return `Grid layout needs columns from 1 to ${MAX_INPUT_COLUMNS}.`;
    }
  } else if (card.columns != null) {
    return "columns is only valid when layout is grid.";
  }
  const fieldIds = new Set<string>();
  for (const field of card.fields) {
    if (!field.id) {
      return "Each field needs an id.";
    }
    if (fieldIds.has(field.id)) {
      return `Duplicate field id: ${field.id}.`;
    }
    fieldIds.add(field.id);
    if (!FIELD_TYPES.has(field.type)) {
      return `Field ${field.id} has invalid type.`;
    }
    if (!field.label) {
      return `Field ${field.id} needs a label.`;
    }
    if (field.labelLayout != null && field.labelLayout !== "inline" && field.labelLayout !== "stacked") {
      return `Field ${field.id} labelLayout must be inline or stacked.`;
    }
    if (field.maxLength != null && (!Number.isInteger(field.maxLength) || field.maxLength < 1)) {
      return `Field ${field.id} maxLength must be a positive integer.`;
    }
    if (fieldAppliesMinMax(field.type)) {
      if (field.min != null && field.max != null && field.min > field.max) {
        return `Field ${field.id} min cannot be greater than max.`;
      }
    }
    if (field.type === "spin") {
      if (field.min == null || field.max == null || field.step == null) {
        return `Spin field ${field.id} needs min, max, and step.`;
      }
      if (field.step <= 0) {
        return `Spin field ${field.id} step must be greater than 0.`;
      }
    }
    if (field.type === "combo") {
      const options = field.options ?? [];
      if (!options.length) {
        return `Combo field ${field.id} needs at least one option.`;
      }
      const optionIds = new Set<string>();
      for (const option of options) {
        if (!option.id) {
          return `Combo field ${field.id} has an option without an id.`;
        }
        if (optionIds.has(option.id)) {
          return `Duplicate combo option id ${option.id} on field ${field.id}.`;
        }
        optionIds.add(option.id);
      }
    } else if (field.options != null) {
      return `Field ${field.id} cannot take combo options.`;
    }
    const defaultError = valueError(field, field.value, true);
    if (defaultError) {
      return `Default value is invalid: ${defaultError}`;
    }
  }
  return null;
}

export function registerInputCard(card: InputCard): InputCard {
  const stored: InputCard = {
    ...card,
    submitLabel: card.submitLabel ?? "Submit",
    submitMode: submitModeOf(card),
    labelLayout: labelLayoutOf(card),
    layout: fieldLayoutOf(card),
    columns: fieldLayoutOf(card) === "grid" ? card.columns : undefined,
  };
  cards.set(stored.id, stored);
  submits.delete(stored.id);
  return stored;
}

export function storeInputSubmit(id: string, values: FieldSubmit[]): string | null {
  const card = cards.get(id);
  if (!card) {
    return `No inputs card ${id}.`;
  }
  const byId = new Map<string, FieldSubmit>();
  for (const item of values) {
    if (byId.has(item.id)) {
      return `Duplicate submitted field id: ${item.id}.`;
    }
    byId.set(item.id, item);
  }
  const normalized: FieldSubmit[] = [];
  for (const field of card.fields) {
    const item = byId.get(field.id);
    if (!item) {
      return `Submitted values are missing field ${field.id}.`;
    }
    byId.delete(field.id);
    let value: InputValue = item.value;
    if (value !== "" && (field.type === "integer" || field.type === "float" || field.type === "spin")) {
      value = typeof value === "number" ? value : Number(value);
    }
    const error = valueError(field, value, false);
    if (error) {
      return error;
    }
    normalized.push({ id: field.id, value: value === undefined ? "" : value });
  }
  if (byId.size) {
    return `Submitted values include unknown field ${[...byId.keys()][0]}.`;
  }
  submits.set(id, normalized);
  return null;
}

export function readInputSubmit(id: string): InputReadResult | { error: string } {
  if (!cards.has(id)) {
    return { error: `No inputs card ${id}.` };
  }
  const values = submits.get(id);
  if (!values) {
    return { id, submitted: false };
  }
  return { id, submitted: true, values };
}
