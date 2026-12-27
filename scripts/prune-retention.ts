/**
 * Enforce Geary's published `/privacy` retention schedule on the configured database.
 *
 * Usage:
 *   bun run db:prune:retention          # dry-run (counts only, no deletes)
 *   bun run db:prune:retention -- --apply
 */
import { pruneExpiredRetentionData } from '../src/lib/server/retention';

const apply = process.argv.includes('--apply');
const result = await pruneExpiredRetentionData(undefined, { dryRun: !apply });

console.log(`Mode: ${result.dryRun ? 'DRY RUN (no rows deleted)' : 'APPLY (rows deleted)'}`);
console.log(`  resolved contributions (before ${result.cutoffs.resolvedContributions}): ${result.counts.resolvedContributions}`);
console.log(`  expired editor invites (expired before ${result.cutoffs.expiredInvites}): ${result.counts.expiredInvites}`);
console.log(`  admin audit logs (before ${result.cutoffs.auditLogs}): ${result.counts.auditLogs}`);
