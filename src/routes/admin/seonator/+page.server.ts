import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getDb } from '#lib/server/db';
import {
  deleteRedirect,
  dismissNotFoundHit,
  listNotFoundHits,
  listRedirects,
  upsertRedirect,
  type RedirectStatusCode,
} from '#lib/server/repositories/redirects';

export const load: PageServerLoad = async ({ platform }) => {
  const db = await getDb(platform?.env);
  const [redirects, notFoundHits] = await Promise.all([
    listRedirects(db),
    listNotFoundHits(db),
  ]);
  return { redirects, notFoundHits };
};

export const actions: Actions = {
  saveRedirect: async ({ request, platform }) => {
    const form = await request.formData();
    const sourcePath = String(form.get('sourcePath') ?? '').trim();
    const targetPath = String(form.get('targetPath') ?? '').trim();
    const statusRaw = Number(form.get('statusCode') ?? 301);
    const statusCode: RedirectStatusCode = statusRaw === 410 ? 410 : 301;
    const reason = String(form.get('reason') ?? 'manual').trim() || 'manual';

    try {
      const db = await getDb(platform?.env);
      const saved = await upsertRedirect(db, { sourcePath, targetPath, statusCode, reason });
      return { saved: saved.sourcePath };
    } catch (err) {
      return fail(400, {
        error: err instanceof Error ? err.message : 'Failed to save redirect.',
      });
    }
  },

  deleteRedirect: async ({ request, platform }) => {
    const form = await request.formData();
    const sourcePath = String(form.get('sourcePath') ?? '').trim();
    if (!sourcePath) return fail(400, { error: 'Missing source path.' });
    const db = await getDb(platform?.env);
    await deleteRedirect(db, sourcePath);
    return { deleted: sourcePath };
  },

  dismissHit: async ({ request, platform }) => {
    const form = await request.formData();
    const path = String(form.get('path') ?? '').trim();
    if (!path) return fail(400, { error: 'Missing path.' });
    const db = await getDb(platform?.env);
    await dismissNotFoundHit(db, path);
    return { dismissed: path };
  },
};
