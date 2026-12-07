import { requireSession, sessionAccount } from "./profiles.js";
import { positiveId } from "./assignmentAccess.js";
export const featureRegistry = Object.freeze([
    Object.freeze({ key: "plants", label: "Elektrarne", optional: false }),
    Object.freeze({ key: "requests", label: "Zahtevki", optional: false }),
    Object.freeze({ key: "reports", label: "Poročila", optional: false }),
    Object.freeze({ key: "authentication", label: "Prijava in računi", optional: false }),
    Object.freeze({ key: "inventory", label: "Zaloga", optional: false }),
    Object.freeze({ key: "recommendations", label: "Priporočila", optional: true }),
    Object.freeze({ key: "useful_information", label: "Koristne informacije", optional: true }),
]);
const transitions = {
    prepare: { from: "requested", to: "prepared", role: "administrator" },
    approve: { from: "prepared", to: "approved", role: "manager" },
    publish: { from: "approved", to: "published", role: "administrator" },
};
export const recommendationsEnabledSql = "(SELECT recommendations FROM feature_settings WHERE singleton=TRUE)";
export function installFeatureRoutes(router, pool) {
    router.get('/features', requireSession(pool, ['customer', 'employee', 'manager', 'administrator']), async (_request, response) => {
        try {
            return response.json({ registry: featureRegistry, settings: (await pool.query('SELECT revision,recommendations,useful_information FROM feature_settings WHERE singleton=TRUE')).rows[0] });
        }
        catch {
            return response.status(500).json({ message: 'Nastavitev funkcij ni bilo mogoče naložiti.' });
        }
    });
    router.get('/feature-changes', requireSession(pool, ['manager', 'administrator']), async (_request, response) => {
        const account = sessionAccount(response);
        try {
            const changes = (await pool.query(`SELECT * FROM feature_changes WHERE ($1='administrator' OR requested_by=$2) ORDER BY id DESC`, [account.role, account.id])).rows;
            const events = (await pool.query(`SELECT e.* FROM feature_change_events e JOIN feature_changes c ON c.id=e.change_id WHERE ($1='administrator' OR c.requested_by=$2) ORDER BY e.id`, [account.role, account.id])).rows;
            return response.json({ changes, events });
        }
        catch {
            return response.status(500).json({ message: 'Zahtev ni bilo mogoče naložiti.' });
        }
    });
    router.post('/feature-changes', requireSession(pool, ['manager']), async (request, response) => {
        const body = request.body;
        if (!body || Object.keys(body).some(key => !['feature_key', 'proposed_enabled', 'reason'].includes(key)) || !featureRegistry.some(item => item.optional && item.key === body.feature_key) || typeof body.proposed_enabled !== 'boolean' || typeof body.reason !== 'string' || !body.reason.trim() || body.reason.length > 2000)
            return response.status(400).json({ message: 'Izberite dovoljeno neobvezno funkcijo in opišite razlog.' });
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            const settings = (await client.query('SELECT revision FROM feature_settings WHERE singleton=TRUE FOR UPDATE')).rows[0];
            const change = (await client.query('INSERT INTO feature_changes(feature_key,proposed_enabled,reason,requested_by,base_revision) VALUES($1,$2,$3,$4,$5) RETURNING *', [body.feature_key, body.proposed_enabled, body.reason.trim(), sessionAccount(response).id, settings.revision])).rows[0];
            await client.query("INSERT INTO feature_change_events(change_id,state,actor_role,actor_id) VALUES($1,'requested','manager',$2)", [change.id, sessionAccount(response).id]);
            await client.query('COMMIT');
            return response.status(201).json({ change });
        }
        catch {
            await client.query('ROLLBACK');
            return response.status(500).json({ message: 'Zahteve ni bilo mogoče shraniti.' });
        }
        finally {
            client.release();
        }
    });
    for (const [action, transition] of Object.entries(transitions)) {
        router.post(`/feature-changes/:changeId/${action}`, requireSession(pool, [transition.role]), async (request, response) => {
            if (!positiveId(request.params.changeId))
                return response.status(400).json({ message: 'ID zahteve ni veljaven.' });
            const body = request.body ?? {};
            if (Object.keys(body).some(key => action !== 'prepare' || key !== 'test_notes') || (action === 'prepare' && (typeof body.test_notes !== 'string' || !body.test_notes.trim() || body.test_notes.length > 4000)))
                return response.status(400).json({ message: 'Priprava zahteva opis preverjanja, največ 4000 znakov.' });
            const client = await pool.connect();
            try {
                await client.query('BEGIN');
                const settings = (await client.query('SELECT * FROM feature_settings WHERE singleton=TRUE FOR UPDATE')).rows[0];
                const change = (await client.query('SELECT * FROM feature_changes WHERE id=$1 FOR UPDATE', [request.params.changeId])).rows[0];
                const fail = async (status, message) => { await client.query('ROLLBACK'); return response.status(status).json({ message }); };
                if (!change)
                    return await fail(404, 'Zahteva ni bila najdena.');
                const actor = sessionAccount(response);
                if (action === 'approve' && change.requested_by !== actor.id)
                    return await fail(403, 'Odobri lahko samo vlagatelj zahteve.');
                if (change.state !== transition.from || change.base_revision !== settings.revision)
                    return await fail(409, 'Stanje ali revizija se je spremenila. Vložite novo zahtevo na aktualnih nastavitvah.');
                if (action === 'publish') {
                    await client.query(`UPDATE feature_settings SET recommendations=CASE WHEN $1='recommendations' THEN $2 ELSE recommendations END,useful_information=CASE WHEN $1='useful_information' THEN $2 ELSE useful_information END,revision=revision+1 WHERE singleton=TRUE`, [change.feature_key, change.proposed_enabled]);
                }
                const updated = (await client.query(`UPDATE feature_changes SET state=$2,test_notes=CASE WHEN $3='prepare' THEN $4 ELSE test_notes END,prepared_by=CASE WHEN $3='prepare' THEN $5 ELSE prepared_by END,approved_at=CASE WHEN $3='approve' THEN NOW() ELSE approved_at END,published_by=CASE WHEN $3='publish' THEN $5 ELSE published_by END,published_at=CASE WHEN $3='publish' THEN NOW() ELSE published_at END WHERE id=$1 RETURNING *`, [change.id, transition.to, action, body.test_notes ?? null, actor.id])).rows[0];
                await client.query('INSERT INTO feature_change_events(change_id,state,actor_role,actor_id) VALUES($1,$2,$3,$4)', [change.id, transition.to, actor.role, actor.id]);
                await client.query('COMMIT');
                return response.json({ change: updated });
            }
            catch {
                await client.query('ROLLBACK');
                return response.status(500).json({ message: 'Prehoda ni bilo mogoče shraniti.' });
            }
            finally {
                client.release();
            }
        });
    }
}
