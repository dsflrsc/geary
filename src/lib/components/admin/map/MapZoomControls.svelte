<script lang="ts">
  import { Button } from 'bits-ui';

  interface Props {
    onZoomIn: () => void;
    onZoomOut: () => void;
    onResetView: () => void;
    showDrawBar?: boolean;
    pointCount?: number;
    onFinishDraw?: () => void;
    onCancelDraw?: () => void;
  }

  let {
    onZoomIn,
    onZoomOut,
    onResetView,
    showDrawBar = false,
    pointCount = 0,
    onFinishDraw,
    onCancelDraw,
  }: Props = $props();
</script>

<div class="pointer-events-none absolute right-3 bottom-3 z-20 flex items-center gap-1.5">
  <Button.Root type="button" onclick={onZoomIn} class="pointer-events-auto cursor-pointer rounded-lg border border-border-subtle bg-surface-card px-2.5 py-1.5 text-xs font-semibold text-ink-primary shadow-sm hover:border-brand-crimson">+</Button.Root>
  <Button.Root type="button" onclick={onZoomOut} class="pointer-events-auto cursor-pointer rounded-lg border border-border-subtle bg-surface-card px-2.5 py-1.5 text-xs font-semibold text-ink-primary shadow-sm hover:border-brand-crimson">−</Button.Root>
  <Button.Root type="button" onclick={onResetView} class="pointer-events-auto cursor-pointer rounded-lg border border-border-subtle bg-surface-card px-2.5 py-1.5 text-xs font-semibold text-ink-primary shadow-sm hover:border-brand-crimson">Reset</Button.Root>
</div>

{#if showDrawBar && pointCount > 0}
  <div class="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-border-subtle bg-surface-card px-3.5 py-1.5 shadow-md">
    <span class="text-xs text-ink-secondary">{pointCount} points</span>
    <Button.Root type="button" onclick={onFinishDraw} class="cursor-pointer rounded-full bg-brand-crimson-solid px-3 py-1 text-xs font-semibold text-white">
      Finish
    </Button.Root>
    <Button.Root type="button" onclick={onCancelDraw} class="cursor-pointer text-xs font-medium text-ink-muted hover:text-ink-primary">
      Cancel
    </Button.Root>
  </div>
{/if}
