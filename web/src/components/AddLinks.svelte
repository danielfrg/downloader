<script lang="ts">
  import { Button } from "@ui-sdk/svelte/button";
  import { DialogDescription, DialogTitle } from "@ui-sdk/svelte/dialog";
  import { Textarea } from "@ui-sdk/svelte/textarea";
  import { addLinks } from "../lib/api";
  import type { Package } from "../lib/types";

  let { onadded }: { onadded: (packages: Package[]) => void } = $props();

  let text = $state("");
  let error = $state("");

  const links = $derived(text.split(/\s+/).filter(Boolean));

  async function add() {
    if (links.length === 0) return;
    error = "";
    try {
      onadded(await addLinks(links));
    } catch (e) {
      error = (e as Error).message;
    }
  }

  function onkeydown(event: KeyboardEvent) {
    // A link has no line breaks, so Enter goes on and Shift+Enter starts another line.
    if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    void add();
  }
</script>

<div data-slot="stack">
  <DialogTitle>Add links</DialogTitle>
  <DialogDescription>To files or folders on Mega, one or many. You choose the files next.</DialogDescription>
</div>
<Textarea
  rows={4}
  aria-label="Links"
  aria-invalid={error ? "true" : undefined}
  placeholder="https://mega.nz/folder/…"
  bind:value={text}
  {onkeydown}
/>
{#if error}<p role="alert">{error}</p>{/if}
<div class="actions">
  <Button data-variant="solid" disabled={links.length === 0} onclick={add}>Show files</Button>
</div>

<style>
  p {
    color: var(--danger);
    overflow-wrap: anywhere;
  }

  .actions {
    display: flex;
    justify-content: flex-end;
  }
</style>
