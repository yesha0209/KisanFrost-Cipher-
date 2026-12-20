import { ok, type Result } from "./common";

export const handler = async (): Promise<Result> =>
  ok({ status: "ok", service: "kisanfrost-api", version: "2.0.0", time: new Date().toISOString() });
