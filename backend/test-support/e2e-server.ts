import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { Pool } from 'pg';
import argon2 from 'argon2';
import { app, pool } from '../src/app.js';

// dotenv is loaded by the application, never printed. Refuse remote/production DBs.
if (process.env.E2E_LOCAL_DATABASE !== '1' || process.env.NODE_ENV === 'production' ||
    !['localhost', '127.0.0.1', '::1'].includes(process.env.DB_HOST ?? 'localhost')) {
  throw new Error('E2E requires an explicitly enabled local PostgreSQL database.');
}
const schema = `solvex_e2e_${randomUUID().replaceAll('-', '')}`;
const admin = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 5432),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});
pool.options.options = `-c search_path=${schema}`;
let created = false;
let stopping = false;
let server: ReturnType<typeof app.listen> | undefined;

async function cleanup() {
  if (stopping) return;
  stopping = true;
  if (server?.listening) await new Promise<void>((resolve, reject) => server!.close(error => error ? reject(error) : resolve()));
  await pool.end();
  if (created) await admin.query(`DROP SCHEMA "${schema}" CASCADE`);
  await admin.end();
}
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => { void cleanup().then(() => process.exit(0), () => process.exit(1)); });
}

try {
  await admin.query(`CREATE SCHEMA "${schema}"`);
  created = true;
  await pool.query(await readFile(new URL('../../database/schema.sql', import.meta.url), 'utf8'));
  // Public fixture password, exclusively in this disposable schema, not a real account.
  const hash = await argon2.hash('E2E-fixture-only-123!');
  for (let i = 1; i <= 5; i++) {
    const owner = (await pool.query(
      'INSERT INTO customers(first_name,last_name,email,password_hash,address,postal_code,city) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id',
      [`Lastnik${i}`, 'E2E', `owner${i}@e2e.invalid`, hash, 'Testna 1', '2000', 'Maribor'],
    )).rows[0];
    if (i === 1) continue;
    const plant = (await pool.query(
      'INSERT INTO solar_plants(id_customer,name,installation_address,postal_code,city,has_battery) VALUES($1,$2,$3,$4,$5,true) RETURNING id_solar_plants',
      [owner.id, `Elektrarna E2E ${i}`, 'Testna 1', '2000', 'Maribor'],
    )).rows[0];
    if (i < 4) continue;
    const worker = (await pool.query(
      "INSERT INTO employees(first_name,last_name,email,password_hash,phone,service_type) VALUES($1,'E2E',$2,$3,'000','electrical') RETURNING id",
      [`Serviser${i}`, `worker${i}@e2e.invalid`, hash],
    )).rows[0];
    const manager = (await pool.query(
      "INSERT INTO managers(first_name,last_name,email,password_hash,phone) VALUES($1,'E2E',$2,$3,'000') RETURNING id",
      [`Vodja${i}`, `manager${i}@e2e.invalid`, hash],
    )).rows[0];
    const request = (await pool.query(
      "INSERT INTO service_requests(id_solar_plant,request_type,description,fault_type) VALUES($1,'fault_report','Preizkusni zahtevek','Razsmernik') RETURNING id",
      [plant.id_solar_plants],
    )).rows[0];
    if (i === 5) {
      const service = (await pool.query(
        "INSERT INTO services(id_solar_plant,id_service_request,service_type,id_employee,id_manager,status,urgency) VALUES($1,$2,'electrical',$3,$4,'scheduled','nujno') RETURNING id",
        [plant.id_solar_plants, request.id, worker.id, manager.id],
      )).rows[0];
      await pool.query("INSERT INTO service_assignments(service_id,employee_id,responsibility,is_leader) VALUES($1,$2,'electrical',true)", [service.id, worker.id]);
    }
  }
  await pool.query("INSERT INTO inventory_parts(sku,name,manufacturer,quantity_on_hand,low_stock_threshold) VALUES('E2E-PART','Varovalka E2E','Test',10,2)");
  server = app.listen(3180, '127.0.0.1', () => console.log('Isolated E2E API ready on 3180.'));
  server.on('error', () => { console.error('E2E API could not bind port 3180.'); void cleanup().then(() => process.exit(1)); });
} catch (error) {
  await cleanup();
  throw error;
}
