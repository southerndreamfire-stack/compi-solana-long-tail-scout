import type { FigureSource, SourcedFigure } from "./types.js";

export function sourcedFigure(params: {
  label: string;
  value: string | number | null;
  source: FigureSource | null;
  nullReason?: string;
}): SourcedFigure {
  if (params.value === null && !params.nullReason) {
    return {
      ...params,
      nullReason: "not_found",
    };
  }
  return params;
}

export function coinGeckoSource(path: string, field: string): FigureSource {
  return {
    provider: "CoinGecko",
    path,
    field,
  };
}

export function figureByLabel(figures: SourcedFigure[], label: string): SourcedFigure | undefined {
  return figures.find((f) => f.label === label);
}

export function numericFigure(figures: SourcedFigure[], label: string): number | null {
  const f = figureByLabel(figures, label);
  if (!f || f.value === null) return null;
  const n = typeof f.value === "number" ? f.value : Number(f.value);
  return Number.isFinite(n) ? n : null;
}

export function stringFigure(figures: SourcedFigure[], label: string): string | null {
  const f = figureByLabel(figures, label);
  if (!f || f.value === null) return null;
  return String(f.value);
}