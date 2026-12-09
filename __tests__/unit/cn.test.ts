import { describe, expect, it } from "vitest";
import { cn } from "@/lib/cn";

describe("cn", () => {
  it("une clases con un único espacio", () => {
    expect(cn("text-foreground", "p-4")).toBe("text-foreground p-4");
  });

  it("descarta valores falsy (false, null, undefined)", () => {
    expect(cn("p-4", false, null, undefined, "m-2")).toBe("p-4 m-2");
  });

  it("devuelve cadena vacía para cadena vacía o sin entradas", () => {
    expect(cn("")).toBe("");
    expect(cn()).toBe("");
    expect(cn(false, null, undefined)).toBe("");
  });

  it("normaliza espacios múltiples, tabuladores y saltos de línea", () => {
    expect(cn("  p-4   m-2 ", "\tflex\n gap-2  ")).toBe("p-4 m-2 flex gap-2");
  });

  it("ignora cadenas solo con espacios", () => {
    expect(cn("   ", "rounded-md")).toBe("rounded-md");
  });
});
