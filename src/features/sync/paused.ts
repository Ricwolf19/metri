/**
 * The ONE kill switch for cloud sync. Owner's call, 2026-12-01: the server mirror keeps
 * every user's rows in a single table, and metri's SQLite gets reshaped before sync is
 * rebuilt properly for the store launch.
 *
 * While it is true no push or pull ever runs: `useAutoSync` starts no cycle (the state
 * reads `paused`: no line over the tabs, the menu's Account & sync entry says so)
 * and `syncNow` refuses before it reads the session, so nothing leaves the phone. Every surface that offers sync says it is paused for
 * maintenance — never an error. Premium stays a plan (`can(plan, 'sync')` is unchanged),
 * accounts, profile revalidation and the release check keep working, and local users
 * never synced anyway. The engine stays compiled and tested (`engine.test.ts` runs it
 * with the switch off); flipping this back to `false` resumes sync, nothing else.
 *
 * metrifitness.com pauses its side behind its own switch: the sync endpoints answer
 * `503 { error: 'sync_paused' }`, which `syncFailure` reads as `SyncPausedError` — an
 * answer, neither a refused session nor a failure worth reporting.
 */
export const SYNC_PAUSED: boolean = true;
