import { TradeRaw, PoolInit, Trade } from 'sailfish-sdk';

interface TokenPoolsPriceMap {
    [baseTokenAddress: string]: Record<string, number>;
}
interface ArbOpportunity {
    poolA: string;
    poolB: string;
    spread: number;
    spreadPct: number;
}
declare class ArbWatcher {
    private tokenPoolsPriceMap;
    private sailfish;
    private arbCallback;
    private logErrors;
    private MAX_PARALLEL_REQUESTS;
    private parallelRequests;
    constructor(minSpread: number | undefined, arbCallback: (arb: ArbOpportunity) => void, logErrors?: boolean);
    getBaseTokenAddress(poolAddress: string): Promise<string | null>;
    onTradeRaw(tradeRaw: TradeRaw): Promise<void>;
    onPoolInit(poolInit: PoolInit): Promise<void>;
    onTrade(trade: Trade): void;
    evaluate(key: string): Promise<void>;
}

export { type ArbOpportunity, ArbWatcher, type TokenPoolsPriceMap };
