import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { SolvexApi } from '../dist/api.js';
import { localApiUrl, readConfig } from '../dist/config.js';

const email = 'fixture-agent@example.test';
const password = 'fixture-only-password';
const cookie = `solvex_session=${'a'.repeat(64)}`;
let server;
let apiUrl;
let calls = [];
let state;
let client;
let transport;
const reset = () => {
  calls = [];
  state = { role: 'customer', email, unauthorized: 0, forbidden: false, failWrite: false, loginCount: 0, plants: [], requests: [] };
};

before(async () => {
  reset();
  server = createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk;
    const input = body ? JSON.parse(body) : undefined;
    calls.push({ path: request.url, method: request.method, input, cookie: request.headers.cookie });
    const send = (status, data) => { response.writeHead(status, { 'Content-Type': 'application/json' }); response.end(JSON.stringify(data)); };
    if (request.url === '/api/auth/login') {
      state.loginCount++;
      if (input.password !== password) return send(401, { message: `do not echo: ${input.password}` });
      response.setHeader('Set-Cookie', `${cookie}; Path=/api; HttpOnly`);
      return send(200, { account: { role: state.role, email: state.email } });
    }
    if (request.url === '/api/auth/logout') return send(200, {});
    if (request.headers.cookie !== cookie) return send(401, {});
    if (state.unauthorized-- > 0) return send(401, {});
    if (state.forbidden) return send(403, { message: `private ${password} ${cookie}` });
    if (request.method === 'POST' && state.failWrite) return request.socket.destroy();
    if (request.url === '/api/plants' && request.method === 'GET') return send(200, { plants: state.plants });
    if (request.url === '/api/plants' && request.method === 'POST') {
      const plant = { id: String(state.plants.length + 1), ...input };
      state.plants.push(plant);
      return send(201, { plant });
    }
    if (request.url.startsWith('/api/plants/')) {
      const plant = state.plants.find(plant => `/api/plants/${plant.id}` === request.url);
      return send(plant ? 200 : 404, plant ? { plant } : {});
    }
    if (request.url === '/api/requests' && request.method === 'POST') {
      const saved = { id: String(state.requests.length + 1), ...input, status: 'submitted' };
      state.requests.push(saved);
      return send(201, { request: saved });
    }
    if (request.url === '/api/requests') return send(200, { requests: state.requests, services: [] });
    return send(404, {});
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  apiUrl = `http://127.0.0.1:${server.address().port}/api`;
  client = new Client({ name: 'solvex-test', version: '1.0.0' });
  transport = new StdioClientTransport({
    command: process.execPath, args: [fileURLToPath(new URL('../dist/index.js', import.meta.url))],
    env: { ...process.env, SOLVEX_API_URL: apiUrl, SOLVEX_AGENT_EMAIL: email, SOLVEX_AGENT_PASSWORD: password }, stderr: 'pipe',
  });
  await client.connect(transport);
});
after(async () => {
  await client?.close();
  server?.closeAllConnections();
  if (server?.listening) await new Promise(resolve => server.close(resolve));
});

const call = (name, args = {}) => client.callTool({ name, arguments: args });
const data = result => JSON.parse(result.content[0].text);
const plantInput = { name: 'Testna elektrarna', installation_address: 'Testna 1', postal_code: '2000', city: 'Maribor' };

test('stdio handshake exposes five described tools with schemas and write annotations', async () => {
  const { tools } = await client.listTools();
  assert.equal(tools.length, 5);
  for (const tool of tools) {
    assert.ok(tool.description.length > 30);
    assert.equal(tool.inputSchema.type, 'object');
    assert.equal(tool.inputSchema.additionalProperties, false);
  }
  assert.equal(tools.find(tool => tool.name === 'create_plant').annotations.readOnlyHint, false);
});

test('resource describes real relationships without backend authentication', async () => {
  const before = calls.length;
  const { resources } = await client.listResources();
  assert.equal(resources[0].uri, 'solvex://model');
  const resource = await client.readResource({ uri: 'solvex://model' });
  assert.match(resource.contents[0].text, /id_customer FK/);
  assert.equal(calls.length, before);
});

test('read/write/read use authenticated API and preserve request fields', async () => {
  assert.deepEqual(data(await call('list_my_plants')), { plants: [] });
  assert.equal(state.loginCount, 1);
  const created = await call('create_plant', plantInput);
  assert.ok(!created.isError);
  assert.deepEqual(data(await call('get_plant', { plant_id: '1' })).plant, { id: '1', ...plantInput });
  const submitted = data(await call('submit_inspection_request', { plant_id: '1', requested_services: ['panel_cleaning'] }));
  assert.equal(submitted.request.id_solar_plant, '1');
  assert.equal(submitted.request.request_type, 'regular_inspection');
  assert.equal(data(await call('list_my_requests')).requests.length, 1);
  assert.equal(state.loginCount, 1);
  assert.ok(calls.filter(call => !call.path.includes('/auth/')).every(call => call.cookie === cookie));
});

test('strict validation rejects unsafe IDs, unknown owner fields and invalid dates before HTTP', async () => {
  const before = calls.length;
  const invalid = [
    ['get_plant', { plant_id: '../admin/accounts' }],
    ['get_plant', { plant_id: '9223372036854775808' }],
    ['get_plant', { plant_id: 1 }],
    ['list_my_plants', { owner_id: '2' }],
    ['create_plant', { ...plantInput, id_customer: '2' }],
    ['create_plant', { ...plantInput, postal_code: 'abc' }],
    ['create_plant', { ...plantInput, battery_capacity_kwh: '10' }],
    ['create_plant', { ...plantInput, installed_capacity_kw: '-1' }],
    ['create_plant', { ...plantInput, installed_on: '2026-02-30' }],
    ['create_plant', { ...plantInput, installed_on: '2026-01-01', installation_year: 2025 }],
    ['submit_inspection_request', { plant_id: '1', preferred_date: '2000-01-01' }],
    ['submit_inspection_request', { plant_id: '1', requested_services: ['panel_cleaning', 'panel_cleaning'] }],
    ['submit_inspection_request', { plant_id: '1', urgency: 'nujno' }],
  ];
  for (const [name, args] of invalid) assert.equal((await call(name, args)).isError, true, `${name}: ${JSON.stringify(args)}`);
  assert.equal(calls.length, before);
});

test('foreign/missing ID returns a safe tool error without inventing data', async () => {
  const result = await call('get_plant', { plant_id: '999' });
  assert.equal(result.isError, true);
  assert.match(result.content[0].text, /ni v lasti/);
});

test('401 refreshes once; failed/uncertain write is never retried', async () => {
  state.unauthorized = 1;
  const before = state.loginCount;
  assert.ok(!(await call('list_my_plants')).isError);
  assert.equal(state.loginCount, before + 1);
  state.failWrite = true;
  const writesBefore = calls.filter(call => call.method === 'POST' && call.path === '/api/plants').length;
  assert.equal((await call('create_plant', { ...plantInput, name: 'No retry' })).isError, true);
  assert.equal(calls.filter(call => call.method === 'POST' && call.path === '/api/plants').length, writesBefore + 1);
  state.failWrite = false;
});

test('403 and backend messages cannot leak credentials through MCP errors', async () => {
  state.forbidden = true;
  const result = await call('list_my_plants');
  state.forbidden = false;
  assert.equal(result.isError, true);
  assert.ok(!JSON.stringify(result).includes(password));
  assert.ok(!JSON.stringify(result).includes(cookie));
});

test('wrong password and privileged or mismatched account are rejected', async () => {
  const bad = new SolvexApi({ apiUrl, email, password: 'wrong-secret-123' });
  await assert.rejects(bad.request('/plants'), /Prijava agenta ni uspela/);
  for (const changes of [{ role: 'manager' }, { role: 'administrator' }, { email: 'other@example.test' }]) {
    Object.assign(state, { role: 'customer', email }, changes);
    const api = new SolvexApi({ apiUrl, email, password });
    const count = calls.length;
    await assert.rejects(api.request('/plants'), /ločen račun/);
    assert.ok(!calls.slice(count).some(call => call.path === '/api/plants'));
  }
  Object.assign(state, { role: 'customer', email });
});

test('only loopback API URLs, no redirect/credential/query/path injection', () => {
  for (const url of ['https://example.com/api', 'http://127.0.0.1.evil.test/api', 'http://u:p@localhost/api', 'http://localhost/api?x=1', 'http://localhost/admin', 'file:///api']) {
    assert.throws(() => localApiUrl(url));
  }
  assert.equal(localApiUrl('http://localhost:3000/api/'), 'http://localhost:3000/api');
  assert.throws(() => readConfig({ SOLVEX_AGENT_EMAIL: email, SOLVEX_AGENT_PASSWORD: 'short' }));
  assert.throws(() => readConfig({}));
});

test('concurrent calls share login and close revokes session', async () => {
  const api = new SolvexApi({ apiUrl, email, password });
  const count = state.loginCount;
  await Promise.all([api.request('/plants'), api.request('/requests')]);
  assert.equal(state.loginCount, count + 1);
  await api.close();
  assert.equal(calls.at(-1).path, '/api/auth/logout');
});

test('HTTP redirects are not followed', async () => {
  let hits = 0;
  const redirect = createServer((_request, response) => { hits++; response.writeHead(302, { Location: `${apiUrl}/auth/login` }); response.end(); });
  redirect.listen(0, '127.0.0.1');
  await once(redirect, 'listening');
  try {
    const api = new SolvexApi({ apiUrl: `http://127.0.0.1:${redirect.address().port}/api`, email, password });
    await assert.rejects(api.request('/plants'), /ni dosegljiv/);
    assert.equal(hits, 1);
  } finally { redirect.closeAllConnections(); await new Promise(resolve => redirect.close(resolve)); }
});

test('unresponsive backend times out without retry or credential leakage', async () => {
  let hits = 0;
  const hanging = createServer(() => { hits++; });
  hanging.listen(0, '127.0.0.1');
  await once(hanging, 'listening');
  try {
    const api = new SolvexApi({ apiUrl: `http://127.0.0.1:${hanging.address().port}/api`, email, password }, 100);
    await assert.rejects(api.request('/plants'), error => /ni dosegljiv/.test(error.message) && !error.message.includes(password));
    assert.equal(hits, 1);
  } finally { hanging.closeAllConnections(); await new Promise(resolve => hanging.close(resolve)); }
});
