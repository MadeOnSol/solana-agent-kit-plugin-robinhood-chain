import { z } from "zod";
import { tokenKolTrades } from "../tools/index.js";

export const tokenKolTradesAction = {
  name: "RHC_TOKEN_KOL_TRADES_ACTION",
  similes: ["rhc kol trades on token", "which kols traded this robinhood chain token", "robinhood chain kol buys and sells on token"],
  description:
    "List every stored KOL trade on one Robinhood Chain token, newest first: kol_name, evm_address, action, eth_amount, token_amount, price and market cap at the trade, dex, tx_hash, block_number, traded_at. Keyset paged with next_cursor / has_more. Filter by action, kol (0x address) and since (ISO time). BASIC gets a 5-minute delay and 20 rows. include_balances (PRO+) adds each KOL address's current balanceOf from our node; a failed read is unverified, never 0.",
  examples: [
    [{ input: { address: "0x1234567890abcdef1234567890abcdef12345678", action: "buy", limit: 50 }, output: { status: "success" }, explanation: "The 50 most recent KOL buys on one RHC token" }],
  ],
  schema: z.object({
    address: z.string().regex(/^0x[0-9a-fA-F]{40}$/).describe("Token address (0x, 40 hex)"),
    limit: z.number().int().min(1).max(200).optional().describe("Trades per page (1-200, default 100; BASIC is clamped to 20)"),
    action: z.enum(["buy", "sell"]).optional().describe("Filter by trade direction"),
    kol: z.string().regex(/^0x[0-9a-fA-F]{40}$/).optional().describe("Only this KOL address"),
    since: z.string().optional().describe("Only trades strictly after this ISO 8601 time"),
    cursor: z.string().optional().describe("next_cursor from the previous page"),
    include_balances: z.boolean().optional().describe("PRO+: current balanceOf(token) per KOL address on the page"),
  }),
  handler: async (agent: unknown, input: { address: string; limit?: number; action?: "buy" | "sell"; kol?: string; since?: string; cursor?: string; include_balances?: boolean }) => {
    try {
      return { status: "success", result: await tokenKolTrades(agent, input) };
    } catch (err) {
      return { status: "error", message: (err as Error).message };
    }
  },
};
