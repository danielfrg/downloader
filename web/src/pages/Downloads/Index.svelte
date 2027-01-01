<script lang="ts">
  import ListChecks from "@lucide/svelte/icons/list-checks";
  import Plus from "@lucide/svelte/icons/plus";
  import RefreshCw from "@lucide/svelte/icons/refresh-cw";
  import Trash from "@lucide/svelte/icons/trash-2";
  import { onMount } from "svelte";
  import { Button } from "@ui-sdk/svelte/button";
  import { Input } from "@ui-sdk/svelte/input";
  import FilePanel from "../../components/FilePanel.svelte";
  import Layout from "../../components/Layout.svelte";
  import LinkDialog from "../../components/LinkDialog.svelte";
  import PackageTable from "../../components/PackageTable.svelte";
  import { SlidingIndicator } from "../../design-system/custom/sliding-indicator";
  import { checkPackage, giveLinks, refresh, removePackage } from "../../lib/api";
  import { containerId, handedOver, type HandedOver } from "../../lib/clicknload";
  import { bytes } from "../../lib/format";
  import { STATUSES, toRow, type Status } from "../../lib/status";
  import type { AppStatus, Package } from "../../lib/types";

  let { status, packages, error }: { status: AppStatus; packages: Package[]; error: string } = $props();

  let now = $state(Date.now());
  let filter = $state<Status | "all">("all");
  let search = $state("");
  let selectedId = $state<number | null>(null);
  let isDialogOpen = $state(false);
  let toChoose = $state<number[]>([]);
  /** What a Click'n'Load button sent, to begin the dialog with. */
  let handed = $state<HandedOver | null>(null);
  let actionError = $state("");
  let notice = $state("");
  /** The package someone looks for new files in. */
  let checking = $state<number | null>(null);

  const all = $derived(packages.map(toRow));
  const rows = $derived(
    all.filter(
      (r) => (filter === "all" || r.status === filter) && r.name.toLowerCase().includes(search.trim().toLowerCase()),
    ),
  );
  const selected = $derived(rows.find((r) => r.pkg.id === selectedId));
  const files = $derived(packages.flatMap((p) => p.files));
  const running = $derived(files.filter((f) => f.status === "downloading"));
  const waiting = $derived(files.filter((f) => f.status === "queued").length);
  const speed = $derived(running.reduce((sum, f) => sum + f.speed, 0));
  const isBusy = $derived(running.length > 0 || waiting > 0 || packages.some((p) => p.state === "listing"));

  const countOf = (status: Status) => all.filter((r) => r.status === status).length;

  function add() {
    toChoose = [];
    handed = null;
    isDialogOpen = true;
  }

  function choose(id: number) {
    toChoose = [id];
    isDialogOpen = true;
  }

  onMount(async () => {
    const sent = handedOver();
    if (!sent) return;
    await attempt(sent.then((links) => (handed = links)));
    if (!handed) return;
    const { container, links, name } = handed;
    const waiting = container && packages.find((p) => p.state === "opening" && containerId(p.link) === containerId(container));
    if (!waiting) {
      isDialogOpen = true;
      return;
    }
    handed = null;
    await attempt(giveLinks(waiting.id, links, name));
    if (!actionError) choose(waiting.id);
  });

  async function attempt(action: Promise<unknown>) {
    actionError = "";
    notice = "";
    try {
      await action;
    } catch (e) {
      actionError = (e as Error).message;
    }
  }

  async function check(id: number) {
    await attempt(checkPackage(id));
    if (!actionError) checking = id;
  }

  $effect(() => {
    const pkg = packages.find((p) => p.id === checking);
    if (checking === null || pkg?.state === "listing") return;
    checking = null;
    if (pkg?.state === "choosing" || pkg?.state === "opening") choose(pkg.id);
    else if (pkg?.state === "ready") notice = `Nothing new in ${pkg.folder || pkg.name}.`;
  });

  $effect(() => {
    const timer = setInterval(
      () => {
        now = Date.now();
        if (!document.hidden) refresh();
      },
      isBusy ? 1000 : 5000,
    );
    return () => clearInterval(timer);
  });
</script>

<svelte:head><title>Downloader</title></svelte:head>

<Layout flush>
  {#snippet sidebar()}
    <nav class="ds-nav" aria-label="Status">
      <SlidingIndicator axis="y" variant="pill" key={filter} />
      <button class="ds-nav-item" type="button" aria-pressed={filter === "all"} onclick={() => (filter = "all")}>
        <span class="dot"></span>
        <span class="ds-nav-label">All</span>
        <span class="ds-nav-count">{all.length}</span>
      </button>
      {#each STATUSES as { status, label, tone } (status)}
        <button
          class="ds-nav-item"
          type="button"
          data-tone={tone}
          aria-pressed={filter === status}
          onclick={() => (filter = status)}
        >
          <span class="dot"></span>
          <span class="ds-nav-label">{label}</span>
          <span class="ds-nav-count">{countOf(status)}</span>
        </button>
      {/each}
    </nav>
  {/snippet}

  {#snippet actions()}
    <div class="tools">
      <Button data-variant="solid" data-size="sm" onclick={add}>
        <Plus size={15} aria-hidden="true" />
        <span>Add links</span>
      </Button>
      {#if selected}
        <Button
          data-variant="ghost"
          data-size="sm"
          disabled={selected.pkg.files.length === 0}
          onclick={() => selected && choose(selected.pkg.id)}
        >
          <ListChecks size={15} aria-hidden="true" />
          <span class="tool-label">Choose files</span>
        </Button>
        <Button
          data-variant="ghost"
          data-size="sm"
          onclick={() => selected && check(selected.pkg.id)}
        >
          <RefreshCw size={15} aria-hidden="true" />
          <span class="tool-label">{selected.status === "failed" ? "Look again" : "Check for new"}</span>
        </Button>
        <Button
          data-variant="ghost"
          data-size="sm"
          title="Downloaded files are kept"
          onclick={() => selected && attempt(removePackage(selected.pkg.id))}
        >
          <Trash size={15} aria-hidden="true" />
          <span class="tool-label">Remove</span>
        </Button>
      {/if}
    </div>
    <Input class="search" type="search" aria-label="Filter by name" placeholder="Filter…" bind:value={search} />
  {/snippet}

  {#if error || actionError}<p class="banner error" role="alert">{error || actionError}</p>{/if}
  {#if notice}<p class="banner notice" role="status">{notice}</p>{/if}

  <div class="list">
    {#if rows.length > 0}
      <PackageTable {rows} selected={selectedId} onselect={(id) => (selectedId = id)} onopen={choose} />
    {:else}
      <div class="empty">
        <p>
          {all.length === 0
            ? "Nothing here yet. Add a link to a supported site, a Filecrypt container, or a direct HTTP file."
            : "Nothing matches this filter."}
        </p>
        {#if all.length === 0}
          <Button data-variant="solid" data-size="sm" onclick={add}>
            <Plus size={15} aria-hidden="true" />
            <span>Add links</span>
          </Button>
        {/if}
      </div>
    {/if}
  </div>

  {#if selected}
    <div class="details">
      <FilePanel row={selected} {now} onerror={(message) => (actionError = message)} />
    </div>
  {/if}

  {#snippet footer()}
    <span class="foot-ver">{status.name} {status.version}</span>
    <span class="foot-stat">{running.length} downloading · {waiting} waiting</span>
    <span class="foot-speed">↓ {bytes(speed)}/s</span>
  {/snippet}

  <LinkDialog bind:open={isDialogOpen} bind:ids={toChoose} {packages} {handed} />
</Layout>

<style>
  .dot {
    flex-shrink: 0;
    width: 7px;
    height: 7px;
    border-radius: var(--radius-full);
    background: var(--dot, var(--accent));
  }

  [data-tone="neutral"] {
    --dot: var(--muted);
  }
  [data-tone="info"] {
    --dot: var(--status-info);
  }
  [data-tone="warning"] {
    --dot: var(--status-warning);
  }
  [data-tone="success"] {
    --dot: var(--status-success);
  }
  [data-tone="danger"] {
    --dot: var(--danger);
  }

  .tools {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    margin-inline-end: auto;
  }

  :global(.search) {
    width: 190px;
    height: var(--size-sm);
  }

  .banner {
    padding: var(--space-2) var(--space-4);
    border-bottom: 1px solid var(--line-faint);
    background: var(--tint);
    font-size: var(--text-sm);
  }

  .banner.error {
    background: var(--danger-tint);
    color: var(--danger);
  }

  .list,
  .details {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-color: color-mix(in oklab, var(--muted) 35%, transparent) transparent;
  }

  .details {
    border-top: 1px solid var(--line);
    background: var(--surface-2);
  }

  .empty {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-3);
    min-height: 260px;
    padding: var(--space-8) var(--space-4);
    color: var(--muted);
    font-size: var(--text-sm);
    text-align: center;
  }

  .empty p {
    max-width: 38ch;
  }

  .foot-ver {
    margin-inline-end: auto;
  }

  @media (max-width: 820px) {
    .tool-label {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }

    :global(.search) {
      width: 120px;
    }

    .foot-ver {
      display: none;
    }
  }
</style>
