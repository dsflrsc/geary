import { and, eq, lt } from 'drizzle-orm';
import { getDb, type DbEnv } from '#lib/server/db';
import { adminAuditLogs, contributions, editorInvites, notFoundHits } from '#lib/server/db/schema';

export const RETENTION_DAYS = {
  resolvedContributions: 90,
  expiredInvitesAfterExpiry: 30,
  auditLogs: 365,
  notFoundHits: 30,
} as const;

export interface RetentionResult {
  dryRun: boolean;
  cutoffs: {
    resolvedContributions: string;
    expiredInvites: string;
    auditLogs: string;
    notFoundHits: string;
  };
  counts: {
    resolvedContributions: number;
    expiredInvites: number;
    auditLogs: number;
    notFoundHits: number;
  };
}

function isoDaysAgo(now: Date, days: number): string {
  return new Date(now.getTime() - days * 86_400_000).toISOString();
}

/**
 * Prune expired records per Geary's published `/privacy` retention schedule.
 * Defaults to dry-run mode (counts only). Never logs or returns PII.
 */
export async function pruneExpiredRetentionData(
  env?: DbEnv,
  options: { now?: Date; dryRun?: boolean } = {},
): Promise<RetentionResult> {
  const now = options.now ?? new Date();
  const dryRun = options.dryRun ?? true;
  const db = await getDb(env);

  const notFoundCutoffMs = now.getTime() - RETENTION_DAYS.notFoundHits * 86_400_000;
  const cutoffs = {
    resolvedContributions: isoDaysAgo(now, RETENTION_DAYS.resolvedContributions),
    expiredInvites: isoDaysAgo(now, RETENTION_DAYS.expiredInvitesAfterExpiry),
    auditLogs: isoDaysAgo(now, RETENTION_DAYS.auditLogs),
    notFoundHits: new Date(notFoundCutoffMs).toISOString(),
  };

  const contributionWhere = and(
    eq(contributions.status, 'resolved'),
    lt(contributions.updatedAt, cutoffs.resolvedContributions),
  );
  const inviteWhere = lt(editorInvites.expiresAt, cutoffs.expiredInvites);
  const auditWhere = lt(adminAuditLogs.createdAt, cutoffs.auditLogs);
  const notFoundWhere = lt(notFoundHits.lastSeenAt, notFoundCutoffMs);

  if (dryRun) {
    const [contribRows, inviteRows, auditRows, notFoundRows] = await Promise.all([
      db.select({ id: contributions.id }).from(contributions).where(contributionWhere),
      db.select({ id: editorInvites.id }).from(editorInvites).where(inviteWhere),
      db.select({ id: adminAuditLogs.id }).from(adminAuditLogs).where(auditWhere),
      db.select({ path: notFoundHits.path }).from(notFoundHits).where(notFoundWhere),
    ]);
    return {
      dryRun,
      cutoffs,
      counts: {
        resolvedContributions: contribRows.length,
        expiredInvites: inviteRows.length,
        auditLogs: auditRows.length,
        notFoundHits: notFoundRows.length,
      },
    };
  }

  const [deletedContribs, deletedInvites, deletedAudits, deletedNotFound] = await Promise.all([
    db.delete(contributions).where(contributionWhere).returning({ id: contributions.id }),
    db.delete(editorInvites).where(inviteWhere).returning({ id: editorInvites.id }),
    db.delete(adminAuditLogs).where(auditWhere).returning({ id: adminAuditLogs.id }),
    db.delete(notFoundHits).where(notFoundWhere).returning({ path: notFoundHits.path }),
  ]);

  return {
    dryRun,
    cutoffs,
    counts: {
      resolvedContributions: deletedContribs.length,
      expiredInvites: deletedInvites.length,
      auditLogs: deletedAudits.length,
      notFoundHits: deletedNotFound.length,
    },
  };
}
