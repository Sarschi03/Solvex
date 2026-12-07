import { McpServer } from "@modelcontextprotocol/server";
import { ApiError, SolvexApi } from "./api.js";
import { dataModel } from "./model.js";
import { createPlant, getPlant, inspection, noArguments } from "./schemas.js";

async function result(action: () => Promise<unknown>) {
  try {
    return { content: [{ type: "text" as const, text: JSON.stringify(await action()) }] };
  } catch (error) {
    return { isError: true, content: [{ type: "text" as const, text: error instanceof ApiError ? error.message : "Nepričakovana napaka MCP. Poverilnice niso vključene v odgovor." }] };
  }
}

export function createServer(api: SolvexApi) {
  const server = new McpServer({ name: "solvex", version: "1.0.0" });
  const read = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
  const write = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false };
  server.registerTool("list_my_plants", {
    description: "Preberi elektrarne ločenega agentovega računa. Vrne ID-je za nadaljnje klice; ne vidi drugih lastnikov.",
    inputSchema: noArguments, annotations: read,
  }, () => result(() => api.request("/plants")));
  server.registerTool("get_plant", {
    description: "Preberi podrobnosti ene agentove elektrarne. Tuj ali neobstoječ ID backend zavrne.",
    inputSchema: getPlant, annotations: read,
  }, ({ plant_id }) => result(() => api.request(`/plants/${plant_id}`)));
  server.registerTool("create_plant", {
    description: "Trajno dodaj elektrarno ločenemu agentovemu računu. Uporabi le po naročilu uporabnika. Ne ponavljaj samodejno; ime mora biti enolično pri lastniku.",
    inputSchema: createPlant, annotations: write,
  }, input => result(() => api.request("/plants", "POST", input)));
  server.registerTool("list_my_requests", {
    description: "Preberi agentove oddane zahtevke in javni pregled pripadajočih servisov, vključno s statusi.",
    inputSchema: noArguments, annotations: read,
  }, () => result(() => api.request("/requests")));
  server.registerTool("submit_inspection_request", {
    description: "Trajno oddaj zahtevek za redni pregled agentove elektrarne. Uporabi po naročilu uporabnika; ponoven klic ustvari nov zahtevek. Termin še ni potrjen.",
    inputSchema: inspection, annotations: write,
  }, ({ plant_id, ...input }) => result(() => api.request("/requests", "POST", { ...input, id_solar_plant: plant_id, request_type: "regular_inspection" })));
  server.registerResource("data-model", "solvex://model", {
    description: "Opis dejanskega podatkovnega modela Solvex, povezav, validacij in meja agentovega dostopa; brez osebnih podatkov.",
    mimeType: "text/markdown",
  }, uri => ({ contents: [{ uri: uri.href, mimeType: "text/markdown", text: dataModel }] }));
  return server;
}
