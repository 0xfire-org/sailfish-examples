"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  ArbWatcher: () => ArbWatcher
});
module.exports = __toCommonJS(index_exports);

// src/arbitrage.ts
var import_sailfish_sdk = require("sailfish-sdk");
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
    this.sailfish = new import_sailfish_sdk.Sailfish(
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
    if (!import_sailfish_sdk.DEFAULT_QUOTE_TOKEN_ADDRESSES.includes(tradeRaw.token_address_in) && !import_sailfish_sdk.DEFAULT_QUOTE_TOKEN_ADDRESSES.includes(tradeRaw.token_address_out)) {
      return;
    }
    if (tradeRaw.pool_type == import_sailfish_sdk.PoolType.PumpFunAmm || tradeRaw.pool_type == import_sailfish_sdk.PoolType.RadiumLaunchpad) return;
    await this.getBaseTokenAddress(tradeRaw.pool_address);
  }
  async onPoolInit(poolInit) {
    if (!import_sailfish_sdk.DEFAULT_QUOTE_TOKEN_ADDRESSES.includes(poolInit.token_0_mint) && !import_sailfish_sdk.DEFAULT_QUOTE_TOKEN_ADDRESSES.includes(poolInit.token_1_mint)) {
      return;
    }
    if (poolInit.pool_type == import_sailfish_sdk.PoolType.PumpFunAmm || poolInit.pool_type == import_sailfish_sdk.PoolType.RadiumLaunchpad) return;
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
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  ArbWatcher
});
//# sourceMappingURL=index.js.map