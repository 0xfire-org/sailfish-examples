// src/arbitrage.ts
import { PoolType, Sailfish, DEFAULT_QUOTE_TOKEN_ADDRESSES } from "sailfish-sdk";
var ArbWatcher = class {
  constructor(minSpread = 0.01, arbCallback, logErrors = true) {
    this.tokenPoolsPriceMap = {};
    this.MAX_PARALLEL_REQUESTS = 10;
    this.parallelRequests = 0;
    const callbacks = {
      onMessage: (message) => {
      },
      onTradeRaw: (tradeRaw) => this.onTradeRaw(tradeRaw),
      onPoolInit: (poolInit) => this.onPoolInit(poolInit),
      onTokenInit: (tokenInit) => {
      },
      onTokenMint: (tokenMint) => {
      },
      onTokenGraduate: (poolInit) => {
      },
      onTrade: (trade) => this.onTrade(trade)
    };
    this.arbCallback = arbCallback;
    this.logErrors = logErrors;
    this.sailfish = new Sailfish(
      callbacks,
      {}
    );
  }
  async getBaseTokenAddress(poolAddress) {
    let poolInfo = this.sailfish.getPoolInfo(poolAddress);
    if (poolInfo !== null) {
      return poolInfo.base_token.address;
    } else {
      if (this.parallelRequests >= this.MAX_PARALLEL_REQUESTS) {
        return null;
      }
      this.parallelRequests++;
      let poolInfo2 = await this.sailfish.fetchPoolInfo(poolAddress);
      this.parallelRequests--;
      if (poolInfo2 instanceof Error) {
        if (this.logErrors) {
          console.error(`Error fetching pool info for: ${poolAddress} err: ${poolInfo2}`);
        }
        return null;
      } else {
        this.sailfish.insertPoolInfo(poolInfo2);
        return poolInfo2.base_token.address;
      }
    }
  }
  async onTradeRaw(tradeRaw) {
    if (!DEFAULT_QUOTE_TOKEN_ADDRESSES.includes(tradeRaw.token_address_in) && !DEFAULT_QUOTE_TOKEN_ADDRESSES.includes(tradeRaw.token_address_out)) {
      return;
    }
    if (tradeRaw.pool_type == PoolType.PumpFunAmm || tradeRaw.pool_type == PoolType.RadiumLaunchpad) return;
    await this.getBaseTokenAddress(tradeRaw.pool_address);
  }
  async onPoolInit(poolInit) {
    if (!DEFAULT_QUOTE_TOKEN_ADDRESSES.includes(poolInit.token_0_mint) && !DEFAULT_QUOTE_TOKEN_ADDRESSES.includes(poolInit.token_1_mint)) {
      return;
    }
    if (poolInit.pool_type == PoolType.PumpFunAmm || poolInit.pool_type == PoolType.RadiumLaunchpad) return;
    await this.getBaseTokenAddress(poolInit.pool_address);
  }
  onTrade(trade) {
    let key = `${trade.base_token_address}-${trade.quote_token_address}`;
    if (this.tokenPoolsPriceMap[key]) {
      this.tokenPoolsPriceMap[key][trade.pool_address] = parseFloat(trade.price);
    } else {
      this.tokenPoolsPriceMap[key] = {
        [trade.pool_address]: parseFloat(trade.price)
      };
    }
    this.evaluate(key);
  }
  async evaluate(key) {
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
        const spreadPct = (priceA - priceB) / priceB * 100;
        if (spread > 1) {
          console.info(`Arbitrage opportunity: ${poolA} -> ${poolB} | Spread: ${spread.toFixed(6)} (${spreadPct.toFixed(4)}%) | priceA: ${priceA} | priceB: ${priceB}`);
          this.arbCallback({
            poolA,
            poolB,
            spread,
            spreadPct
          });
        } else {
        }
      }
    }
  }
};
export {
  ArbWatcher
};
//# sourceMappingURL=index.mjs.map