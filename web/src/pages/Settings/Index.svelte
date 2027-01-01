<script lang="ts">
  import type { ColorSchemeValue } from "@ui-sdk/core";
  import { usePreference } from "@ui-sdk/svelte/preferences";
  import Check from "@lucide/svelte/icons/check";
  import ExternalLink from "@lucide/svelte/icons/external-link";
  import FileText from "@lucide/svelte/icons/file-text";
  import Monitor from "@lucide/svelte/icons/monitor";
  import Moon from "@lucide/svelte/icons/moon";
  import Palette from "@lucide/svelte/icons/palette";
  import Search from "@lucide/svelte/icons/search";
  import Server from "@lucide/svelte/icons/server";
  import Sun from "@lucide/svelte/icons/sun";
  import { onMount } from "svelte";
  import Layout from "../../components/Layout.svelte";
  import { LogViewer } from "../../design-system/custom/log-viewer";
  import { SettingsCard, SettingsRow } from "../../design-system/custom/settings-card";
  import { SlidingIndicator } from "../../design-system/custom/sliding-indicator";
  import { StatusBadge } from "../../design-system/custom/status-badge";
  import { colorScheme } from "../../design-system/custom/theme-toggle";
  import { bytes } from "../../lib/format";
  import type { AppStatus, Package } from "../../lib/types";

  type Section = "appearance" | "logs" | "system";

  let { status }: { status: AppStatus } = $props();

  function initialSection(): Section {
    if (typeof window === "undefined") return "appearance";
    if (window.location.hash === "#logs") return "logs";
    if (window.location.hash === "#system") return "system";
    return "appearance";
  }

  let section = $state<Section>(initialSection());
  let query = $state("");
  let now = $state(Date.now());
  let packages = $state.raw<Package[] | null>(null);

  const scheme = usePreference(colorScheme);
  const currentScheme = $derived(scheme.current.value);

  const navGroups: {
    label: string;
    items: { key: Section; label: string; keywords: string; icon: typeof Palette }[];
  }[] = [
    {
      label: "Preferences",
      items: [
        {
          key: "appearance",
          label: "Appearance",
          keywords: "theme dark light system color scheme interface",
          icon: Palette,
        },
      ],
    },
    {
      label: "System",
      items: [
        {
          key: "logs",
          label: "Logs",
          keywords: "events output errors debug stream console",
          icon: FileText,
        },
        {
          key: "system",
          label: "System",
          keywords: "service uptime queue storage database gdrive mcp clicknload",
          icon: Server,
        },
      ],
    },
  ];

  const filteredGroups = $derived.by(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return navGroups;
    return navGroups
      .map((group) => ({
        ...group,
        items: group.items.filter(
          (item) =>
            item.label.toLowerCase().includes(needle) ||
            item.keywords.includes(needle) ||
            group.label.toLowerCase().includes(needle),
        ),
      }))
      .filter((group) => group.items.length > 0);
  });

  const themeChoices: {
    value: ColorSchemeValue;
    label: string;
    description: string;
    icon: typeof Moon;
    preview: "dark" | "light" | "system";
  }[] = [
    {
      value: "dark",
      label: "Dark",
      description: "Deep slate surfaces with cobalt blue accents.",
      icon: Moon,
      preview: "dark",
    },
    {
      value: "light",
      label: "Light",
      description: "Mineral alabaster canvas with crisp ink contrast.",
      icon: Sun,
      preview: "light",
    },
    {
      value: "system",
      label: "System",
      description: "Automatically matches your operating system setting.",
      icon: Monitor,
      preview: "system",
    },
  ];

  const files = $derived(packages ? packages.flatMap((p) => p.files) : []);
  const downloading = $derived(files.filter((f) => f.status === "downloading"));
  const queued = $derived(files.filter((f) => f.status === "queued").length);
  const finished = $derived(files.filter((f) => f.status === "finished").length);
  const failed = $derived(files.filter((f) => f.status === "failed").length);
  const speed = $derived(downloading.reduce((sum, f) => sum + f.speed, 0));

  function chooseSection(next: Section) {
    section = next;
    if (typeof window !== "undefined") {
      history.replaceState(null, "", next === "appearance" ? "/settings" : `/settings#${next}`);
    }
  }

  function formatUptime(startedMs: number, currentMs: number): string {
    const secs = Math.max(0, Math.floor((currentMs - startedMs) / 1000));
    const days = Math.floor(secs / 86400);
    const hours = Math.floor((secs % 86400) / 3600);
    const mins = Math.floor((secs % 3600) / 60);
    if (days > 0) return `${days}d ${hours}h ${mins}m`;
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins}m ${secs % 60}s`;
  }

  onMount(() => {
    const stop = new AbortController();
    const clock = setInterval(() => {
      now = Date.now();
    }, 1000);

    async function loadPackages() {
      try {
        const res = await fetch("/api/downloads", { signal: stop.signal, cache: "no-store" });
        if (!res.ok) return;
        packages = (await res.json()) as Package[];
      } catch {
        // Ignore transient errors on summary load.
      }
    }

    void loadPackages();
    const poller = setInterval(() => {
      if (!document.hidden && section === "system") void loadPackages();
    }, 5000);

    return () => {
      stop.abort();
      clearInterval(clock);
      clearInterval(poller);
    };
  });
</script>

<svelte:head><title>Downloader</title></svelte:head>

<Layout title="Settings" headerless>
  <div class="settings-layout">
    <aside class="settings-inner-nav" aria-label="Settings navigation">
      <div class="settings-nav-shell">
        <label class="settings-search">
          <Search size={14} aria-hidden="true" />
          <input type="search" placeholder="Search" autocomplete="off" bind:value={query} />
        </label>

        <nav class="ds-nav settings-nav" aria-label="Settings">
          <SlidingIndicator axis="y" variant="pill" key={section} />
          {#if filteredGroups.length === 0}
            <p class="settings-nav-empty">No matching settings.</p>
          {:else}
            {#each filteredGroups as group (group.label)}
              <div class="settings-nav-group">
                <div class="settings-nav-heading">{group.label}</div>
                <ul>
                  {#each group.items as item (item.key)}
                    <li>
                      <button
                        type="button"
                        class="ds-nav-item"
                        aria-current={item.key === section ? "page" : undefined}
                        onclick={() => chooseSection(item.key)}
                      >
                        <item.icon size={15} aria-hidden="true" />
                        <span class="ds-nav-label">{item.label}</span>
                      </button>
                    </li>
                  {/each}
                </ul>
              </div>
            {/each}
          {/if}
        </nav>
      </div>
    </aside>

    <div class="settings-inner-content">
      {#if section === "appearance"}
        <div class="settings-col">
          <header class="settings-page-head">
            <h1>Appearance</h1>
            <p class="muted">Choose how downloader looks across this browser.</p>
          </header>

          <section class="settings-block">
            <div class="settings-block-head">
              <h2>Interface theme</h2>
            </div>

            <div class="theme-grid" role="radiogroup" aria-label="Interface theme">
              {#each themeChoices as option (option.value)}
                <button
                  type="button"
                  role="radio"
                  aria-checked={currentScheme === option.value}
                  class={["theme-card", { active: currentScheme === option.value }]}
                  onclick={() => colorScheme.set(option.value)}
                >
                  <div class={`theme-preview ${option.preview}`} aria-hidden="true">
                    <div class="tp-side"></div>
                    <div class="tp-panel">
                      <span class="tp-bar"></span>
                      <span class="tp-line"></span>
                      <span class="tp-line short"></span>
                      <span class="tp-accent"></span>
                    </div>
                  </div>
                  <div class="theme-card-foot">
                    <option.icon size={15} aria-hidden="true" />
                    <div>
                      <strong>{option.label}</strong>
                      <small>{option.description}</small>
                    </div>
                    {#if currentScheme === option.value}
                      <span class="theme-check" aria-hidden="true"><Check size={11} /></span>
                    {/if}
                  </div>
                </button>
              {/each}
            </div>
          </section>
        </div>
      {:else if section === "logs"}
        <div class="settings-col wide">
          <header class="settings-page-head">
            <h1>Logs</h1>
            <p class="muted">Live server events and download worker diagnostics.</p>
          </header>
          <LogViewer url="/api/logs" errorText="downloader doesn’t answer. Trying again…" />
        </div>
      {:else}
        <div class="settings-col">
          <header class="settings-page-head">
            <h1>System</h1>
            <p class="muted">Runtime state, storage paths, and external integrations.</p>
          </header>

          <SettingsCard title="Service" description="Runtime state and active transfer queue.">
            {#snippet meta()}
              <StatusBadge tone="success">Running</StatusBadge>
            {/snippet}
            <SettingsRow title="Application">
              <span class="fact">{status.name} {status.version}</span>
            </SettingsRow>
            <SettingsRow title="Uptime">
              <span class="fact">{formatUptime(status.started, now)}</span>
            </SettingsRow>
            <SettingsRow
              title="Queue"
              description={packages === null ? "Loading current transfers…" : `${packages.length} packages tracked`}
            >
              <div class="badges">
                {#if downloading.length > 0}
                  <StatusBadge tone="info">{downloading.length} downloading · {bytes(speed)}/s</StatusBadge>
                {/if}
                {#if queued > 0}
                  <StatusBadge tone="warning">{queued} queued</StatusBadge>
                {/if}
                {#if failed > 0}
                  <StatusBadge tone="danger">{failed} failed</StatusBadge>
                {/if}
                <StatusBadge tone={finished > 0 ? "success" : "neutral"}>{finished} finished</StatusBadge>
              </div>
            </SettingsRow>
          </SettingsCard>

          <SettingsCard title="Storage & Integrations" description="Server paths and client endpoints.">
            <SettingsRow title="Downloads folder" description="Where completed files are saved.">
              <code>{status.dir}</code>
            </SettingsRow>
            <SettingsRow title="Database" description="SQLite state for packages and history.">
              <code>{status.database}</code>
            </SettingsRow>
            <SettingsRow title="Google Drive" description="Optional API key for higher listing limits.">
              <StatusBadge tone={status.gdrive_configured ? "success" : "neutral"}>
                {status.gdrive_configured ? "API key set" : "Public endpoints"}
              </StatusBadge>
            </SettingsRow>
            <SettingsRow title="MCP endpoint" description="Stateless Streamable HTTP JSON-RPC endpoint for agents.">
              <code>POST /mcp</code>
            </SettingsRow>
            <SettingsRow
              title="Click’n’Load userscript"
              description="Forwards Click’n’Load container buttons from your browser to this instance."
            >
              <a class="script-link" href="/clicknload.user.js" target="_blank" rel="noreferrer">
                <span>/clicknload.user.js</span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            </SettingsRow>
          </SettingsCard>
        </div>
      {/if}
    </div>
  </div>
</Layout>

<style>
  .settings-layout {
    display: grid;
    grid-template-columns: 212px minmax(0, 1fr);
    gap: 48px;
    align-items: start;
    width: min(100%, 960px);
    margin-inline: auto;
  }

  .settings-inner-nav {
    position: sticky;
    top: 0;
  }

  .settings-nav-shell {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .settings-search {
    display: flex;
    align-items: center;
    gap: 7px;
    height: 32px;
    padding: 0 10px;
    border: 1px solid var(--line-faint);
    border-radius: var(--radius-control);
    background: var(--surface-1);
    color: var(--muted);
  }

  .settings-search:focus-within {
    border-color: var(--edge-hover);
  }

  .settings-search input[type="search"] {
    flex: 1;
    width: 100%;
    min-width: 0;
    height: auto;
    min-height: 0;
    padding: 0;
    border: 0;
    border-radius: 0;
    outline: 0;
    box-shadow: none;
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: var(--text-sm);
  }

  .settings-search input::placeholder {
    color: var(--muted);
  }

  .settings-nav-group + .settings-nav-group {
    margin-top: 14px;
  }

  .settings-nav-heading {
    padding: 4px 8px;
    color: var(--muted);
    font-size: 11px;
    font-weight: 500;
  }

  .settings-nav ul {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 2px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .settings-nav-empty {
    margin: 12px 8px;
    color: var(--muted);
    font-size: var(--text-xs);
  }

  .settings-inner-content {
    min-width: 0;
  }

  .settings-col {
    display: grid;
    gap: 28px;
    width: min(100%, 680px);
  }

  .settings-col.wide {
    width: 100%;
  }

  .settings-page-head h1 {
    margin: 0 0 6px;
    font-size: 22px;
    font-weight: 600;
    letter-spacing: -0.02em;
    line-height: 1.25;
  }

  .settings-page-head .muted {
    margin: 0;
    color: var(--muted);
    font-size: var(--text-sm);
    line-height: 1.55;
  }

  .settings-block {
    display: grid;
    gap: 10px;
  }

  .settings-block-head h2 {
    margin: 0;
    font-size: var(--text-sm);
    font-weight: 600;
    color: var(--ink);
  }

  /* Appearance theme cards (matching OS Settings) */
  .theme-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
  }

  .theme-card {
    display: grid;
    align-content: start;
    gap: 10px;
    width: 100%;
    min-width: 0;
    height: auto;
    min-height: 0;
    padding: 10px;
    border: 1px solid var(--line-faint);
    border-radius: var(--radius-surface);
    box-shadow: none;
    background: var(--surface-2);
    color: var(--ink);
    font: inherit;
    text-align: start;
    white-space: normal;
    overflow: hidden;
    cursor: pointer;
    transition:
      border-color var(--duration),
      background var(--duration);
  }

  .theme-card:hover {
    border-color: var(--line);
    background: var(--surface-2);
  }

  .theme-card.active,
  .theme-card.active:hover {
    border-color: var(--accent);
    background: color-mix(in oklab, var(--accent) 6%, var(--surface-2));
  }

  .theme-preview {
    display: flex;
    height: 82px;
    border-radius: 6px;
    overflow: hidden;
    border: 1px solid rgba(128, 128, 128, 0.18);
  }

  .theme-preview.dark {
    --tp-bg: #090b0f;
    --tp-panel: #101319;
    --tp-line: #212836;
    --tp-bar: #283246;
    --tp-accent: #5b9cf6;
    background: var(--tp-bg);
  }

  .theme-preview.light {
    --tp-bg: #f2f4f8;
    --tp-panel: #ffffff;
    --tp-line: #dce2ee;
    --tp-bar: #cbd4e3;
    --tp-accent: #2563eb;
    background: var(--tp-bg);
  }

  .theme-preview.system {
    --tp-bg: #090b0f;
    --tp-panel: #101319;
    --tp-line: #212836;
    --tp-bar: #283246;
    --tp-accent: #5b9cf6;
    background: linear-gradient(125deg, #090b0f 0 50%, #f2f4f8 50% 100%);
  }

  .tp-side {
    width: 40px;
    background: var(--tp-bg);
  }

  .tp-panel {
    position: relative;
    flex: 1;
    margin: 5px 5px 5px 0;
    padding: 8px;
    border: 1px solid var(--tp-line);
    border-radius: 5px;
    background: var(--tp-panel);
    display: grid;
    align-content: start;
    gap: 5px;
  }

  .theme-preview.system .tp-panel {
    background: linear-gradient(125deg, #101319 0 52%, #ffffff 52% 100%);
  }

  .tp-bar {
    height: 6px;
    width: 48%;
    border-radius: 3px;
    background: var(--tp-bar);
  }

  .tp-line {
    height: 4px;
    width: 82%;
    border-radius: 2px;
    background: var(--tp-line);
  }

  .tp-line.short {
    width: 58%;
  }

  .tp-accent {
    position: absolute;
    right: 7px;
    bottom: 7px;
    width: 16px;
    height: 6px;
    border-radius: 3px;
    background: var(--tp-accent);
  }

  .theme-card-foot {
    display: flex;
    align-items: flex-start;
    gap: 8px;
  }

  .theme-card-foot > :global(svg) {
    flex-shrink: 0;
    margin-top: 2px;
    color: var(--muted);
  }

  .theme-card.active .theme-card-foot > :global(svg) {
    color: var(--accent);
  }

  .theme-card-foot > div {
    display: grid;
    flex: 1;
    gap: 2px;
    min-width: 0;
  }

  .theme-card-foot strong {
    font-size: var(--text-sm);
    font-weight: 600;
  }

  .theme-card-foot small {
    color: var(--muted);
    font-size: 11.5px;
    line-height: 1.4;
  }

  .theme-check {
    display: grid;
    place-items: center;
    flex-shrink: 0;
    width: 18px;
    height: 18px;
    border-radius: var(--radius-full);
    background: var(--accent-soft);
    color: var(--accent);
  }

  .fact {
    font-size: var(--text-sm);
    font-variant-numeric: tabular-nums;
  }

  .badges {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--space-1);
  }

  code {
    padding: 2px 6px;
    border: 1px solid var(--line-faint);
    border-radius: var(--radius-xs);
    background: var(--tint);
    font-family: var(--mono);
    font-size: var(--text-xs);
  }

  .script-link {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--link);
    font-size: var(--text-sm);
    text-decoration: none;
  }

  .script-link:hover {
    text-decoration: underline;
  }

  @media (max-width: 720px) {
    .settings-layout {
      grid-template-columns: minmax(0, 1fr);
      gap: 24px;
    }

    .settings-inner-nav {
      position: static;
    }

    .theme-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
