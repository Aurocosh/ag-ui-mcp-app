export type CheckboxOption = {
  id: string;
  label: string;
};

export function checkboxError(input: {
  options: CheckboxOption[];
  minSelected?: number;
  maxSelected?: number;
}): string | null {
  if (!input.options.length) {
    return "Checkbox card needs at least one option.";
  }
  const ids = new Set<string>();
  for (const option of input.options) {
    if (ids.has(option.id)) {
      return `Duplicate checkbox id: ${option.id}.`;
    }
    ids.add(option.id);
  }
  const min = input.minSelected ?? 0;
  const max = input.maxSelected;
  if (min < 0) {
    return "minSelected cannot be negative.";
  }
  if (max !== undefined && max < 0) {
    return "maxSelected cannot be negative.";
  }
  if (max !== undefined && min > max) {
    return "minSelected cannot be greater than maxSelected.";
  }
  if (min > input.options.length) {
    return "minSelected cannot exceed the number of options.";
  }
  return null;
}
