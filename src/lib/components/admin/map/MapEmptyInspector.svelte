<script lang="ts">
  interface Props {
    campusName: string;
  }

  let { campusName }: Props = $props();
</script>

<aside aria-label="Map editor details" class="pointer-events-auto flex min-h-0 max-h-[42vh] flex-col overflow-hidden rounded-2xl border border-border-subtle bg-surface-card shadow-md lg:max-h-[min(28rem,100%)]">
  <div class="px-3 py-2.5">
    <p class="font-heading text-sm font-bold text-ink-primary lg:text-base">{campusName}</p>
    <p class="mt-0.5 text-xs text-ink-secondary">
      Select any building on the map to see the locations inside.
    </p>
  </div>
</aside>
