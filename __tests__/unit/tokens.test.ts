import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(process.cwd(), "src/styles/tokens.css"), "utf8");

const SEMANTIC_TOKENS = [
  "background",
  "foreground",
  "surface",
  "surface-muted",
  "border",
  "muted-foreground",
  "primary",
  "primary-foreground",
  "accent",
  "success",
  "warning",
  "danger",
  "ring",
];

// Text/background pairs that must meet WCAG AA (>= 4.5:1) in both modes.
const CONTRAST_PAIRS: Array<[text: string, background: string]> = [
  ["foreground", "background"],
  ["muted-foreground", "surface"],
  ["primary-foreground", "primary"],
  // Status tokens are used as text on the page and on cards.
  ["success", "background"],
  ["success", "surface"],
  ["warning", "background"],
  ["warning", "surface"],
  ["danger", "background"],
  ["danger", "surface"],
];

function parseDeclarations(block: string): Map<string, string> {
  const declarations = new Map<string, string>();
  for (const [, name, value] of block.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) {
    if (name !== undefined && value !== undefined) declarations.set(name, value.trim());
  }
  return declarations;
}

// Light block: top-level :root rules (primitives and semantics).
// Dark block: the :root inside @media (prefers-color-scheme: dark).
const darkMatch = css.match(
  /@media \(prefers-color-scheme: dark\)\s*\{\s*:root\s*\{([^}]*)\}\s*\}/,
);
const lightCss = css.replace(darkMatch?.[0] ?? "", "");
const lightBlock = parseDeclarations(
  [...lightCss.matchAll(/:root\s*\{([^}]*)\}/g)].map((m) => m[1]).join("\n"),
);
const darkBlock = parseDeclarations(darkMatch?.[1] ?? "");

const primitives = new Map([...lightBlock].filter(([name]) => name.startsWith("palette-")));
const lightSemantic = new Map([...lightBlock].filter(([name]) => !name.startsWith("palette-")));

const HEX = /^#[0-9a-f]{6}$/i;
const PALETTE_REF = /^var\(--(palette-[\w-]+)\)$/;

// Resolves a semantic token to its hex value through its primitive.
function resolve(block: Map<string, string>, token: string): string {
  const value = block.get(token);
  if (value === undefined) throw new Error(`token --${token} is not defined`);
  const primitive = PALETTE_REF.exec(value)?.[1];
  if (primitive === undefined)
    throw new Error(`--${token} must reference a primitive, not "${value}"`);
  const hex = primitives.get(primitive);
  if (hex === undefined)
    throw new Error(`--${token} references --${primitive}, which does not exist`);
  return hex;
}

function channel(hex: string, index: number): number {
  const c = parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16) / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  return 0.2126 * channel(hex, 0) + 0.7152 * channel(hex, 1) + 0.0722 * channel(hex, 2);
}

function contrast(a: string, b: string): number {
  const light = Math.max(luminance(a), luminance(b));
  const dark = Math.min(luminance(a), luminance(b));
  return (light + 0.05) / (dark + 0.05);
}

describe("color tokens", () => {
  it("defines primitives as hex values", () => {
    expect(primitives.size).toBeGreaterThan(0);
    for (const [name, value] of primitives) {
      expect(value, `--${name}`).toMatch(HEX);
    }
  });

  it("defines every semantic token in both light and dark blocks", () => {
    for (const token of SEMANTIC_TOKENS) {
      expect(lightSemantic.has(token), `light --${token}`).toBe(true);
      expect(darkBlock.has(token), `dark --${token}`).toBe(true);
    }
  });

  it("points every semantic token to an existing primitive in both modes", () => {
    for (const token of SEMANTIC_TOKENS) {
      expect(() => resolve(lightSemantic, token), `light --${token}`).not.toThrow();
      expect(() => resolve(darkBlock, token), `dark --${token}`).not.toThrow();
    }
  });

  it("defines no dark-mode semantic token without a light counterpart", () => {
    expect([...darkBlock.keys()].sort()).toEqual([...SEMANTIC_TOKENS].sort());
  });

  for (const [text, background] of CONTRAST_PAIRS) {
    it(`meets AA contrast (>= 4.5:1) for --${text} on --${background}`, () => {
      const lightRatio = contrast(resolve(lightSemantic, text), resolve(lightSemantic, background));
      const darkRatio = contrast(resolve(darkBlock, text), resolve(darkBlock, background));
      expect(lightRatio, "light").toBeGreaterThanOrEqual(4.5);
      expect(darkRatio, "dark").toBeGreaterThanOrEqual(4.5);
    });
  }
});
