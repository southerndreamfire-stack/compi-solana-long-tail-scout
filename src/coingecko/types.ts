export type PoolAttributes = {
  address: string;
  name: string;
  pool_created_at?: string;
  reserve_in_usd?: string;
  base_token_price_usd?: string;
  volume_usd?: { h24?: string };
};

export type JsonApiItem<T> = {
  id: string;
  type: string;
  attributes: T;
  relationships?: Record<string, { data?: { id: string; type: string } }>;
};

export type SearchPoolsResponse = {
  data: JsonApiItem<PoolAttributes>[];
  included?: Array<{
    id: string;
    type: string;
    attributes: {
      address?: string;
      name?: string;
      symbol?: string;
      coingecko_coin_id?: string | null;
    };
  }>;
};

export type TokenResponse = {
  data: {
    attributes: {
      address: string;
      name: string;
      symbol: string;
      price_usd?: string;
      volume_usd?: { h24?: string };
      total_reserve_in_usd?: string;
      coingecko_coin_id?: string | null;
    };
  };
};

export type TokenInfoResponse = {
  data: {
    attributes: {
      address: string;
      name: string;
      symbol: string;
      mint_authority: string | null;
      freeze_authority: string | null;
      holders?: {
        count?: number;
        distribution_percentage?: {
          top_10?: number | null;
          [key: string]: number | null | undefined;
        };
      };
      gt_score?: number;
      gt_verified?: boolean;
      is_honeypot?: string;
    };
  };
};

export type TopHoldersResponse = {
  data: {
    attributes: {
      holders: Array<{
        rank: number;
        address: string;
        percentage: number | null;
      }>;
    };
  };
};

export type TokenPoolsResponse = {
  data: JsonApiItem<PoolAttributes>[];
};

export type MegafilterResponse = {
  data: JsonApiItem<PoolAttributes>[];
};

export type SimplePriceResponse = {
  [id: string]: { usd?: number };
};