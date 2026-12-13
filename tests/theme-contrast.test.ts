import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

type Rgb = readonly [number, number, number];

const css = readFileSync(fileURLToPath(new URL("../src/app/globals.css", import.meta.url)), "utf8");

const INK: Rgb = [17, 17, 17];
const CREAM: Rgb = [243, 238, 227];
const ORANGE: Rgb = [217, 84, 30];

function themeBlock(selector: string): string {
  const start = css.indexOf(selector);
  if (start === -1) {
    throw new Error(`Theme block ${selector} not found`);
  }
  const end = css.indexOf("}", start);
  if (end === -1) {
    throw new Error(`Theme block ${selector} is not closed`);
  }
  return css.slice(start, end);
}

function tokenChannels(block: string, token: string): Rgb {
  const match = new RegExp(`--${token}:\\s*(\\d+)\\s+(\\d+)\\s+(\\d+)`).exec(block);
  const red = match?.[1];
  const green = match?.[2];
  const blue = match?.[3];
  if (!red || !green || !blue) {
    throw new Error(`Token --${token} not found`);
  }
  return [Number(red), Number(green), Number(blue)];
}

function relativeLuminance([red, green, blue]: Rgb): number {
  const channel = (value: number): number => {
    const scaled = value / 255;
    return scaled <= 0.04045 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
  };

  return 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue);
}

function contrastRatio(first: Rgb, second: Rgb): number {
  const lighter = Math.max(relativeLuminance(first), relativeLuminance(second));
  const darker = Math.min(relativeLuminance(first), relativeLuminance(second));
  return (lighter + 0.05) / (darker + 0.05);
}

const themes = [
  { name: "light", block: themeBlock(":root") },
  { name: "dark", block: themeBlock(".dark") },
];

describe.each(themes)("$name theme contrast", ({ block }) => {
  it("keeps primary button text at WCAG AA", () => {
    const foreground = tokenChannels(block, "primary-foreground");
    const primary = tokenChannels(block, "primary");

    expect(primary).toEqual([...ORANGE]);
    expect(contrastRatio(foreground, primary)).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps body text at WCAG AA", () => {
    const background = tokenChannels(block, "background");
    const foreground = tokenChannels(block, "foreground");
    expect(contrastRatio(background, foreground)).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps muted text at WCAG AA", () => {
    const background = tokenChannels(block, "background");
    const card = tokenChannels(block, "card");
    const muted = tokenChannels(block, "muted-foreground");
    expect(contrastRatio(background, muted)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(card, muted)).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps card, secondary, and destructive surfaces at WCAG AA", () => {
    const card = tokenChannels(block, "card");
    const cardForeground = tokenChannels(block, "card-foreground");
    const secondary = tokenChannels(block, "secondary");
    const secondaryForeground = tokenChannels(block, "secondary-foreground");
    const destructive = tokenChannels(block, "destructive");
    const destructiveForeground = tokenChannels(block, "destructive-foreground");

    expect(contrastRatio(card, cardForeground)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(secondary, secondaryForeground)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(destructive, destructiveForeground)).toBeGreaterThanOrEqual(4.5);
  });

  it("derives every color token strictly from ink, cream, and burnt orange", () => {
    const neutralTokens = [
      "background",
      "foreground",
      "card",
      "card-foreground",
      "popover",
      "popover-foreground",
      "primary-foreground",
      "secondary",
      "secondary-foreground",
      "muted",
      "muted-foreground",
      "accent-foreground",
      "destructive-foreground",
      "border",
      "input",
    ];

    for (const token of neutralTokens) {
      const [r, g, b] = tokenChannels(block, token);
      const t = (r - INK[0]) / (CREAM[0] - INK[0]);
      expect(t).toBeGreaterThanOrEqual(-0.01);
      expect(t).toBeLessThanOrEqual(1.01);
      expect(Math.abs(g - (INK[1] + t * (CREAM[1] - INK[1])))).toBeLessThanOrEqual(2);
      expect(Math.abs(b - (INK[2] + t * (CREAM[2] - INK[2])))).toBeLessThanOrEqual(2);
    }

    for (const accentToken of ["primary", "accent", "destructive", "ring"]) {
      expect(tokenChannels(block, accentToken)).toEqual([...ORANGE]);
    }
  });
});

describe("primary button foreground choice", () => {
  it("uses ink because cream fails AA on burnt orange", () => {
    expect(contrastRatio(INK, ORANGE)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(CREAM, ORANGE)).toBeLessThan(4.5);
  });
});
