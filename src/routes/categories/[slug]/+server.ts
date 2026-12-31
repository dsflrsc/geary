import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ params, url }) => {
  const search = new URLSearchParams(url.search);
  search.set('category', params.slug);
  redirect(301, `/guides?${search.toString()}`);
};
