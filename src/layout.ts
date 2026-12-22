import { z } from "zod";

export const MAX_LAYOUT_DEPTH = 4;
export const MAX_BUTTONS_PER_CARD = 24;

const sizeSchema = z.enum(["compact", "hug", "stretch"]);
const gapSchema = z.enum(["sm", "md", "lg"]);
const cssSizeSchema = z.union([z.string(), z.number()]);

export type ButtonNode = {
  type: "button";
  id: string;
  label: string;
  message?: string;
  size?: "compact" | "hug" | "stretch";
  width?: string | number;
  height?: string | number;
};

export type StackNode = {
  type: "stack";
  direction: "vertical" | "horizontal";
  gap?: "sm" | "md" | "lg";
  children: LayoutNode[];
};

export type GridNode = {
  type: "grid";
  columns: number;
  gap?: "sm" | "md" | "lg";
  children: LayoutNode[];
};

export type LayoutNode = ButtonNode | StackNode | GridNode;

const buttonNodeSchema = z.object({
  type: z.literal("button"),
  id: z.string(),
  label: z.string(),
  message: z.string().optional(),
  size: sizeSchema.optional(),
  width: cssSizeSchema.optional(),
  height: cssSizeSchema.optional(),
});

export const layoutNodeSchema: z.ZodType<LayoutNode> = z.lazy(() =>
  z.union([
    buttonNodeSchema,
    z.object({
      type: z.literal("stack"),
      direction: z.enum(["vertical", "horizontal"]),
      gap: gapSchema.optional(),
      children: z.array(layoutNodeSchema),
    }),
    z.object({
      type: z.literal("grid"),
      columns: z.number().int().min(1).max(8),
      gap: gapSchema.optional(),
      children: z.array(layoutNodeSchema),
    }),
  ])
);

export function inspectLayout(node: LayoutNode, depth = 1): { depth: number; buttons: number } {
  if (node.type === "button") {
    return { depth, buttons: 1 };
  }
  let maxDepth = depth;
  let buttons = 0;
  for (const child of node.children) {
    const nested = inspectLayout(child, depth + 1);
    maxDepth = Math.max(maxDepth, nested.depth);
    buttons += nested.buttons;
  }
  return { depth: maxDepth, buttons };
}

export function layoutError(root: LayoutNode): string | null {
  const stats = inspectLayout(root);
  if (stats.depth > MAX_LAYOUT_DEPTH) {
    return `Layout depth ${stats.depth} exceeds the cap of ${MAX_LAYOUT_DEPTH}.`;
  }
  if (stats.buttons > MAX_BUTTONS_PER_CARD) {
    return `Card has ${stats.buttons} buttons; the cap is ${MAX_BUTTONS_PER_CARD}.`;
  }
  if (stats.buttons < 1) {
    return "Layout must contain at least one button.";
  }
  return null;
}
