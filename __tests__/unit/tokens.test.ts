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

// Pares texto/fondo que deben cumplir WCAG AA (>= 4.5:1) en ambos modos.
const CONTRAST_PAIRS: Array<[text: string, background: string]> = [
  ["foreground", "background"],
  ["muted-foreground", "surface"],
  ["primary-foreground", "primary"],
  // Los tokens de estado se usan como texto sobre la página y sobre tarjetas.
  ["success", "background"],
  ["success", "surface"],
  ["warning", "background"],
  ["warning", "surface"],
  ["danger", "background"],
  ["danger", "surface"],
];

function parseDeclarations(block: string): Map<string, string> {
  const declarations = new Map<string, string>();
  for (const match of block.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) {
    declarations.set(match[1], match[2].trim());
  }
  return declarations;
}

// Bloque claro: los :root de nivel superior (primitivos y semánticos).
// Bloque oscuro: el :root dentro de @media (prefers-color-scheme: dark).
const darkMatch = css.match(/@media \(prefers-color-scheme: dark\)\s*\{\s*:root\s*\{([^}]*)\}\s*\}/);
const lightCss = css.replace(darkMatch?.[0] ?? "", "");
const lightBlock = parseDeclarations(
  [...lightCss.matchAll(/:root\s*\{([^}]*)\}/g)].map((m) => m[1]).join("\n"),
);
const darkBlock = parseDeclarations(darkMatch?.[1] ?? "");

const primitives = new Map(
  [...lightBlock].filter(([name]) => name.startsWith("palette-")),
);
const lightSemantic = new Map(
  [...lightBlock].filter(([name]) => !name.startsWith("palette-")),
);

const HEX = /^#[0-9a-f]{6}$/i;
const PALETTE_REF = /^var\(--(palette-[\w-]+)\)$/;

// Resuelve un semántico a su hex a través de su primitivo.
function resolve(block: Map<string, string>, token: string): string {
  const value = block.get(token);
  if (value === undefined) throw new Error(`token --${token} no definido`);
  const ref = PALETTE_REF.exec(value);
  if (!ref) throw new Error(`--${token} debe apuntar a un primitivo, no a "${value}"`);
  const hex = primitives.get(ref[1]);
  if (hex === undefined) throw new Error(`--${token} apunta a --${ref[1]}, que no existe`);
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
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

describe("tokens de color", () => {
  it("define primitivos en formato hex", () => {
    expect(primitives.size).toBeGreaterThan(0);
    for (const [name, value] of primitives) {
      expect(value, `--${name}`).toMatch(HEX);
    }
  });

  it("cada semántico existe en el bloque claro y en el oscuro", () => {
    for (const token of SEMANTIC_TOKENS) {
      expect(lightSemantic.has(token), `claro --${token}`).toBe(true);
      expect(darkBlock.has(token), `oscuro --${token}`).toBe(true);
    }
  });

  it("cada semántico apunta a un primitivo existente en ambos modos", () => {
    for (const token of SEMANTIC_TOKENS) {
      expect(() => resolve(lightSemantic, token), `claro --${token}`).not.toThrow();
      expect(() => resolve(darkBlock, token), `oscuro --${token}`).not.toThrow();
    }
  });

  it("no define semánticos sin correspondencia en el modo oscuro", () => {
    expect([...darkBlock.keys()].sort()).toEqual([...SEMANTIC_TOKENS].sort());
  });

  for (const [text, background] of CONTRAST_PAIRS) {
    it(`contraste AA ≥ 4.5:1 para --${text} sobre --${background}`, () => {
      const lightRatio = contrast(resolve(lightSemantic, text), resolve(lightSemantic, background));
      const darkRatio = contrast(resolve(darkBlock, text), resolve(darkBlock, background));
      expect(lightRatio, "claro").toBeGreaterThanOrEqual(4.5);
      expect(darkRatio, "oscuro").toBeGreaterThanOrEqual(4.5);
    });
  }
});
