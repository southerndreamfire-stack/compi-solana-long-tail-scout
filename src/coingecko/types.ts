export type JsonApiPoolItem = {
  id: string;
  type: string;
  attributes: {
    address: string;
    name: string;
    pool_created_at: string;
    reserve_in_usd: string;
    volume_usd?: {
      h24?: string;
    };
    base_token_price_usd?: string;
    [key: string]: unknown;
  };
  relationships?: {
    base_token?: { data?: { id: string; type: string } };
    quote_token?: { data?: { id: string; type: string } };
    dex?: { data?: { id: string; type: string } };
  };
};

export type NewPoolsResponse = {
  data: JsonApiPoolItem[];
};

export type TokenInfoResponse = {
  data: {
    attributes: {
      address: string;
      name: string;
      symbol: string;
      mint_authority: string;
      freeze_authority: string;
      [key: string]: unknown;
    };
  };
};

export type TopHoldersResponse = {
  data: {
    attributes: {
      last_updated_at?: string;
      holders: Array<{
        rank: number;
        address: string;
        percentage: number | null;
      }>;
    };
  };
};

export type TokenPriceResponse = {
  data: {
    attributes: {
      token_prices: Record<string, string>;
    };
  };
};