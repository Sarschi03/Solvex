import { config as loadEnv } from "dotenv";
import { z } from "zod";

export const envPath = new URL("../.env", import.meta.url);

export function localApiUrl(value: string): string {
  let url: URL;
  try { url = new URL(value); } catch { throw new Error("SOLVEX_API_URL ni veljaven lokalni URL."); }
  if (url.protocol !== "http:" || !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
    || url.username || url.password || url.search || url.hash || url.pathname.replace(/\/$/, "") !== "/api") {
    throw new Error("SOLVEX_API_URL mora biti lokalni HTTP naslov s potjo /api, brez poverilnic ali parametrov.");
  }
  return url.href.replace(/\/$/, "");
}

export type Config = { apiUrl: string; email: string; password: string };

export function readConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const schema = z.object({
    SOLVEX_AGENT_EMAIL: z.email().max(254).transform(value => value.toLowerCase()),
    SOLVEX_AGENT_PASSWORD: z.string().min(8).max(128),
  });
  const parsed = schema.safeParse(env);
  if (!parsed.success || parsed.data.SOLVEX_AGENT_PASSWORD === "replace-with-a-unique-random-password") {
    throw new Error("Nastavi SOLVEX_AGENT_EMAIL in SOLVEX_AGENT_PASSWORD za ločen račun (npm run setup:agent).");
  }
  return {
    apiUrl: localApiUrl(env.SOLVEX_API_URL ?? "http://127.0.0.1:3000/api"),
    email: parsed.data.SOLVEX_AGENT_EMAIL,
    password: parsed.data.SOLVEX_AGENT_PASSWORD,
  };
}

export function loadConfig(): Config {
  // Only the server process loads credentials; they never enter tool arguments.
  loadEnv({ path: envPath, quiet: true });
  return readConfig();
}
