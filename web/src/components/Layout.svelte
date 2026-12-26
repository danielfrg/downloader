<script lang="ts">
  import { Link } from "@inertiajs/svelte";
  import { Preferences } from "@ui-sdk/svelte/preferences";
  import type { Snippet } from "svelte";
  import { colorScheme, ThemeToggle } from "../design-system/custom/theme-toggle";

  let { children }: { children: Snippet } = $props();
</script>

<Preferences preferences={[colorScheme]}>
  <header>
    <Link href="/"><h1>bdownloader</h1></Link>
    <ThemeToggle />
  </header>
  <main>{@render children()}</main>
</Preferences>

<style>
  header,
  main {
    width: 100%;
    max-width: 1100px;
    margin-inline: auto;
    padding-inline: var(--space-4);
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-block: var(--space-4);
  }

  h1 {
    font-size: var(--text-lg);
    font-weight: 600;
  }

  main {
    padding-block: var(--space-4) var(--space-8);
  }
</style>
