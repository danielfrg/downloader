<script lang="ts">
  import RotateCcw from "@lucide/svelte/icons/rotate-ccw";
  import Download from "@lucide/svelte/icons/download";
  import { Button } from "@ui-sdk/svelte/button";
  import { StatusBadge } from "../design-system/custom/status-badge";
  import { Table, TableBody, TableCell, TableRow } from "../design-system/custom/table";
  import { retryFile } from "../lib/api";
  import { bytes, count, duration } from "../lib/format";
  import { describeFile, leftOut, type Row } from "../lib/status";
  import type { File } from "../lib/types";
  import ProgressBar from "./ProgressBar.svelte";

  let { row, now, onerror }: { row: Row; now: number; onerror: (message: string) => void } = $props();

  const pkg = $derived(row.pkg);

  function note(file: File): string {
    if (file.status === "queued" && file.error) {
      return `${file.error}, again in ${duration(Math.max(0, file.retryAt - now) / 1000)}`;
    }
    if (file.status === "failed") return file.error;
    if (file.speed > 0) {
      if (file.size === 0 || file.done >= file.size) return `${bytes(file.speed)}/s`;
      return `${bytes(file.speed)}/s, ${duration((file.size - file.done) / file.speed)} left`;
    }
    return "";
  }

  const retryLabel = (file: File) =>
    file.status === "finished" ? "Download again" : file.status === "failed" ? "Try again" : "Download now";
</script>

<section aria-label="Files of {row.name}">
  <header>
    <h2>{row.name}</h2>
    <span>
      {#if pkg.error}
        <span class="error">{pkg.error}</span>
      {:else if pkg.files.length > 0}
        {count(pkg.files.length, "file")}, {row.chosen} chosen{leftOut(pkg)}
      {/if}
    </span>
  </header>
  <Table>
    <TableBody>
      {#each pkg.files as file (file.id)}
        <TableRow data-muted={file.status === "skipped" || file.status === "offered" || undefined}>
          <TableCell>
            <span class="name" title={file.folder ? `${file.folder}/${file.name}` : file.name}>{file.name}</span>
            {#if note(file)}<span class={["note", { error: file.status === "failed" }]}>{note(file)}</span>{/if}
          </TableCell>
          <TableCell align="end" class="size">{file.size === 0 && file.status !== "finished" ? "—" : bytes(file.size)}</TableCell>
          <TableCell class="progress">
            {#if file.status === "downloading"}
              <ProgressBar done={file.done} size={file.size} label={file.name} active={file.status === "downloading"} />
            {/if}
          </TableCell>
          <TableCell class="status">
            <StatusBadge tone={describeFile(file).tone}>{describeFile(file).label}</StatusBadge>
          </TableCell>
          <TableCell align="end" class="action">
            {#if file.status !== "downloading" && file.status !== "offered" && !(file.status === "queued" && !file.error)}
              <Button
                data-variant="ghost"
                data-size="sm"
                title={retryLabel(file)}
                aria-label="{retryLabel(file)}: {file.name}"
                onclick={() => retryFile(file.id).catch((e: Error) => onerror(e.message))}
              >
                {#if file.status === "skipped"}
                  <Download size={14} aria-hidden="true" />
                {:else}
                  <RotateCcw size={14} aria-hidden="true" />
                {/if}
              </Button>
            {/if}
          </TableCell>
        </TableRow>
      {/each}
    </TableBody>
  </Table>
</section>

<style>
  header {
    display: flex;
    align-items: baseline;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-3) var(--space-2);
  }

  h2 {
    min-width: 0;
    overflow: hidden;
    font-size: var(--text-md);
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  header span,
  .note {
    color: var(--muted);
    font-size: var(--text-sm);
    white-space: nowrap;
  }

  header .error,
  .note.error {
    color: var(--danger);
  }

  .name,
  .note {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  section :global([data-slot="table"]) {
    table-layout: fixed;
  }

  section :global([data-slot="table-cell"]) {
    height: 34px;
    padding-block: var(--space-1);
  }

  section :global([data-slot="table-cell"]:first-child) {
    padding-inline-start: var(--space-3);
  }

  section :global([data-muted]) {
    color: var(--muted);
  }

  section :global(.size) {
    width: 96px;
  }

  section :global(.progress) {
    width: 190px;
  }

  section :global(.status) {
    width: 140px;
  }

  section :global(.action) {
    width: 56px;
  }

  @media (max-width: 800px) {
    section :global(:is(.size, .progress)) {
      display: none;
    }
  }
</style>
