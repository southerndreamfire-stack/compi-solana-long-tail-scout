import type { ToolEnvelope } from "./types.js";

export function okEnvelope<T>(asOf: string, data: T, reason: string | null = null): ToolEnvelope<T> {
  return { outcome: "ok", reason, asOf, data };
}

export function errorEnvelope<T>(asOf: string, reason: string): ToolEnvelope<T> {
  return { outcome: "error", reason, asOf, data: null };
}

export function ambiguousEnvelope<T>(asOf: string, data: T): ToolEnvelope<T> {
  return {
    outcome: "ambiguous",
    reason: "multiple candidates; no token selected",
    asOf,
    data,
  };
}

export function upstreamEnvelope<T>(asOf: string, reason: string): ToolEnvelope<T> {
  return {
    outcome: "UPSTREAM_UNAVAILABLE",
    reason,
    asOf,
    data: null,
  };
}