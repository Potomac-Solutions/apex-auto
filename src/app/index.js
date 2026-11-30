// The application layer: what the store can do, each action checking who is asking and writing
// its audit entry in the same transaction. The web layer calls these and nothing else.
import { createAudit } from './audit.js';
import { createCalls } from './calls.js';
import { createCustomers } from './customers.js';
import { createItems } from './items.js';
import { createNudges } from './nudges.js';
import { createStats } from './stats.js';
import { createVehicles } from './vehicles.js';
import { createParts } from './parts.js';
import { createWatch } from './watch.js';
import { createDetails } from './details.js';
import { createLines } from './lines.js';
import { createFinder } from './finder.js';
import { createPortal } from './portal.js';
import { createHours } from './hours.js';
import { createOrders } from './orders.js';
import { createDelivery } from './delivery.js';
import { createAvatars } from './avatars.js';
import { createMailer } from '../infra/mail.js';
import { createVehicleSources } from '../infra/vehicle-sources.js';
import { createAi, AI_MODELS } from '../infra/ai.js';
import { createTexter } from '../infra/sms.js';

/**
 * `changed(event)` is told after something committed, so the web layer can tell open pages.
 * `now` is a clock a test can set.
 */
export function createApp({ db, now = Date.now, changed = () => {}, fetcher = globalThis.fetch, ai: aiOptions = {}, mail: mailOptions = {}, sms: smsOptions = {}, business, zone, limits, log }) {
  const audit = createAudit(db, now);
  const shared = { db, audit, now, changed };
  const sources = createVehicleSources({ db, fetcher, now });
  // The model an owner picked on the System page (settings 'ai_model'); empty means the host's AI_MODEL or the default.
  const storedModel = () => db.prepare("SELECT value FROM settings WHERE key = 'ai_model'").get()?.value ?? '';
  const ai = aiOptions.suggest ? aiOptions : createAi({ ...aiOptions, getModel: storedModel, fetcher, log });
  const aiModel = {
    choices: AI_MODELS,
    chosen: storedModel,
    /** Owners only. `id` is one of AI_MODELS, or '' to go back to the host's default. */
    choose(who, id) {
      if (!who?.roles?.includes('owner')) return { error: 'forbidden' };
      const pick = String(id ?? '').trim();
      if (pick && !AI_MODELS.some((m) => m.id === pick)) return { error: 'unknown-model' };
      if (pick) db.prepare("INSERT INTO settings (key, value) VALUES ('ai_model', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").run(pick);
      else db.prepare("DELETE FROM settings WHERE key = 'ai_model'").run();
      audit.record(who.email, 'system.ai-model', 'settings', { model: pick || 'default' });
      return { ok: true, model: ai.model };
    },
  };
  const nudges = createNudges(shared);
  const parts = createParts({ ...shared, ai, limits, log });
  const calls = createCalls(shared);
  const vehicles = createVehicles({ ...shared, sources, log });
  // Part lines are asked about in the background, one at a time (app/finder.js).
  const finder = createFinder({ ...shared, parts, log });
  const lines = createLines({ ...shared, vehicles, queue: () => void finder.kick() });
  const details = createDetails({ ...shared, nudges, ai, log });
  const mailer = mailOptions.send ? mailOptions : createMailer({ db, now, fetcher, log, ...mailOptions });
  const texter = smsOptions.send ? smsOptions : createTexter({ db, now, fetcher, log, ...smsOptions });
  const customers = createCustomers(shared);
  const portal = createPortal({ ...shared, details, calls, mailer, texter, business, nudges, customers });
  const hours = createHours({ ...shared, zone });
  const orders = createOrders({ ...shared, ai, customers, log });
  const delivery = createDelivery({ ...shared, portal, calls });
  return { ai, aiModel, avatars: createAvatars({ db, now }), audit, lines, finder, details, portal, mailer, texter, hours, orders, delivery, watch: createWatch({ ...shared, nudges, parts, calls }), vehicles, parts, customers, items: createItems(shared), calls, nudges, stats: createStats(shared) };
}
