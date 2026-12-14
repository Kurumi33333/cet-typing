import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const walk = (directory) => readdirSync(directory, { withFileTypes: true })
  .flatMap((entry) => {
    const url = new URL(entry.name + (entry.isDirectory() ? "/" : ""), directory);
    return entry.isDirectory() ? walk(url) : [url];
  });
const read = (url) => readFileSync(url, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const css = walk(new URL("../src/", import.meta.url))
  .filter((url) => url.pathname.endsWith(".css"))
  .map((url) => ({ path: url.pathname.split("/src/").pop(), source: read(url) }));

const isShared = (path) => path === "design-tokens.css" || path === "typography.css";
const instances = (source, expression) => [...source.matchAll(expression)].map((match) => match[1]);
const customProperty = /(--[\w-]+)\s*:/g;

describe("global design token contract", () => {
  it("defines shared token names centrally and resolves every CSS reference", () => {
    const dynamic = new Set(["--w", "--share", "--chevron-inset"]); // runtime data / local geometry
    const defined = new Set([...dynamic, ...css.flatMap(({ source }) => instances(source, customProperty))]);
    for (const { path, source } of css) {
      expect(instances(source, /var\(\s*(--[\w-]+)/g).filter((name) => !defined.has(name)), path).toEqual([]);
      if (!isShared(path)) {
        expect(instances(source, customProperty).filter((name) =>
          !dynamic.has(name) && /^(--color-|--font-|--type-|--leading-|--weight-|--tracking-|--radius-|--space-|--layout-|--motion-|--layer-)/.test(name),
        ), path).toEqual([]);
      }
    }
  });

  it("uses typography roles in application styles, not component and breakpoint literals", () => {
    for (const { path, source } of css.filter(({ path }) => !isShared(path))) {
      expect(instances(source, /(?<![\w-])(?:font(?:-size|-weight)?|line-height|letter-spacing)\s*:\s*([^;}]+)/g)
        .filter((value) => !/^(?:var\(--|inherit\b|normal\b)/.test(value)), path).toEqual([]);
    }
  });

  it("keeps the 12px small-text floor in base and responsive type tokens", () => {
    const source = css.find(({ path }) => path === "typography.css").source;
    const roles = [...source.matchAll(/(--type-[\w-]+)\s*:\s*([^;}]+)/g)];
    for (const [, name, value] of roles) {
      for (const [, number, unit] of value.matchAll(/(\d*\.?\d+)(rem|px)\b/g)) {
        expect(Number(number) * (unit === "rem" ? 16 : 1), name).toBeGreaterThanOrEqual(12);
      }
    }
  });

  it("keeps shared core palette values out of component UI declarations", () => {
    const palette = css.find(({ path }) => path === "design-tokens.css").source;
    const core = new Set(instances(palette, /--color-(?:canvas|ink(?:-muted)?|brand(?:-hover)?|border(?:-accent)?)\s*:\s*(#[\da-f]+)\s*;/gi)
      .map((hex) => hex.toLowerCase()));
    expect(core.size).toBeGreaterThanOrEqual(5);
    for (const { path, source } of css.filter(({ path }) => !isShared(path) && !path.startsWith("components/reactbits/"))) {
      const uiDeclarations = instances(source, /(?<![\w-])(?:color|background(?:-color)?|outline(?:-color)?|border(?:-(?:color|top|right|bottom|left))?)\s*:\s*([^;}]+)/g);
      const duplicated = uiDeclarations.flatMap((value) => value.match(/#[\da-f]{3,8}\b/gi) ?? [])
        .filter((hex) => core.has(hex.toLowerCase()));
      expect(duplicated, path).toEqual([]);
    }
  });

  it("keeps browser theme metadata in sync with the shared brand color", () => {
    const source = css.find(({ path }) => path === "design-tokens.css").source;
    const brand = source.match(/--color-brand\s*:\s*(#[\da-f]+)\s*;/i)?.[1];
    expect(brand).toBeTruthy();
    expect(read(new URL("../index.html", import.meta.url))).toContain(`name="theme-color" content="${brand}"`);
  });
});
