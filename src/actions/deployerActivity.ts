import { z } from "zod";
import { deployerActivity } from "../tools/index.js";

export const deployerActivityAction = {
  name: "RHC_DEPLOYER_ACTIVITY_ACTION",
  similes: ["rhc dev activity", "robinhood chain developer timeline", "did the dev sell on robinhood chain", "rhc deployer buys and sells"],
  description:
    "Get a Robinhood Chain developer's launches and own-token buys/sells (types launch, dev_buy, dev_sell) as one timeline, newest first, keyset paged with next_cursor. since defaults to 30 days, at most 90. The trade scan is bounded: coverage.scan_truncated plus next_cursor say where it stopped. Transfers and linked wallets are not included. event_id equals the rhc:dev_activity WS id. PRO+.",
  examples: [
    [{ input: { address: "0x1234567890abcdef1234567890abcdef12345678", types: "dev_sell" }, output: { status: "success" }, explanation: "A developer's sells of their own tokens" }],
  ],
  schema: z.object({
    address: z.string().regex(/^0x[0-9a-fA-F]{40}$/).describe("Developer (deployer) address (0x, 40 hex)"),
    limit: z.number().int().min(1).max(200).optional().describe("Events per page (1-200, default 100)"),
    since: z.string().optional().describe("Window start, ISO 8601 (default 30 days ago, clamped to 90 days)"),
    types: z.string().optional().describe("Comma list of launch, dev_buy, dev_sell (default all)"),
    cursor: z.string().optional().describe("next_cursor from the previous page"),
  }),
  handler: async (agent: unknown, input: { address: string; limit?: number; since?: string; types?: string; cursor?: string }) => {
    try {
      return { status: "success", result: await deployerActivity(agent, input) };
    } catch (err) {
      return { status: "error", message: (err as Error).message };
    }
  },
};
