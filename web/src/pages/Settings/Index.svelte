<script lang="ts">
  import { router } from "@inertiajs/svelte";
  import ArrowLeft from "@lucide/svelte/icons/arrow-left";
  import ExternalLink from "@lucide/svelte/icons/external-link";
  import { Button } from "@ui-sdk/svelte/button";
  import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/svelte/tabs";
  import Layout from "../../components/Layout.svelte";
  import { LogViewer } from "../../design-system/custom/log-viewer";
  import { ThemeToggle } from "../../design-system/custom/theme-toggle";
  import type { AppStatus } from "../../lib/types";

  let { status }: { status: AppStatus } = $props();
  let tab = $state("logs");

  function formatUptime(startedMs: number): string {
    const secs = Math.max(0, Math.floor((Date.now() - startedMs) / 1000));
    const days = Math.floor(secs / 86400);
    const hours = Math.floor((secs % 86400) / 3600);
    const mins = Math.floor((secs % 3600) / 60);
    if (days > 0) return `${days}d ${hours}h ${mins}m`;
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins}m ${secs % 60}s`;
  }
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
      <Tabs value={tab} onValueChange={(next) => (tab = String(next))}>
        <TabsList aria-label="Settings">
          <TabsTab value="logs">Logs</TabsTab>
          <TabsTab value="system">System</TabsTab>
        </TabsList>

        <TabsPanel value="logs">
          <LogViewer url="/api/logs" errorText="downloader doesn’t answer. Trying again…" />
        </TabsPanel>

        <TabsPanel value="system">
          <dl class="info">
            <div class="row">
              <dt>Application</dt>
              <dd>{status.name} {status.version}</dd>
            </div>
            <div class="row">
              <dt>Uptime</dt>
              <dd>{formatUptime(status.started)}</dd>
            </div>
            <div class="row">
              <dt>Downloads folder</dt>
              <dd><code>{status.dir}</code></dd>
            </div>
            <div class="row">
              <dt>Click’n’Load browser script</dt>
              <dd>
                <a href="/clicknload.user.js" target="_blank" rel="noreferrer">
                  /clicknload.user.js <ExternalLink size={13} aria-hidden="true" />
                </a>
              </dd>
            </div>
          </dl>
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
    padding: var(--space-4) var(--space-4) var(--space-8);
  }

  main :global([data-slot="tabs-list"]) {
    margin-bottom: var(--space-4);
  }

  main :global([data-slot="tabs-panel"]) {
    max-width: none;
    padding: 0;
    border: 0;
    background: none;
    box-shadow: none;
  }

  .info {
    margin: 0;
    border: 1px solid var(--line-faint);
    border-radius: var(--radius-surface);
    background: var(--surface-2);
    overflow: hidden;
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2) var(--space-4);
    padding: var(--space-3) var(--space-4);
    font-size: var(--text-sm);
  }

  .row + .row {
    border-top: 1px solid var(--line-faint);
  }

  dt {
    color: var(--muted);
  }

  dd {
    margin: 0;
    font-variant-numeric: tabular-nums;
  }

  code {
    font-family: var(--mono);
    font-size: var(--text-xs);
  }

  a {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: var(--accent);
    text-decoration: none;
  }

  a:hover {
    text-decoration: underline;
  }
</style>
