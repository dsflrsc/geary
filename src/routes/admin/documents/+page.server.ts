import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getDocumentCategoryMeta } from '#lib/documents';
import {
  addDocumentCategory,
  deleteDocument,
  updateDocumentCategory,
} from '#lib/server/repositories/admin';
import { getDb } from '#lib/server/db';
import { upsertRedirect } from '#lib/server/repositories/redirects';
import { loadAllDocumentsFromDb, loadDocumentCategories } from '#lib/server/repositories/documents';

export const load: PageServerLoad = async ({ platform }) => {
  const [all, categories] = await Promise.all([
    loadAllDocumentsFromDb(platform?.env),
    loadDocumentCategories(platform?.env),
  ]);
  return {
    categories,
    documents: all.map((doc) => ({
      slug: doc.slug,
      name: doc.name,
      category: doc.category,
      categoryTitle: getDocumentCategoryMeta(doc.category, categories).title,
      fee: doc.summary?.fee ?? '',
      processingTime: doc.summary?.processingTime ?? '',
      updatedDate: doc.updatedDate,
    })),
  };
};

export const actions: Actions = {
  delete: async ({ request, locals, platform }) => {
    const form = await request.formData();
    const slug = String(form.get('slug') ?? '').trim();
    const redirectTarget = String(form.get('redirectTarget') ?? '').trim();
    const markGone = form.get('markGone') === '1';
    if (!slug) return fail(400, { error: 'Missing document slug.' });

    try {
      await deleteDocument(slug, locals.adminUser!.githubLogin, platform?.env);
      if (redirectTarget || markGone) {
        const db = await getDb(platform?.env);
        await upsertRedirect(db, {
          sourcePath: `/documents/${slug}`,
          targetPath: markGone ? null : redirectTarget,
          statusCode: markGone ? 410 : 301,
          reason: 'document-delete',
        });
      }
    } catch (err) {
      return fail(400, { error: err instanceof Error ? err.message : 'Failed to delete document.' });
    }
    return { deleted: slug };
  },
  addCategory: async ({ request, locals, platform }) => {
    const form = await request.formData();
    const title = String(form.get('title') ?? '').trim();
    const icon = String(form.get('icon') ?? '').trim();

    try {
      const created = await addDocumentCategory(
        { title, ...(icon ? { icon } : {}) },
        locals.adminUser!.githubLogin,
        platform?.env,
      );
      return { addedCategory: created.title };
    } catch (err) {
      return fail(400, { error: err instanceof Error ? err.message : 'Failed to add category.' });
    }
  },
  saveCategory: async ({ request, locals, platform }) => {
    const form = await request.formData();
    const currentSlug = String(form.get('currentSlug') ?? '').trim();
    const nextTitle = String(form.get('nextTitle') ?? '').trim();
    const icon = String(form.get('icon') ?? '').trim();

    try {
      await updateDocumentCategory(
        { currentSlug, nextSlug: nextTitle, title: nextTitle, ...(icon ? { icon } : {}) },
        locals.adminUser!.githubLogin,
        platform?.env,
      );
      return { savedCategory: nextTitle };
    } catch (err) {
      return fail(400, { error: err instanceof Error ? err.message : 'Failed to update category.' });
    }
  },
};
