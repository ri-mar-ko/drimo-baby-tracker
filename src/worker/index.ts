// Cloudflare Worker: serves the static app and, every minute, sends the push
// reminders that are due. The phones plan the reminders (src/lib/reminders.ts)
// and keep them in Firestore at push/{wid}; this only reads them and sends.
import { run, type CronEnv } from './cron';

interface Env extends CronEnv {
	ASSETS: { fetch(req: Request): Promise<Response> };
}

interface Ctx {
	waitUntil(p: Promise<unknown>): void;
}

export default {
	fetch(req: Request, env: Env) {
		return env.ASSETS.fetch(req);
	},
	scheduled(_controller: unknown, env: Env, ctx: Ctx) {
		ctx.waitUntil(run(env));
	}
};
