import { randomBytes } from "node:crypto";
import { open, unlink } from "node:fs/promises";
import { z } from "zod";
import { SolvexApi } from "./api.js";
import { envPath, localApiUrl } from "./config.js";

async function setup() {
  const apiUrl = localApiUrl(process.env.SOLVEX_API_URL ?? "http://127.0.0.1:3000/api");
  const email = z.email().max(254).parse(process.env.SOLVEX_AGENT_EMAIL ?? "solvex-agent@solvex.local").toLowerCase();
  const password = randomBytes(32).toString("base64url");
  // Reserve exclusively BEFORE registration; never overwrite an existing secret.
  const file = await open(envPath, "wx", 0o600).catch(() => {
    throw new Error("mcp-server/.env že obstaja ali ni zapisljiv. Obstoječih poverilnic ne prepisujem.");
  });
  let registered = false;
  try {
    const response = await fetch(`${apiUrl}/customers/register`, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(10_000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ firstName: "MCP", lastName: "Agent", email, password,
        address: "Testna ulica 1", postalCode: "2000", city: "Maribor" }),
    });
    if (response.status !== 201) throw new Error(`Registracija ni uspela (HTTP ${response.status}). Računov ne ponastavljam; preveri lokalni backend ali izberi drugo SOLVEX_AGENT_EMAIL.`);
    registered = true;
    await file.writeFile(`SOLVEX_API_URL=${apiUrl}\nSOLVEX_AGENT_EMAIL=${email}\nSOLVEX_AGENT_PASSWORD=${password}\n`);
    await file.sync();
  } finally {
    await file.close();
    if (!registered) await unlink(envPath);
  }
  const api = new SolvexApi({ apiUrl, email, password });
  try { await api.request("/plants"); } finally { await api.close(); }
  console.log("Ločen račun lastnika je ustvarjen in prijava preverjena. Poverilnice so samo v ignorirani mcp-server/.env; geslo ni izpisano.");
}

setup().catch(error => {
  console.error(error instanceof Error && (error.message.startsWith("mcp-server/") || error.message.startsWith("Registracija"))
    ? error.message : "Priprava ni uspela. Preveri lokalni API in okoljske spremenljivke. Že ustvarjene .env ne prepisuj.");
  process.exitCode = 1;
});
