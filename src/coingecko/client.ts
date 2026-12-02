import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import type {
  JsonApiPoolItem,
  NewPoolsResponse,
  TokenInfoResponse,
  TopHoldersResponse,
  TokenPriceResponse,
} from "./types.js";

const API_ROOT = "https://pro-api.coingecko.com/api/v3";
const ONCHAIN = `${API_ROOT}/onchain`;
const SOLANA = "solana";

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

  private async loadFixture<T>(name: string, tokenAddress?: string): Promise<T> {
    const path = tokenAddress
      ? join(this.fixtureDir, name, `${tokenAddress}.json`)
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
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`CoinGecko HTTP ${res.status}: ${body}`);
    }
    return (await res.json()) as T;
  }

  async getNewPools(page = 1): Promise<NewPoolsResponse> {
    if (this.mode === "fixture") {
      return this.loadFixture<NewPoolsResponse>("new_pools");
    }
    const url = new URL(`${ONCHAIN}/networks/${SOLANA}/new_pools`);
    url.searchParams.set("include", "base_token,quote_token,dex");
    url.searchParams.set("page", String(page));
    return this.liveGet(url.toString());
  }

  async getTokenInfo(tokenAddress: string): Promise<TokenInfoResponse> {
    if (this.mode === "fixture") {
      return this.loadFixture<TokenInfoResponse>("token_info", tokenAddress);
    }
    const url = `${ONCHAIN}/networks/${SOLANA}/tokens/${tokenAddress}/info`;
    return this.liveGet(url);
  }

  async getTopHolders(tokenAddress: string): Promise<TopHoldersResponse> {
    if (this.mode === "fixture") {
      return this.loadFixture<TopHoldersResponse>("top_holders", tokenAddress);
    }
    const url = `${ONCHAIN}/networks/${SOLANA}/tokens/${tokenAddress}/top_holders`;
    return this.liveGet(url);
  }

  async getTokenPrice(tokenAddresses: string[]): Promise<TokenPriceResponse> {
    if (this.mode === "fixture") {
      return this.loadFixture<TokenPriceResponse>("token_price");
    }
    const url = `${ONCHAIN}/simple/networks/${SOLANA}/token_price/${tokenAddresses.join(",")}`;
    return this.liveGet(url);
  }
}

export function extractBaseTokenAddress(pool: JsonApiPoolItem): string | null {
  const id = pool.relationships?.base_token?.data?.id;
  if (!id || !id.startsWith("solana_")) return null;
  return id.slice("solana_".length);
}

export function sumTop10HolderPct(holders: TopHoldersResponse["data"]["attributes"]["holders"]): number | null {
  const top = holders
    .filter((h) => h.rank <= 10)
    .map((h) => h.percentage)
    .filter((p): p is number => p !== null);
  if (top.length === 0) return null;
  return top.reduce((a, b) => a + b, 0);
}