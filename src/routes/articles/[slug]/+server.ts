import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { LEGACY_GUIDE_REDIRECTS } from '#lib/guide-redirects';
import { loadLegacyArticleToDocumentSlug } from '#lib/server/repositories/documents';
import { loadLegacyArticleToDirectorySlug } from '#lib/server/repositories/directories';

export const GET: RequestHandler = async ({ params, url, platform }) => {
  const redirectedTarget = LEGACY_GUIDE_REDIRECTS[params.slug];
  if (redirectedTarget) {
    redirect(301, `${redirectedTarget}${url.search}`);
  }
  const [migratedDocumentSlug, migratedDirectorySlug] = await Promise.all([
    loadLegacyArticleToDocumentSlug(params.slug, platform?.env),
    loadLegacyArticleToDirectorySlug(params.slug, platform?.env),
  ]);
  if (migratedDocumentSlug) {
    redirect(301, `/documents/${migratedDocumentSlug}${url.search}`);
  }
  if (migratedDirectorySlug) {
    redirect(301, `/directories/${migratedDirectorySlug}${url.search}`);
  }
  redirect(301, `/guides/${params.slug}${url.search}`);
};
