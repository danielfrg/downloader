<script lang="ts">
  import { router } from "@inertiajs/svelte";
  import ListChecks from "@lucide/svelte/icons/list-checks";
  import Plus from "@lucide/svelte/icons/plus";
  import RefreshCw from "@lucide/svelte/icons/refresh-cw";
  import Settings from "@lucide/svelte/icons/settings";
  import Trash from "@lucide/svelte/icons/trash-2";
  import { onMount } from "svelte";
  import { Button } from "@ui-sdk/svelte/button";
  import { Input } from "@ui-sdk/svelte/input";
  import FilePanel from "../../components/FilePanel.svelte";
  import Layout from "../../components/Layout.svelte";
  import LinkDialog from "../../components/LinkDialog.svelte";
  import PackageTable from "../../components/PackageTable.svelte";
  import { ThemeToggle } from "../../design-system/custom/theme-toggle";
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
    // Only for a container that waits for them. Any page can open this one with links, so for the rest someone
    // is asked first.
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

  // The site answered: there is something to choose, or not.
  $effect(() => {
    const pkg = packages.find((p) => p.id === checking);
    if (checking === null || pkg?.state === "listing") return;
    checking = null;
    if (pkg?.state === "choosing" || pkg?.state === "opening") choose(pkg.id);
    else if (pkg?.state === "ready") notice = `Nothing new in ${pkg.folder || pkg.name}.`;
  });

  // Something can also be added from elsewhere, so it looks now and then when there is nothing to do.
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

<Layout>
  <div class="app">
    <header>
      <h1>downloader</h1>
      <div class="tools">
        <Button data-variant="solid" data-size="sm" onclick={add}><Plus size={16} aria-hidden="true" /> Add links</Button>
        <Button
          data-variant="ghost"
          data-size="sm"
          disabled={!selected || selected.pkg.files.length === 0}
          onclick={() => selected && choose(selected.pkg.id)}
        >
          <ListChecks size={16} aria-hidden="true" /> <span>Choose files</span>
        </Button>
        <Button
          data-variant="ghost"
          data-size="sm"
          disabled={!selected}
          onclick={() => selected && check(selected.pkg.id)}
        >
          <RefreshCw size={16} aria-hidden="true" /> <span>{selected?.status === "failed" ? "Look again" : "Check for new"}</span>
        </Button>
        <Button
          data-variant="ghost"
          data-size="sm"
          disabled={!selected}
          title="Downloaded files are kept"
          onclick={() => selected && attempt(removePackage(selected.pkg.id))}
        >
          <Trash size={16} aria-hidden="true" /> <span>Remove</span>
        </Button>
      </div>
      <Input class="search" type="search" aria-label="Filter by name" placeholder="Filter…" bind:value={search} />
      <Button
        data-variant="ghost"
        data-size="sm"
        type="button"
        title="Settings & Logs"
        aria-label="Settings & Logs"
        onclick={() => router.visit("/settings")}
      >
        <Settings size={16} aria-hidden="true" />
      </Button>
      <ThemeToggle />
    </header>

    <nav aria-label="Status">
      <button data-slot="filter" type="button" aria-pressed={filter === "all"} onclick={() => (filter = "all")}>
        <span>All</span><span class="count">{all.length}</span>
      </button>
      {#each STATUSES as { status, label, tone } (status)}
        <button
          data-slot="filter"
          type="button"
          data-tone={tone}
          aria-pressed={filter === status}
          onclick={() => (filter = status)}
        >
          <span>{label}</span><span class="count">{countOf(status)}</span>
        </button>
      {/each}
    </nav>

    <main>
      {#if error || actionError}<p class="error" role="alert">{error || actionError}</p>{/if}
      {#if notice}<p class="notice" role="status">{notice}</p>{/if}
      <div class="list">
        {#if rows.length > 0}
          <PackageTable {rows} selected={selectedId} onselect={(id) => (selectedId = id)} onopen={choose} />
        {:else}
          <p class="empty">
            {all.length === 0
              ? "Nothing here yet. Add a link to a supported site, a Filecrypt container, or a direct HTTP file."
              : "Nothing matches."}
          </p>
        {/if}
      </div>
      {#if selected}
        <div class="details">
          <FilePanel row={selected} {now} onerror={(message) => (actionError = message)} />
        </div>
      {/if}
    </main>

    <footer>
      <span>{status.name} {status.version}</span>
      <span>{running.length} downloading, {waiting} waiting</span>
      <span>↓ {bytes(speed)}/s</span>
    </footer>
  </div>
  <LinkDialog bind:open={isDialogOpen} bind:ids={toChoose} {packages} {handed} />
</Layout>

<style>
  .app {
    display: grid;
    grid-template: "header header" auto "nav main" minmax(0, 1fr) "footer footer" auto / 200px minmax(0, 1fr);
    height: 100dvh;
    background: var(--surface-1);
  }

  header {
    display: flex;
    grid-area: header;
    align-items: center;
    gap: var(--space-4);
    padding: var(--space-2) var(--space-3);
    border-bottom: 1px solid var(--line-faint);
  }

  h1 {
    width: calc(200px - var(--space-3) - var(--space-4));
    font-size: var(--text-lg);
    font-weight: 600;
  }

  .tools {
    display: flex;
    flex: 1;
    gap: var(--space-1);
  }

  header :global(.search) {
    width: 200px;
    height: var(--size-sm);
  }

  nav {
    display: flex;
    grid-area: nav;
    flex-direction: column;
    gap: 2px;
    padding: var(--space-2);
    overflow-y: auto;
    border-inline-end: 1px solid var(--line-faint);
  }

  [data-slot="filter"] {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: 6px var(--space-2);
    border: 0;
    border-radius: var(--radius-row);
    background: none;
    color: inherit;
    font: inherit;
    font-size: var(--text-sm);
    white-space: nowrap;
    cursor: pointer;
  }

  [data-slot="filter"]::before {
    content: "";
    width: 8px;
    height: 8px;
    border-radius: var(--radius-full);
    background: var(--dot, var(--ink));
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

  [data-slot="filter"]:hover {
    background: var(--tint);
  }

  [data-slot="filter"][aria-pressed="true"] {
    background: var(--fill);
    color: var(--on-fill);
  }

  [data-slot="filter"]:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 1px;
  }

  [data-slot="filter"][aria-pressed="true"]::before {
    background: currentColor;
  }

  .count {
    margin-inline-start: auto;
    font-variant-numeric: tabular-nums;
    opacity: 0.7;
  }

  main {
    display: flex;
    grid-area: main;
    flex-direction: column;
    min-width: 0;
  }

  .list,
  .details {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }

  .details {
    border-top: 1px solid var(--line);
  }

  .error,
  .notice {
    padding: var(--space-2) var(--space-3);
    background: var(--tint);
    font-size: var(--text-sm);
  }

  .error {
    background: var(--danger-tint);
    color: var(--danger);
  }

  .empty {
    padding: var(--space-8);
    color: var(--muted);
    text-align: center;
  }

  footer {
    display: flex;
    grid-area: footer;
    gap: var(--space-6);
    padding: 6px var(--space-3);
    border-top: 1px solid var(--line-faint);
    color: var(--muted);
    font-size: var(--text-xs);
    font-variant-numeric: tabular-nums;
  }

  footer span:first-child {
    margin-inline-end: auto;
  }

  @media (max-width: 800px) {
    .app {
      grid-template: "header" auto "nav" auto "main" minmax(0, 1fr) "footer" auto / minmax(0, 1fr);
    }

    header {
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    h1 {
      flex: 1;
      width: auto;
    }

    .tools {
      flex-basis: 100%;
      order: 1;
    }

    .tools span {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }

    header :global(.search) {
      width: 120px;
    }

    nav {
      flex-direction: row;
      overflow-x: auto;
      border-inline-end: 0;
      border-bottom: 1px solid var(--line-faint);
    }
  }
</style>
