import { z } from "zod";
import { localApiUrl, type Config } from "./config.js";

export class ApiError extends Error {}

// Explicit allowlist also prevents accidentally adding a generic HTTP/SQL tool.
type ApiPath = "/plants" | `/plants/${string}` | "/requests";
const accountSchema = z.object({ account: z.object({ role: z.literal("customer"), email: z.email() }) });

export class SolvexApi {
  private cookie = "";
  private loginPending: Promise<void> | undefined;
  private readonly config: Config;

  constructor(config: Config, private readonly timeoutMs = 10_000) {
    this.config = { ...config, apiUrl: localApiUrl(config.apiUrl) };
  }

  private async fetch(path: string, method: string, body?: unknown, cookie = ""): Promise<Response> {
    try {
      return await fetch(`${this.config.apiUrl}${path}`, {
        method, redirect: "error", signal: AbortSignal.timeout(this.timeoutMs),
        headers: { Accept: "application/json", ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...(cookie ? { Cookie: cookie } : {}) },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    } catch {
      throw new ApiError("Lokalni API ni dosegljiv ali je zahteva potekla. Zapisovalnega klica ne ponavljaj, dokler ne preveriš stanja.");
    }
  }

  private async login(): Promise<void> {
    const response = await this.fetch("/auth/login", "POST", { identifier: this.config.email, password: this.config.password });
    if (!response.ok) throw new ApiError("Prijava agenta ni uspela. Preveri poverilnice in aktivnost ločenega računa.");
    let value: unknown;
    try { value = await response.json(); } catch { throw new ApiError("API je vrnil neveljavno prijavo."); }
    const parsed = accountSchema.safeParse(value);
    const cookie = response.headers.getSetCookie().map(value => value.split(";")[0]).find(value => /^solvex_session=[a-f0-9]{64}$/.test(value));
    if (!parsed.success || parsed.data.account.email.toLowerCase() !== this.config.email || !cookie) {
      // Discard an unexpected/privileged session, and revoke it if possible.
      if (cookie) await this.fetch("/auth/logout", "POST", undefined, cookie).catch(() => undefined);
      throw new ApiError("MCP zahteva ločen račun z vlogo customer in ujemajočo e-pošto.");
    }
    this.cookie = cookie;
  }

  private async authenticate() {
    if (!this.cookie) {
      this.loginPending ??= this.login().finally(() => { this.loginPending = undefined; });
      await this.loginPending;
    }
  }

  async request(path: ApiPath, method: "GET" | "POST" = "GET", body?: unknown): Promise<unknown> {
    if (!(path === "/plants" || path === "/requests" || /^\/plants\/[1-9]\d{0,18}$/.test(path))) {
      throw new ApiError("Pot API ni dovoljena.");
    }
    await this.authenticate();
    let response = await this.fetch(path, method, body, this.cookie);
    // requireSession rejects before a write. Only an explicit 401 is safe to retry.
    if (response.status === 401) {
      this.cookie = "";
      await this.authenticate();
      response = await this.fetch(path, method, body, this.cookie);
    }
    if (!response.ok) {
      const messages: Record<number, string> = {
        400: "API je zavrnil podatke. Preveri polja in datum.",
        401: "Seja agenta ni veljavna.", 403: "Račun nima dovoljenja.",
        404: "Zapis ne obstaja ali ni v lasti agenta.", 409: "Zapis je v konfliktu z obstoječimi podatki.",
      };
      throw new ApiError(messages[response.status] ?? `API napaka HTTP ${response.status}. Pred ponovitvijo zapisa preveri stanje.`);
    }
    try { return await response.json(); } catch { throw new ApiError("API je vrnil neveljaven JSON. Pred ponovitvijo zapisa preveri stanje."); }
  }

  async close(): Promise<void> {
    const cookie = this.cookie;
    this.cookie = "";
    if (cookie) await this.fetch("/auth/logout", "POST", undefined, cookie).catch(() => undefined);
  }
}
