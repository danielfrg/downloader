<script lang="ts">
  import { Progress, ProgressIndicator, ProgressTrack } from "@ui-sdk/svelte/progress";

  let { done, size, label }: { done: number; size: number; label: string } = $props();

  // An empty file is complete.
  const percent = $derived(size > 0 ? Math.min(100, (done / size) * 100) : 100);
</script>

<div class="bar">
  <Progress value={percent} aria-label={label}>
    <ProgressTrack><ProgressIndicator /></ProgressTrack>
  </Progress>
  <!-- Rounded down, so it isn't 100% before it is. -->
  <span aria-hidden="true">{Math.floor(percent)}%</span>
</div>

<style>
  .bar {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .bar :global([data-slot="progress"]) {
    flex: 1;
    width: auto;
    min-width: 0;
  }

  span {
    width: 4ch;
    color: var(--muted);
    font-size: var(--text-xs);
    font-variant-numeric: tabular-nums;
    text-align: end;
  }
</style>
