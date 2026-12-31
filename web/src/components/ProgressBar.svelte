<script lang="ts">
  import { Progress, ProgressIndicator, ProgressTrack } from "@ui-sdk/svelte/progress";
  import { bytes } from "../lib/format";

  let {
    done,
    size,
    label,
    active = false,
    finished = false,
  }: { done: number; size: number; label: string; active?: boolean; finished?: boolean } = $props();

  const indeterminate = $derived(size === 0 && active);
  const percent = $derived(size > 0 ? Math.min(100, (done / size) * 100) : finished ? 100 : 0);
</script>

<div class="bar">
  <Progress value={indeterminate ? null : percent} aria-label={label}>
    <ProgressTrack><ProgressIndicator /></ProgressTrack>
  </Progress>
  <!-- Rounded down, so it isn't 100% before it is. -->
  <span aria-hidden="true">{indeterminate ? bytes(done) : `${Math.floor(percent)}%`}</span>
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
    min-width: 4ch;
    color: var(--muted);
    font-size: var(--text-xs);
    font-variant-numeric: tabular-nums;
    text-align: end;
    white-space: nowrap;
  }
</style>
