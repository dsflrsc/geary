<script lang="ts">
  import type { PageProps } from './$types';
  import { enhance } from '$app/forms';
  import { Button } from 'bits-ui';

  const { data, form }: PageProps = $props();

  let activeTab = $state<'redirects' | 'hits'>('redirects');
  let sourcePath = $state('');
  let targetPath = $state('');
  let statusCode = $state<'301' | '410'>('301');
  let reason = $state('manual');

  function prefillFromHit(path: string) {
    sourcePath = path;
    targetPath = '';
    statusCode = '301';
    reason = 'from-404-hit';
    activeTab = 'redirects';
  }

  function editRedirect(row: (typeof data.redirects)[number]) {
    sourcePath = row.sourcePath;
    targetPath = row.targetPath ?? '';
    statusCode = row.statusCode === 410 ? '410' : '301';
    reason = row.reason ?? 'manual';
    activeTab = 'redirects';
  }

  function formatTimestamp(ms: number): string {
    return new Date(ms).toLocaleDateString('en-PH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }
</script>

<div class="mx-auto flex w-full max-w-5xl flex-col gap-6">
  <header class="flex flex-col gap-1">
    <h1 class="font-heading text-2xl font-bold tracking-tight text-ink-primary">SEOnator</h1>
    <p class="text-sm text-ink-secondary">
      Manage 1-hop legacy redirects (`301` / `410`) and convert recurring `404` hits into permanent rules.
    </p>
  </header>

  {#if form?.error}
    <p class="rounded-xl border border-brand-crimson bg-brand-crimson-wash px-4 py-3 text-sm font-medium text-brand-crimson" role="alert">
      {form.error}
    </p>
  {/if}
  {#if form?.saved}
    <p class="rounded-xl border border-border-subtle bg-surface-card px-4 py-3 text-sm text-ink-primary">
      Saved rule for <code class="font-mono text-xs">{form.saved}</code>.
    </p>
  {/if}

  <div class="flex flex-wrap gap-2" role="tablist" aria-label="SEOnator sections">
    <Button.Root
      type="button"
      role="tab"
      aria-selected={activeTab === 'redirects'}
      onclick={() => (activeTab = 'redirects')}
      class={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
        activeTab === 'redirects'
          ? 'bg-brand-crimson-solid text-white'
          : 'border border-border-subtle bg-surface-card text-ink-secondary hover:text-ink-primary'
      }`}
    >
      Redirects ({data.redirects.length})
    </Button.Root>
    <Button.Root
      type="button"
      role="tab"
      aria-selected={activeTab === 'hits'}
      onclick={() => (activeTab = 'hits')}
      class={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
        activeTab === 'hits'
          ? 'bg-brand-crimson-solid text-white'
          : 'border border-border-subtle bg-surface-card text-ink-secondary hover:text-ink-primary'
      }`}
    >
      404 Hits ({data.notFoundHits.length})
    </Button.Root>
  </div>

  {#if activeTab === 'redirects'}
    <form
      method="POST"
      action="?/saveRedirect"
      use:enhance={() => {
        return async ({ result, update }) => {
          await update();
          if (result.type === 'success') {
            sourcePath = '';
            targetPath = '';
            statusCode = '301';
            reason = 'manual';
          }
        };
      }}
      class="grid gap-3 rounded-2xl border border-border-subtle bg-surface-card p-4 sm:grid-cols-12"
    >
      <label class="flex flex-col gap-1 sm:col-span-4">
        <span class="text-xs font-medium text-ink-secondary">Source path</span>
        <input
          name="sourcePath"
          bind:value={sourcePath}
          required
          placeholder="/guides/old-slug"
          class="h-10 rounded-lg border border-border-subtle bg-canvas-paper px-3 font-mono text-xs text-ink-primary focus:border-brand-crimson focus:outline-none"
        />
      </label>
      <label class="flex flex-col gap-1 sm:col-span-4">
        <span class="text-xs font-medium text-ink-secondary">Target path</span>
        <input
          name="targetPath"
          bind:value={targetPath}
          disabled={statusCode === '410'}
          required={statusCode === '301'}
          placeholder="/guides/new-slug"
          class="h-10 rounded-lg border border-border-subtle bg-canvas-paper px-3 font-mono text-xs text-ink-primary focus:border-brand-crimson focus:outline-none disabled:opacity-50"
        />
      </label>
      <label class="flex flex-col gap-1 sm:col-span-2">
        <span class="text-xs font-medium text-ink-secondary">Status</span>
        <select
          name="statusCode"
          bind:value={statusCode}
          class="h-10 rounded-lg border border-border-subtle bg-canvas-paper px-3 text-xs text-ink-primary focus:border-brand-crimson focus:outline-none"
        >
          <option value="301">301 Redirect</option>
          <option value="410">410 Gone</option>
        </select>
      </label>
      <input type="hidden" name="reason" value={reason} />
      <div class="flex items-end sm:col-span-2">
        <Button.Root
          type="submit"
          class="h-10 w-full cursor-pointer rounded-lg bg-brand-crimson-solid px-4 text-xs font-semibold text-white hover:bg-brand-crimson-hover"
        >
          Save rule
        </Button.Root>
      </div>
    </form>

    <div class="overflow-x-auto rounded-2xl border border-border-subtle bg-surface-card">
      <table class="w-full text-left text-sm">
        <thead class="border-b border-border-subtle text-xs font-semibold text-ink-secondary">
          <tr>
            <th class="px-4 py-3">Source</th>
            <th class="px-4 py-3">Target</th>
            <th class="px-4 py-3">Status</th>
            <th class="px-4 py-3">Reason</th>
            <th class="px-4 py-3 text-right">Hits</th>
            <th class="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-border-subtle">
          {#each data.redirects as row (row.sourcePath)}
            <tr>
              <td class="px-4 py-3 font-mono text-xs text-ink-primary">{row.sourcePath}</td>
              <td class="px-4 py-3 font-mono text-xs text-ink-secondary">{row.targetPath ?? '—'}</td>
              <td class="px-4 py-3 text-xs font-semibold text-ink-primary">{row.statusCode}</td>
              <td class="px-4 py-3 text-xs text-ink-muted">{row.reason ?? '—'}</td>
              <td class="px-4 py-3 text-right text-xs tabular-nums text-ink-primary">{row.hitCount}</td>
              <td class="px-4 py-3 text-right">
                <div class="inline-flex items-center gap-2">
                  <button
                    type="button"
                    onclick={() => editRedirect(row)}
                    class="cursor-pointer text-xs font-medium text-ink-secondary hover:text-brand-crimson"
                  >
                    Edit
                  </button>
                  <form method="POST" action="?/deleteRedirect" use:enhance class="inline">
                    <input type="hidden" name="sourcePath" value={row.sourcePath} />
                    <button
                      type="submit"
                      class="cursor-pointer text-xs font-medium text-brand-crimson hover:underline"
                    >
                      Delete
                    </button>
                  </form>
                </div>
              </td>
            </tr>
          {:else}
            <tr>
              <td colspan="6" class="px-4 py-8 text-center text-sm text-ink-muted">No redirect rules yet.</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else}
    <div class="overflow-x-auto rounded-2xl border border-border-subtle bg-surface-card">
      <table class="w-full text-left text-sm">
        <thead class="border-b border-border-subtle text-xs font-semibold text-ink-secondary">
          <tr>
            <th class="px-4 py-3">Path</th>
            <th class="px-4 py-3 text-right">Hits</th>
            <th class="px-4 py-3">Last seen</th>
            <th class="px-4 py-3">Referrer</th>
            <th class="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-border-subtle">
          {#each data.notFoundHits as hit (hit.path)}
            <tr>
              <td class="px-4 py-3 font-mono text-xs text-ink-primary">{hit.path}</td>
              <td class="px-4 py-3 text-right text-xs tabular-nums text-ink-primary">{hit.hitCount}</td>
              <td class="px-4 py-3 text-xs text-ink-muted">{formatTimestamp(hit.lastSeenAt)}</td>
              <td class="max-w-[200px] truncate px-4 py-3 text-xs text-ink-muted">{hit.sampleReferrer ?? '—'}</td>
              <td class="px-4 py-3 text-right">
                <div class="inline-flex items-center gap-2">
                  <button
                    type="button"
                    onclick={() => prefillFromHit(hit.path)}
                    class="cursor-pointer rounded-md bg-brand-crimson-solid px-2.5 py-1 text-xs font-semibold text-white hover:bg-brand-crimson-hover"
                  >
                    Create redirect
                  </button>
                  <form method="POST" action="?/dismissHit" use:enhance class="inline">
                    <input type="hidden" name="path" value={hit.path} />
                    <button
                      type="submit"
                      class="cursor-pointer text-xs font-medium text-ink-secondary hover:text-ink-primary"
                    >
                      Dismiss
                    </button>
                  </form>
                </div>
              </td>
            </tr>
          {:else}
            <tr>
              <td colspan="5" class="px-4 py-8 text-center text-sm text-ink-muted">No unresolved 404 hits recorded.</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</div>
