import { z } from "zod";
import { kolScoutLeaderboard } from "../tools/index.js";

export const kolScoutLeaderboardAction = {
  name: "RHC_KOL_SCOUT_LEADERBOARD_ACTION",
  similes: ["rhc scout leaderboard", "robinhood chain scouts", "which kols find tokens first on robinhood chain"],
  description:
    "Get the Robinhood Chain scout KOL leaderboard: KOLs whose first touches (a buy of a token no KOL bought before) drew other KOLs within 4 hours, over the last 30 days. Per KOL: first_touches_30d, avg_followers_4h, swarm_3plus_pct, swarm_5plus_pct, scout_tier (S >= 40 / A >= 25 / B >= 15 / C on swarm_3plus_pct) and evm_addresses. KOLs with fewer than min_first_touches (default 30) are left out. PRO+.",
  examples: [
    [{ input: { limit: 10, scout_tier: "A" }, output: { status: "success" }, explanation: "Top 10 tier-A scouts on Robinhood Chain" }],
  ],
  schema: z.object({
    limit: z.number().int().min(1).max(100).optional().describe("Rows (1-100, default 50)"),
    scout_tier: z.enum(["S", "A", "B", "C"]).optional().describe("Only this scout tier"),
    sort: z.enum(["scout_score", "n_first_touches_30d", "swarm_3plus_pct", "swarm_5plus_pct", "avg_followers_4h"]).optional().describe("Sort key (default swarm_3plus_pct; scout_score is an alias)"),
    min_first_touches: z.number().int().min(1).max(1000).optional().describe("Leave out KOLs with fewer first touches (default 30)"),
  }),
  handler: async (agent: unknown, input: { limit?: number; scout_tier?: "S" | "A" | "B" | "C"; sort?: "scout_score" | "n_first_touches_30d" | "swarm_3plus_pct" | "swarm_5plus_pct" | "avg_followers_4h"; min_first_touches?: number }) => {
    try {
      return { status: "success", result: await kolScoutLeaderboard(agent, input) };
    } catch (err) {
      return { status: "error", message: (err as Error).message };
    }
  },
};
