/** Local, reversible demo cleanup; never deletes plants, services or stock history.
 * From backend/: node scripts/archive-owner-qa.mjs [--apply | --undo <backup.json>]
 * Without arguments this only prints the plan. Credentials are loaded by dotenv.
 */
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { open, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import argon2 from 'argon2';
import { Pool } from 'pg';

if (process.env.NODE_ENV === 'production' || !['localhost', '127.0.0.1', '::1'].includes(process.env.DB_HOST)
  || Number(process.env.DB_PORT) !== 55432) throw new Error('Dovoljeno samo na lokalni Solvex bazi na vratih 55432.');

const pool = new Pool({ host: process.env.DB_HOST, port: Number(process.env.DB_PORT), database: process.env.DB_NAME, user: process.env.DB_USER, password: process.env.DB_PASSWORD });
const client = await pool.connect();
let backupPath;
try {
  await client.query('BEGIN');
  const owner = (await client.query(`SELECT c.id FROM customers c JOIN account_usernames u ON u.customer_id=c.id
    WHERE u.username='lastnik' AND c.first_name='lastnik' AND c.last_name='Test' AND c.email='lastnik@solvex.local' FOR UPDATE OF c`)).rows[0];
  if (!owner) throw new Error('Pričakovanega lokalnega testnega računa ni; brez sprememb.');
  if (process.argv[2] === '--undo') {
    const backup = JSON.parse(await readFile(process.argv[3], 'utf8'));
    const validId = value => typeof value === 'string' && /^[1-9]\d{0,18}$/.test(value);
    if (backup.version !== 1 || backup.ownerId !== owner.id || !validId(backup.archiveId)
      || !Array.isArray(backup.plantIds) || !backup.plantIds.every(validId)
      || !Array.isArray(backup.notificationIds) || !backup.notificationIds.every(validId)) throw new Error('Neveljaven zapis za obnovitev.');
    const archive = (await client.query(`SELECT c.id FROM customers c JOIN account_registry a ON a.customer_id=c.id
      WHERE c.id=$1 AND c.first_name='QA' AND c.last_name='Arhiv' AND NOT a.enabled FOR UPDATE OF c`, [backup.archiveId])).rows[0];
    if (!archive) throw new Error('Arhivski račun ni prepoznan.');
    const restored = await client.query('UPDATE solar_plants SET id_customer=$1 WHERE id_solar_plants=ANY($2::bigint[]) AND id_customer=$3 RETURNING id_solar_plants', [owner.id, backup.plantIds, archive.id]);
    if (restored.rowCount !== backup.plantIds.length) throw new Error('Lastništvo arhiva se je spremenilo; obnova preklicana.');
    await client.query('UPDATE notifications SET customer_id=$1 WHERE id=ANY($2::bigint[]) AND customer_id=$3', [owner.id, backup.notificationIds, archive.id]);
    await client.query('COMMIT');
    console.log(JSON.stringify({ restoredPlants: restored.rowCount, homePlantKept: true, deletedRecords: 0 }));
  } else {
    if (process.argv.length > 2 && process.argv[2] !== '--apply') throw new Error('Uporabi --apply, --undo <datoteka> ali brez argumentov za pregled.');
    const plants = (await client.query('SELECT id_solar_plants AS id,name FROM solar_plants WHERE id_customer=$1 ORDER BY id_solar_plants FOR UPDATE', [owner.id])).rows;
    const qa = plants.filter(plant => /^(?:QA .+|Preizkus zahtevkov) \d{13}$/.test(plant.name));
    const plantIds = qa.map(plant => plant.id);
    const counts = (await client.query(`SELECT
      (SELECT COUNT(*) FROM service_requests WHERE id_solar_plant=ANY($1::bigint[])) AS requests,
      (SELECT COUNT(*) FROM services WHERE id_solar_plant=ANY($1::bigint[])) AS services`, [plantIds])).rows[0];
    const plan = { ownerId: owner.id, qaPlantIds: plantIds, preservedNonQaPlants: plants.length - qa.length, ...counts };
    if (process.argv[2] !== '--apply' || qa.length === 0) {
      await client.query('ROLLBACK');
      console.log(JSON.stringify({ dryRun: true, ...plan }));
    } else {
      const archive = (await client.query(`INSERT INTO customers(first_name,last_name,email,password_hash,address,postal_code,city,recommendations_enabled)
        VALUES('QA','Arhiv',$1,$2,'Lokalni QA arhiv','0000','Testno okolje',false) RETURNING id`,
      [`qa-archive-lastnik-${randomBytes(8).toString('hex')}@solvex.local`, await argon2.hash(randomBytes(32).toString('base64url'))])).rows[0];
      const disabled = await client.query('UPDATE account_registry SET enabled=false WHERE customer_id=$1', [archive.id]);
      if (disabled.rowCount !== 1) throw new Error('Arhivskega računa ni bilo mogoče onemogočiti.');
      const notificationIds = (await client.query(`SELECT n.id FROM notifications n JOIN services s ON s.id=n.service_id
        WHERE n.customer_id=$1 AND s.id_solar_plant=ANY($2::bigint[]) FOR UPDATE OF n`, [owner.id, plantIds])).rows.map(row => row.id);
      let createdPlantId = null;
      if (plants.length === qa.length) {
        createdPlantId = (await client.query(`INSERT INTO solar_plants(id_customer,name,installation_address,postal_code,city)
          SELECT id,'Moja sončna elektrarna',address,postal_code,city FROM customers WHERE id=$1 RETURNING id_solar_plants`, [owner.id])).rows[0].id_solar_plants;
      }
      const backup = { version: 1, ownerId: owner.id, archiveId: archive.id, plantIds, notificationIds, createdPlantId, counts, createdAt: new Date().toISOString() };
      backupPath = join(tmpdir(), `solvex-owner-qa-${Date.now()}-${randomBytes(4).toString('hex')}.json`);
      const file = await open(backupPath, 'wx', 0o600);
      try { await file.writeFile(JSON.stringify(backup, null, 2)); await file.sync(); } finally { await file.close(); }
      const moved = await client.query('UPDATE solar_plants SET id_customer=$1 WHERE id_solar_plants=ANY($2::bigint[]) AND id_customer=$3 RETURNING id_solar_plants', [archive.id, plantIds, owner.id]);
      if (moved.rowCount !== qa.length) throw new Error('Število QA elektrarn se ne ujema; brez sprememb.');
      await client.query('UPDATE notifications SET customer_id=$1 WHERE id=ANY($2::bigint[]) AND customer_id=$3', [archive.id, notificationIds, owner.id]);
      await client.query('COMMIT');
      console.log(JSON.stringify({ archived: plan, archiveAccountDisabled: true, createdPlantId, deletedRecords: 0, backupPath }));
    }
  }
} catch (error) {
  await client.query('ROLLBACK');
  console.error(error instanceof Error ? error.message : 'Arhiviranje ni uspelo.');
  if (backupPath) console.error(`Zapis za preverjanje/obnovo: ${backupPath}`);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
