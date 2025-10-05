import { Filter, PoolInit, PoolType, type PoolInfo, Sailfish, type SailfishCallbacks, SailfishMessage, TokenInit, TokenMint, Trade, TradeRaw, DEFAULT_QUOTE_TOKEN_ADDRESSES } from "sailfish-sdk";


// @dev { baseTokenAddress: { poolAddress: price } }
export interface TokenPoolsPriceMap {
  [baseTokenAddress: string]: Record<string, number>;
}


export class ArbWatcher {
  private tokenPoolsPriceMap: TokenPoolsPriceMap = {};
  private sailfish: Sailfish;

  constructor() {
    const callbacks: SailfishCallbacks = {
      onMessage: (message: SailfishMessage) => { },
      onTradeRaw: (tradeRaw: TradeRaw) => this.onTradeRaw(tradeRaw),
      onPoolInit: (poolInit: PoolInit) => this.onPoolInit(poolInit),
      onTokenInit: (tokenInit: TokenInit) => { },
      onTokenMint: (tokenMint: TokenMint) => { },
      onTokenGraduate: (poolInit: PoolInit) => { },
      onTrade: (trade: Trade) => this.onTrade(trade),

    }
    this.sailfish = new Sailfish(
      callbacks,
      {} as Filter,
    );
  }

  public async getBaseTokenAddress(poolAddress: string): Promise<string | null> {
    let poolInfo: PoolInfo | null = this.sailfish.getPoolInfo(poolAddress);
    if (poolInfo !== null) {
      return poolInfo.base_token.address;
    } else {
      let poolInfo = await this.sailfish.fetchPoolInfo(poolAddress);
      if (poolInfo instanceof Error) {
        console.error(`Error fetching pool info for: ${poolAddress} err: ${poolInfo}`);
        return null;
      } else {
        this.sailfish.insertPoolInfo(poolInfo);
        return poolInfo.base_token.address;
      }
    }
  }

  public async onTradeRaw(tradeRaw: TradeRaw) {
    if (
      !DEFAULT_QUOTE_TOKEN_ADDRESSES.includes(tradeRaw.token_address_in) &&
      !DEFAULT_QUOTE_TOKEN_ADDRESSES.includes(tradeRaw.token_address_out)
    ) {
      return;
    }
    // console.debug(`Trade raw: ${tradeRaw.pool_address} type: ${tradeRaw.pool_type}`);
    if (tradeRaw.pool_type == PoolType.PumpFunAmm || tradeRaw.pool_type == PoolType.RadiumLaunchpad) return;
    await this.getBaseTokenAddress(tradeRaw.pool_address);
  }

  public async onPoolInit(poolInit: PoolInit) {
    if (
      !DEFAULT_QUOTE_TOKEN_ADDRESSES.includes(poolInit.token_0_mint) &&
      !DEFAULT_QUOTE_TOKEN_ADDRESSES.includes(poolInit.token_1_mint)
    ) {
      return;
    }
    // console.debug(`Pool init: ${poolInit.pool_address} type: ${poolInit.pool_type}`);
    if (poolInit.pool_type == PoolType.PumpFunAmm || poolInit.pool_type == PoolType.RadiumLaunchpad) return;
    await this.getBaseTokenAddress(poolInit.pool_address);
  }

  public onTrade(trade: Trade) {
    // console.debug(`Trade: ${trade.pool_address} price: ${trade.price}`);
    let key = `${trade.base_token_address}-${trade.quote_token_address}`;
    if (this.tokenPoolsPriceMap[key]) {
      this.tokenPoolsPriceMap[key][trade.pool_address] = parseFloat(trade.price)
    } else {
      this.tokenPoolsPriceMap[key] = {
        [trade.pool_address]: parseFloat(trade.price)
      }
    }
    this.evaluate(key);
  }

  public async evaluate(key: string) {
    const poolPrices = this.tokenPoolsPriceMap[key];

    const poolAddresses = Object.keys(poolPrices);

    for (let i = 0; i < poolAddresses.length; i++) {
      const poolA = poolAddresses[i];
      const priceA = poolPrices[poolA];

      for (let j = 0; j < poolAddresses.length; j++) {
        const poolB = poolAddresses[j];
        if (poolA === poolB) continue;

        const priceB = poolPrices[poolB];
        const spread = priceA / priceB;
        const spreadPct = ((priceA - priceB) / priceB) * 100;

        if (spread > 1) {
          console.info(`Arbitrage opportunity: ${poolA} -> ${poolB} | Spread: ${spread.toFixed(6)} (${spreadPct.toFixed(4)}%) | priceA: ${priceA} | priceB: ${priceB}`);
        } else {
          // console.info(`No arbitrage: ${poolA} -> ${poolB} | Spread: ${spread.toFixed(6)}`);
        }
      }
    }
  }

}