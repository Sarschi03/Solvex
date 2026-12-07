import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { loadConfig } from '../dist/config.js';

// This is an SDK smoke test, not a claim that an LLM/Codex selected the tools.
const client = new Client({ name: 'solvex-local-demo', version: '1.0.0' });
const transport = new StdioClientTransport({
  command: process.execPath, args: [fileURLToPath(new URL('../dist/index.js', import.meta.url))], stderr: 'pipe',
});
try {
  await client.connect(transport);
  const tools = await client.listTools();
  assert.equal(tools.tools.length, 5);
  const model = await client.readResource({ uri: 'solvex://model' });
  assert.match(model.contents[0].text, /solar_plants/);
  const call = async (name, args = {}) => {
    const result = await client.callTool({ name, arguments: args });
    assert.ok(!result.isError, `${name}: ${JSON.stringify(result.content)}`);
    return JSON.parse(result.content[0].text);
  };
  await call('list_my_plants');
  await call('list_my_requests');
  console.log('OK: MCP handshake, 5 tools, model resource, 2 authenticated read calls.');
  if (process.argv.includes('--write')) {
    const { plant } = await call('create_plant', {
      name: `MCP demo ${Date.now()}`, installation_address: 'Testna ulica 1', postal_code: '2000', city: 'Maribor',
    });
    await call('get_plant', { plant_id: plant.id });
    const { request } = await call('submit_inspection_request', { plant_id: plant.id, description: 'Izmišljen lokalni MCP demonstracijski pregled.' });
    const saved = await call('list_my_requests');
    assert.ok(saved.requests.some(item => item.id === request.id));
    console.log(`OK: plant ${plant.id}, inspection request ${request.id} persisted and read back (local demo account only).`);
  }
  const rejected = await client.callTool({ name: 'get_plant', arguments: { plant_id: '../admin/accounts' } });
  assert.equal(rejected.isError, true);
  console.log('OK: invalid input rejected.');
} finally {
  await client.close();
}

const config = loadConfig();
const invalidClient = new Client({ name: 'solvex-invalid-auth-demo', version: '1.0.0' });
try {
  await invalidClient.connect(new StdioClientTransport({
    command: process.execPath, args: [fileURLToPath(new URL('../dist/index.js', import.meta.url))], stderr: 'pipe',
    env: { ...process.env, SOLVEX_API_URL: config.apiUrl, SOLVEX_AGENT_EMAIL: config.email, SOLVEX_AGENT_PASSWORD: 'deliberately-invalid-demo-password' },
  }));
  const result = await invalidClient.callTool({ name: 'list_my_plants', arguments: {} });
  assert.equal(result.isError, true);
  assert.match(result.content[0].text, /Prijava agenta ni uspela/);
  console.log('OK: real backend rejected incorrect agent password through MCP.');
} finally {
  await invalidClient.close();
}
