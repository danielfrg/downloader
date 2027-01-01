<script lang="ts">
  import { Link, page } from "@inertiajs/svelte";
  import Download from "@lucide/svelte/icons/download";
  import PanelLeft from "@lucide/svelte/icons/panel-left";
  import Settings from "@lucide/svelte/icons/settings";
  import { Button } from "@ui-sdk/svelte/button";
  import { Preferences } from "@ui-sdk/svelte/preferences";
  import type { Snippet } from "svelte";
  import { SlidingIndicator } from "../design-system/custom/sliding-indicator";
  import { colorScheme, ThemeToggle } from "../design-system/custom/theme-toggle";
  import Logo from "./Logo.svelte";

  let {
    title,
    flush = false,
    headerless = false,
    sidebar,
    actions,
    footer,
    children,
  }: {
    title?: string;
    flush?: boolean;
    headerless?: boolean;
    sidebar?: Snippet;
    actions?: Snippet;
    footer?: Snippet;
    children: Snippet;
  } = $props();

  const path = $derived(page.url.split(/[?#]/)[0] || "/");
  const isSettings = $derived(path.startsWith("/settings"));
  let mobileOpen = $state(false);
  let logo = $state<Logo>();

  $effect(() => {
    void path;
    mobileOpen = false;
  });
</script>

<Preferences preferences={[colorScheme]}>
  <div class={["shell", { "mobile-open": mobileOpen }]}>
    <aside class="sidebar" aria-label="Navigation">
      <div class="brand-row">
        <Button
          data-variant="ghost"
          class="logo-btn"
          aria-label="Animate downloader logo"
          title="downloader"
          onclick={() => logo?.animate()}
        >
          <Logo bind:this={logo} interactive={false} size={26} />
        </Button>
        <Link class="brand" href="/">
          <span>downloader</span>
        </Link>
      </div>

      <div class="sidebar-body">
        {#if sidebar}
          {@render sidebar()}
        {:else}
          <nav class="ds-nav" aria-label="Pages">
            <SlidingIndicator axis="y" variant="pill" key={path} />
            <Link class="ds-nav-item" href="/" aria-current={!isSettings ? "page" : undefined}>
              <Download size={15} aria-hidden="true" />
              <span class="ds-nav-label">Downloads</span>
            </Link>
            <Link class="ds-nav-item" href="/settings" aria-current={isSettings ? "page" : undefined}>
              <Settings size={15} aria-hidden="true" />
              <span class="ds-nav-label">Settings</span>
            </Link>
          </nav>
        {/if}
      </div>

      <div class="sidebar-foot">
        <Link
          class="ds-nav-item foot-link"
          href={isSettings ? "/" : "/settings"}
          aria-current={isSettings ? "page" : undefined}
        >
          {#if isSettings}
            <Download size={15} aria-hidden="true" />
            <span class="ds-nav-label">Downloads</span>
          {:else}
            <Settings size={15} aria-hidden="true" />
            <span class="ds-nav-label">Settings</span>
          {/if}
        </Link>
        <ThemeToggle />
      </div>
    </aside>

    <button
      type="button"
      class="scrim"
      aria-label="Close navigation"
      onclick={() => (mobileOpen = false)}
    ></button>

    <div class="main">
      <main class="panel">
        {#if headerless}
          <div class="floating-mobile-toggle">
            <Button
              data-variant="ghost"
              data-size="sm"
              class="mobile-toggle"
              aria-label="Toggle navigation"
              aria-expanded={mobileOpen}
              onclick={() => (mobileOpen = !mobileOpen)}
            >
              <PanelLeft size={16} aria-hidden="true" />
            </Button>
          </div>
        {:else}
          <header class="panel-header">
            <div class="header-left">
              <Button
                data-variant="ghost"
                data-size="sm"
                class="mobile-toggle"
                aria-label="Toggle navigation"
                aria-expanded={mobileOpen}
                onclick={() => (mobileOpen = !mobileOpen)}
              >
                <PanelLeft size={16} aria-hidden="true" />
              </Button>
              {#if title}
                <h1>{title}</h1>
              {/if}
            </div>
            {#if actions}
              <div class="panel-actions">{@render actions()}</div>
            {/if}
          </header>
        {/if}

        <div class={["panel-body", { flush, headerless }]}>
          {@render children()}
        </div>

        {#if footer}
          <footer class="panel-footer">{@render footer()}</footer>
        {/if}
      </main>
    </div>
  </div>
</Preferences>

<style>
  .shell {
    display: grid;
    grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
    height: 100svh;
    overflow: hidden;
    background: var(--paper);
  }

  .sidebar {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    padding: 10px 8px 10px 10px;
    background: var(--paper);
  }

  .brand-row {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 6px;
    height: 36px;
    margin-bottom: 6px;
    padding-inline: 2px;
  }

  .brand-row :global([data-slot="button"].logo-btn) {
    flex-shrink: 0;
    width: 34px;
    height: 34px;
    min-height: 0;
    padding: 0;
    border-radius: var(--radius-control);
    overflow: visible;
  }

  .sidebar :global(.brand) {
    display: inline-flex;
    align-items: center;
    color: var(--ink);
    font-size: var(--text-md);
    font-weight: 600;
    letter-spacing: -0.015em;
  }

  .sidebar-body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-color: color-mix(in oklab, var(--muted) 35%, transparent) transparent;
  }

  .sidebar-foot {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    margin-top: 8px;
    padding-top: 8px;
    border-top: 1px solid var(--line-faint);
  }

  .sidebar-foot :global(.foot-link) {
    flex: 1;
    min-width: 0;
  }

  .sidebar-foot :global([data-slot="button"].theme-toggle) {
    width: 30px;
    height: 30px;
    padding: 0;
    border-radius: var(--radius-row);
    color: var(--muted);
  }

  .sidebar-foot :global([data-slot="button"].theme-toggle:hover) {
    background: color-mix(in oklab, var(--tint) 75%, transparent);
    color: var(--ink);
  }

  .scrim {
    display: none;
  }

  .main {
    position: relative;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    padding: 8px 8px 8px 0;
  }

  .panel {
    position: relative;
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    border: 1px solid var(--line-faint);
    border-radius: var(--radius-window);
    background: var(--panel);
    overflow: hidden;
  }

  .floating-mobile-toggle {
    display: none;
  }

  .panel-header,
  .panel-footer {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: var(--space-3);
    padding-inline: var(--space-4);
  }

  .panel-header {
    min-height: 46px;
    padding-block: 6px;
    border-bottom: 1px solid var(--line-faint);
  }

  .header-left {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
  }

  .header-left:not(:has(h1)) {
    display: none;
  }

  .panel :global(.mobile-toggle) {
    display: none;
    width: 28px;
    height: 28px;
    padding: 0;
  }

  .panel-header h1 {
    font-size: var(--text-md);
    font-weight: 600;
    letter-spacing: -0.01em;
    white-space: nowrap;
  }

  .panel-actions {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: flex-end;
    gap: var(--space-2);
    min-width: 0;
  }

  .panel-body {
    position: relative;
    flex: 1;
    min-height: 0;
    padding: var(--space-4);
    overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-color: color-mix(in oklab, var(--muted) 35%, transparent) transparent;
  }

  .panel-body.flush {
    display: flex;
    flex-direction: column;
    padding: 0;
    overflow: hidden;
  }

  .panel-body.headerless {
    padding: 40px 36px 64px;
  }

  .panel-footer {
    justify-content: space-between;
    min-height: 34px;
    border-top: 1px solid var(--line-faint);
    color: var(--muted);
    font-size: var(--text-xs);
    font-variant-numeric: tabular-nums;
  }

  @media (max-width: 820px) {
    .shell {
      grid-template-columns: minmax(0, 1fr);
    }

    .sidebar {
      position: fixed;
      inset: 0 auto 0 0;
      z-index: 30;
      width: min(260px, 82vw);
      border-inline-end: 1px solid var(--line);
      box-shadow: var(--shadow-3);
      transform: translateX(-100%);
      transition: transform var(--dur-base) var(--ease-out);
    }

    .shell.mobile-open .sidebar {
      transform: translateX(0);
    }

    .shell.mobile-open .scrim {
      position: fixed;
      inset: 0;
      z-index: 20;
      display: block;
      padding: 0;
      border: 0;
      background: var(--backdrop);
      cursor: pointer;
    }

    .main {
      padding: 0;
    }

    .panel {
      border: 0;
      border-radius: 0;
    }

    .panel :global(.mobile-toggle) {
      display: inline-flex;
    }

    .header-left:not(:has(h1)) {
      display: flex;
    }

    .floating-mobile-toggle {
      display: flex;
      padding: 12px 16px 0;
    }

    .panel-body.headerless {
      padding: 16px 16px 40px;
    }

    .panel-header,
    .panel-footer {
      padding-inline: var(--space-3);
    }
  }
</style>
