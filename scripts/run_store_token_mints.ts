import { Filter, PoolInit, Sailfish, SailfishCallbacks, SailfishMessage, TokenInit, TokenMint, Trade, TradeRaw } from "sailfish-sdk";


const callbacks: SailfishCallbacks = {
  onMessage: (message: SailfishMessage) => { },
  onTokenInit: (message: TokenInit) => { },
  onTokenMint: (message: TokenMint) => {
    const stamp = new Date().toISOString();
    console.info(`[${stamp}] Token mint: ${message.mint} slot: ${message.tx.slot} amount: ${message.amount}`);
    // Here you can chose to save it to a database or a file.
  },
  onTokenGraduate: (message: PoolInit) => { },
  onPoolInit: (poolInit: PoolInit) => { },
  onTradeRaw: (tradeRaw: TradeRaw) => { },
  onTrade: (trade: Trade) => { },
};


const run = async () => {
  const sailfish = new Sailfish(callbacks, {} as Filter);
  sailfish.swim();
}

run()