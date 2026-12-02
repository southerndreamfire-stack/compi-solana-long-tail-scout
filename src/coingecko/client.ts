import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type {
  MegafilterResponse,
  SearchPoolsResponse,
  SimplePriceResponse,
  TokenInfoResponse,
  TokenPoolsResponse,
  TokenResponse,
  TopHoldersResponse,
} from "./types.js";

export const COINGECKO_API_ROOT = "https://pro-api.coingecko.com/api/v3";
const ONCHAIN = `${COINGECKO_API_ROOT}/onchain`;
export const SOLANA_NETWORK = "solana";

export type DataMode = "fixture" | "live";

export type CoinGeckoClientOptions = {
  mode: DataMode;
  apiKey?: string;
  fixtureDir?: string;
  fetchImpl?: typeof fetch;
};

const __dirname = dirname(fileURLToPath(import.meta.url));
const defaultFixtureDir = join(__dirname, "../../test/fixtures/coingecko");

export class CoinGeckoClient {
  readonly mode: DataMode;
  private apiKey?: string;
  private fixtureDir: string;
  private fetchImpl: typeof fetch;

  constructor(options: CoinGeckoClientOptions) {
    this.mode = options.mode;
    this.apiKey = options.apiKey;
    this.fixtureDir = options.fixtureDir ?? defaultFixtureDir;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  static fromEnv(): CoinGeckoClient {
    const mode = (process.env.COMPI_DATA_MODE === "live" ? "live" : "fixture") as DataMode;
    return new CoinGeckoClient({
      mode,
      apiKey: process.env.COINGECKO_PRO_API_KEY,
    });
  }

  private async loadFixture<T>(name: string, variant?: string): Promise<T> {
    const path = variant
      ? join(this.fixtureDir, name, `${variant}.json`)
      : join(this.fixtureDir, `${name}.json`);
    const raw = await readFile(path, "utf8");
    return JSON.parse(raw) as T;
  }

  private async liveGet<T>(url: string): Promise<T> {
    if (!this.apiKey) {
      throw new Error("COINGECKO_PRO_API_KEY is required for live mode");
    }
    const res = await this.fetchImpl(url, {
      headers: {
        Accept: "application/json",
        "x-cg-pro-api-key": this.apiKey,
      },
    });
    if (res.status === 401 || res.status === 403) {
      throw new Error("UPSTREAM_UNAVAILABLE: CoinGecko key rejected or plan gated");
    }
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`CoinGecko HTTP ${res.status}: ${body}`);
    }
    return (await res.json()) as T;
  }

  async searchPools(query: string): Promise<SearchPoolsResponse> {
    if (this.mode === "fixture") {
      return this.loadFixture<SearchPoolsResponse>("search_pools", query.replace(/\s+/g, "_").toLowerCase());
    }
    const url = new URL(`${ONCHAIN}/search/pools`);
    url.searchParams.set("query", query);
    url.searchParams.set("network", SOLANA_NETWORK);
    url.searchParams.set("include", "base_token,quote_token,dex");
    return this.liveGet(url.toString());
  }

  async getToken(tokenAddress: string): Promise<TokenResponse> {
    if (this.mode === "fixture") {
      return this.loadFixture<TokenResponse>("token", tokenAddress);
    }
    const url = `${ONCHAIN}/networks/${SOLANA_NETWORK}/tokens/${tokenAddress}`;
    return this.liveGet(url);
  }

  async getTokenInfo(tokenAddress: string): Promise<TokenInfoResponse> {
    if (this.mode === "fixture") {
      return this.loadFixture<TokenInfoResponse>("token_info", tokenAddress);
    }
    const url = `${ONCHAIN}/networks/${SOLANA_NETWORK}/tokens/${tokenAddress}/info`;
    return this.liveGet(url);
  }

  async getTopHolders(tokenAddress: string, holders = 40): Promise<TopHoldersResponse> {
    if (this.mode === "fixture") {
      return this.loadFixture<TopHoldersResponse>("top_holders", tokenAddress);
    }
    const url = new URL(`${ONCHAIN}/networks/${SOLANA_NETWORK}/tokens/${tokenAddress}/top_holders`);
    url.searchParams.set("holders", String(holders));
    return this.liveGet(url.toString());
  }

  async getTokenPools(tokenAddress: string): Promise<TokenPoolsResponse> {
    if (this.mode === "fixture") {
      return this.loadFixture<TokenPoolsResponse>("token_pools", tokenAddress);
    }
    const url = new URL(`${ONCHAIN}/networks/${SOLANA_NETWORK}/tokens/${tokenAddress}/pools`);
    url.searchParams.set("include", "base_token,quote_token,dex");
    return this.liveGet(url.toString());
  }

  async megafilter(params: Record<string, string | number | undefined>): Promise<MegafilterResponse> {
    if (this.mode === "fixture") {
      return this.loadFixture<MegafilterResponse>("megafilter");
    }
    const url = new URL(`${ONCHAIN}/pools/megafilter`);
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined) url.searchParams.set(k, String(v));
    }
    return this.liveGet(url.toString());
  }

  async simplePrice(coinId: string): Promise<SimplePriceResponse> {
    if (this.mode === "fixture") {
      return this.loadFixture<SimplePriceResponse>("simple_price", coinId);
    }
    const url = new URL(`${COINGECKO_API_ROOT}/simple/price`);
    url.searchParams.set("ids", coinId);
    url.searchParams.set("vs_currencies", "usd");
    return this.liveGet(url.toString());
  }
}

export function relationshipAddress(item: { relationships?: Record<string, { data?: { id: string } }> }, rel: string): string | null {
  const id = item.relationships?.[rel]?.data?.id;
  if (!id || !id.startsWith("solana_")) return null;
  return id.slice("solana_".length);
}

export function poolAgeHours(poolCreatedAt: string | undefined, asOf: Date): number | null {
  if (!poolCreatedAt) return null;
  const created = Date.parse(poolCreatedAt);
  if (Number.isNaN(created)) return null;
  return (asOf.getTime() - created) / (1000 * 60 * 60);
}

export function isLikelySolanaAddress(input: string): boolean {
  return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(input);
}