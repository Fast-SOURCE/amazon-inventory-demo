import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { inventoryRouter } from "./routers/inventory";
import { skuRouter } from "./routers/sku";
import { forecastRouter } from "./routers/forecast";
import { alertRouter } from "./routers/alert";
import { replenishmentRouter } from "./routers/replenishment";
import { dashboardRouter } from "./routers/dashboard";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  dashboard: dashboardRouter,
  sku: skuRouter,
  inventory: inventoryRouter,
  forecast: forecastRouter,
  alert: alertRouter,
  replenishment: replenishmentRouter,
});

export type AppRouter = typeof appRouter;
