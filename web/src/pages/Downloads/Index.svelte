<script lang="ts">
  import Layout from "../../components/Layout.svelte";
  import type { AppStatus } from "../../lib/types";

  let { status }: { status: AppStatus } = $props();
</script>

<Layout>
  <section data-slot="card">
    <div data-slot="stack">
      <h2>{status.message}</h2>
      <p data-slot="hint">{status.name} {status.version}. There is nothing to download yet.</p>
    </div>
  </section>
</Layout>

<style>
  h2 {
    font-size: var(--text-lg);
    font-weight: 600;
  }
</style>
