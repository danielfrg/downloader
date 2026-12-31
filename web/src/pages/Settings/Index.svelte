<script lang="ts">
  import { router } from "@inertiajs/svelte";
  import ArrowLeft from "@lucide/svelte/icons/arrow-left";
  import ExternalLink from "@lucide/svelte/icons/external-link";
  import { onMount } from "svelte";
  import { Button } from "@ui-sdk/svelte/button";
  import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/svelte/tabs";
  import Layout from "../../components/Layout.svelte";
  import { LogViewer } from "../../design-system/custom/log-viewer";
  import { SettingsCard, SettingsRow } from "../../design-system/custom/settings-card";
  import { StatusBadge } from "../../design-system/custom/status-badge";
  import { ThemeToggle } from "../../design-system/custom/theme-toggle";
  import { bytes } from "../../lib/format";
  import type { AppStatus, Package } from "../../lib/types";

  let { status }: { status: AppStatus } = $props();
  let tab = $state(typeof window !== "undefined" && window.location.hash === "#system" ? "system" : "logs");
  let now = $state(Date.now());
  let packages = $state.raw<Package[] | null>(null);

  const files = $derived(packages ? packages.flatMap((p) => p.files) : []);
  const downloading = $derived(files.filter((f) => f.status === "downloading"));
  const queued = $derived(files.filter((f) => f.status === "queued").length);
  const finished = $derived(files.filter((f) => f.status === "finished").length);
  const failed = $derived(files.filter((f) => f.status === "failed").length);
  const speed = $derived(downloading.reduce((sum, f) => sum + f.speed, 0));

  function chooseTab(next: unknown) {
    const value = next === "system" ? "system" : "logs";
    tab = value;
    if (typeof window !== "undefined") {
      history.replaceState(null, "", value === "logs" ? "/settings" : `/settings#${value}`);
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
      if (!document.hidden && tab === "system") void loadPackages();
    }, 5000);

    return () => {
      stop.abort();
      clearInterval(clock);
      clearInterval(poller);
    };
  });
</script>

<svelte:head><title>Settings · downloader</title></svelte:head>

<Layout>
  <div class="page">
    <header>
      <Button data-variant="ghost" data-size="sm" type="button" onclick={() => router.visit("/")}>
        <ArrowLeft size={16} aria-hidden="true" />
        <span>Downloads</span>
      </Button>
      <h1>Settings</h1>
      <div class="spacer"></div>
      <ThemeToggle />
    </header>

    <main>
      <Tabs class="settings-tabs" value={tab} onValueChange={chooseTab}>
        <TabsList aria-label="Settings">
          <TabsTab value="logs">Logs</TabsTab>
          <TabsTab value="system">System</TabsTab>
        </TabsList>

        <TabsPanel value="logs">
          <LogViewer url="/api/logs" errorText="downloader doesn’t answer. Trying again…" />
        </TabsPanel>

        <TabsPanel value="system">
          <div class="system-sections">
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
        </TabsPanel>
      </Tabs>
    </main>
  </div>
</Layout>

<style>
  .page {
    display: flex;
    flex-direction: column;
    min-height: 100dvh;
    background: var(--surface-1);
  }

  header {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-2) var(--space-3);
    border-bottom: 1px solid var(--line-faint);
  }

  h1 {
    font-size: var(--text-lg);
    font-weight: 600;
  }

  .spacer {
    flex: 1;
  }

  main {
    width: 100%;
    max-width: 64rem;
    margin: 0 auto;
    padding: var(--space-6) var(--space-4) var(--space-8);
  }

  main :global([data-slot="tabs"].settings-tabs) {
    width: 100%;
    max-width: none;
  }

  main :global(.settings-tabs > [data-slot="tabs-list"]) {
    margin-bottom: var(--space-4);
  }

  main :global(.settings-tabs > [data-slot="tabs-panel"]) {
    width: 100%;
    max-width: none;
    padding: 0;
    border: 0;
    background: none;
    box-shadow: none;
  }

  .system-sections {
    display: flex;
    flex-direction: column;
    gap: var(--space-6);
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
    color: var(--accent);
    font-size: var(--text-sm);
    text-decoration: none;
  }

  .script-link:hover {
    text-decoration: underline;
  }
</style>
