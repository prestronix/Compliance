// app/api/inngest/route.ts
import { serve } from "inngest/next";
import { inngest } from "@/inngest/client";
import { ingestAlerts } from "@/inngest/functions/ingestAlerts";
import { ingestMarketNews } from "@/inngest/functions/ingestMarketNews";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [ingestAlerts, ingestMarketNews],
});
