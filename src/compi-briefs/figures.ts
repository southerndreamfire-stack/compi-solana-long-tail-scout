import type { FigureSource, TaggedFigure } from "./types.js";

export function tagFigure(params: {
  key: string;
  value: number | string | null;
  unit?: string;
  source: FigureSource | null;
  nullReason?: string;
}): TaggedFigure {
  if (params.value === null && !params.nullReason) {
    return {
      key: params.key,
      value: null,
      unit: params.unit,
      source: params.source,
      nullReason: "value_missing_in_upstream",
    };
  }
  return {
    key: params.key,
    value: params.value,
    unit: params.unit,
    source: params.source,
    nullReason: params.value === null ? params.nullReason : undefined,
  };
}

export function coingeckoSource(
  endpoint: string,
  fieldPath: string,
  fetchedAtUtc: string,
): FigureSource {
  return {
    provider: "coingecko",
    endpoint,
    fieldPath,
    fetchedAtUtc,
  };
}