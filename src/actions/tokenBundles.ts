import { z } from "zod";
import { tokenBundles, tokenBundleShare } from "../tools/index.js";

export const tokenBundlesAction = {
  name: "RHC_TOKEN_BUNDLES_ACTION",
  similes: ["robinhood chain bundle clusters", "rhc coordinated buys", "rhc later bundles", "rhc buy clusters"],
  description:
    "List every coordinated buy cluster on a Robinhood Chain token: blocks in a 1h/6h/24h window (default 24h) where at least min_wallets (3-20, default 3) distinct effective trading accounts (ERC-4337 senders resolved) bought, the launch bundle and clusters that enter later. Per cluster: block_number, at, phase, wallet_count, new_wallets, same_tx_groups, eth_volume, token_volume_raw, wallets. summary.baseline shows buys per active block, so a cluster is evidence, not a verdict. include_balances adds held_now to the 3 most recent clusters. PRO+.",
  examples: [
    [{ input: { address: "0x1234567890abcdef1234567890abcdef12345678", window: "6h" }, output: { status: "success" }, explanation: "Buy clusters on one RHC token in the last 6 hours" }],
  ],
  schema: z.object({
    address: z.string().regex(/^0x[0-9a-fA-F]{40}$/).describe("Token address (0x, 40 hex)"),
    window: z.enum(["1h", "6h", "24h"]).optional().describe("Lookback window (default 24h)"),
    min_wallets: z.number().int().min(3).max(20).optional().describe("Minimum distinct buyers in one block (default 3)"),
    limit: z.number().int().min(1).max(100).optional().describe("Max clusters (1-100, default 50)"),
    include_balances: z.boolean().optional().describe("Add held_now (balanceOf from our node) to the 3 most recent clusters"),
  }),
  handler: async (agent: unknown, input: { address: string; window?: "1h" | "6h" | "24h"; min_wallets?: number; limit?: number; include_balances?: boolean }) => {
    try {
      return { status: "success", result: await tokenBundles(agent, input) };
    } catch (err) {
      return { status: "error", message: (err as Error).message };
    }
  },
};

export const tokenBundleShareAction = {
  name: "RHC_TOKEN_BUNDLE_SHARE_ACTION",
  similes: ["rhc bundle share", "robinhood chain bundled supply now", "how much supply do bundles hold now on robinhood chain"],
  description:
    "Get one figure for a Robinhood Chain token: bundled_pct_of_supply_now (0-1), the share of supply held right now by every bundle wallet (launch bundle plus the window's buy clusters, each wallet once), balanceOf from our node in one Multicall3 batch. It is null with a reason (held_now.incomplete_reason) unless every wallet was read. scope launch_cohort_only = only the launch bundle was counted. Cached 30 s per token. PRO+.",
  examples: [
    [{ input: { address: "0x1234567890abcdef1234567890abcdef12345678" }, output: { status: "success" }, explanation: "How much of supply all bundle wallets hold now" }],
  ],
  schema: z.object({
    address: z.string().regex(/^0x[0-9a-fA-F]{40}$/).describe("Token address (0x, 40 hex)"),
    window: z.enum(["1h", "6h", "24h"]).optional().describe("Which later clusters to include (default 24h; the launch bundle is always included)"),
    min_wallets: z.number().int().min(3).max(20).optional().describe("Minimum distinct buyers in one block (default 3)"),
  }),
  handler: async (agent: unknown, input: { address: string; window?: "1h" | "6h" | "24h"; min_wallets?: number }) => {
    try {
      return { status: "success", result: await tokenBundleShare(agent, input) };
    } catch (err) {
      return { status: "error", message: (err as Error).message };
    }
  },
};
