<script lang="ts">
  import { Button } from "@ui-sdk/svelte/button";
  import { DialogDescription, DialogTitle } from "@ui-sdk/svelte/dialog";
  import { checkPackage, chooseFiles, removePackage } from "../lib/api";
  import { bytes, count } from "../lib/format";
  import { leftOut } from "../lib/status";
  import type { File, Package } from "../lib/types";
  import Tick from "./Tick.svelte";

  let { pkg, onclose }: { pkg: Package; onclose: () => void } = $props();

  // Only what someone changed, because files can still arrive and move on.
  let changed = $state<Record<number, boolean>>({});
  let error = $state("");

  /** What is new is chosen, and what was chosen before stays. */
  const isChosen = (file: File) =>
    file.status === "downloading" ||
    (changed[file.id] ?? ((file.status === "offered" && !file.known) || file.status === "queued" || file.status === "failed"));

  const chosen = $derived(pkg.files.filter((f) => isChosen(f)));
  const toStart = $derived(chosen.filter((f) => f.status !== "downloading"));
  const size = $derived(toStart.reduce((sum, f) => sum + f.size, 0));
  const totalSize = $derived(pkg.files.reduce((sum, f) => sum + f.size, 0));
  const known = $derived(pkg.files.filter((f) => f.known || f.status === "finished").length);
  /** Nobody chose anything in it yet. */
  const isNew = $derived(pkg.files.every((f) => f.status === "offered"));

  const folders = $derived.by(() => {
    const byName = new Map<string, File[]>();
    for (const file of pkg.files) {
      const files = byName.get(file.folder);
      if (files) files.push(file);
      else byName.set(file.folder, [file]);
    }
    return [...byName].map(([name, files]) => ({ name, files }));
  });

  function stateOf(files: File[]): boolean | "indeterminate" {
    const some = files.filter((f) => isChosen(f)).length;
    return some === 0 ? false : some === files.length ? true : "indeterminate";
  }

  function choose(files: File[], value: boolean) {
    for (const file of files) changed[file.id] = value;
  }

  function note(file: File): string {
    if (file.status === "downloading") return "Downloading";
    if (file.status === "finished" || file.known) return "Downloaded already";
    if (file.status === "offered") return "";
    return file.status === "skipped" ? "Not chosen before" : "";
  }

  async function attempt(action: () => Promise<unknown>, thenClose: boolean) {
    error = "";
    try {
      await action();
      if (thenClose) onclose();
    } catch (e) {
      error = (e as Error).message;
    }
  }
</script>

<div data-slot="stack">
  <DialogTitle>{pkg.folder || pkg.name || "Looking at the link…"}</DialogTitle>
  <DialogDescription>
    {#if pkg.state === "listing"}
      {pkg.error ? `${pkg.error}, trying again` : "Asking the site which files there are."}
    {:else if pkg.state === "failed"}
      <span class="error">{pkg.error}</span>
    {:else}
      {count(pkg.files.length, "file")}{known > 0 ? `, ${known} downloaded already` : ""}{leftOut(pkg)}
    {/if}
  </DialogDescription>
</div>

{#if pkg.state === "choosing" || pkg.state === "ready"}
  {#if pkg.files.length > 0}
    <div class="files">
      <label class="all">
        <Tick checked={stateOf(pkg.files)} onchange={(value) => choose(pkg.files, value)} />
        <span class="name">All files</span>
        <span class="size">{totalSize === 0 && pkg.files.some((f) => f.status !== "finished") ? "—" : bytes(totalSize)}</span>
      </label>
      {#each folders as folder (folder.name)}
        {#if folders.length > 1}
          <label class="folder">
            <Tick checked={stateOf(folder.files)} onchange={(value) => choose(folder.files, value)} />
            <span class="name">{folder.name || "/"}</span>
          </label>
        {/if}
        {#each folder.files as file (file.id)}
          <label class={["file", { inside: folders.length > 1 }]}>
            <Tick
              checked={isChosen(file)}
              disabled={file.status === "downloading"}
              onchange={(value) => choose([file], value)}
            />
            <span class="name" title={file.name}>{file.name}</span>
            {#if note(file)}<span class="note">{note(file)}</span>{/if}
            <span class="size">{file.size === 0 && file.status !== "finished" ? "—" : bytes(file.size)}</span>
          </label>
        {/each}
      {/each}
    </div>
  {:else}
    <p class="note">There are no files in it.</p>
  {/if}
{/if}

{#if error}<p class="error" role="alert">{error}</p>{/if}

<div class="actions">
  {#if isNew}
    <Button data-variant="ghost" onclick={() => attempt(() => removePackage(pkg.id), true)}>Remove link</Button>
  {:else}
    <Button data-variant="ghost" onclick={onclose}>Not now</Button>
  {/if}
  {#if pkg.state === "failed"}
    <Button data-variant="solid" onclick={() => attempt(() => checkPackage(pkg.id), false)}>Try again</Button>
  {:else}
    <Button
      data-variant="solid"
      disabled={pkg.state === "listing" || (toStart.length === 0 && isNew)}
      onclick={() => attempt(() => chooseFiles(pkg.id, toStart.map((f) => f.id)), true)}
    >
      {toStart.length > 0 ? `Download ${count(toStart.length, "file")}${size > 0 ? `, ${bytes(size)}` : ""}` : "Download nothing"}
    </Button>
  {/if}
</div>

<style>
  .files {
    min-height: 0;
    overflow-y: auto;
    border: 1px solid var(--line-faint);
    border-radius: var(--radius-control);
    font-size: var(--text-sm);
  }

  label {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: 6px var(--space-3);
    cursor: pointer;
  }

  label:hover {
    background: var(--tint);
  }

  .all {
    position: sticky;
    top: 0;
    z-index: 1;
    border-bottom: 1px solid var(--line-faint);
    background: var(--surface-3);
  }

  .all,
  .folder {
    font-weight: 600;
  }

  .inside {
    padding-inline-start: var(--space-8);
  }

  .name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .note,
  .size {
    color: var(--muted);
    font-weight: 400;
    white-space: nowrap;
  }

  .size {
    min-width: 8ch;
    font-variant-numeric: tabular-nums;
    text-align: end;
  }

  .error {
    color: var(--danger);
    overflow-wrap: anywhere;
  }

  .actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-2);
  }
</style>
