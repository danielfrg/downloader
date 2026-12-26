<script lang="ts">
  import ExternalLink from "@lucide/svelte/icons/external-link";
  import { Button } from "@ui-sdk/svelte/button";
  import { DialogDescription, DialogTitle } from "@ui-sdk/svelte/dialog";
  import { Label } from "@ui-sdk/svelte/label";
  import { Textarea } from "@ui-sdk/svelte/textarea";
  import { giveLinks } from "../lib/api";
  import type { Package } from "../lib/types";

  /** A container that waits for someone to open its page. */
  let { pkg }: { pkg: Package } = $props();

  let text = $state("");
  let error = $state("");

  const links = $derived(text.split(/\s+/).filter(Boolean));

  async function give() {
    if (links.length === 0) return;
    error = "";
    try {
      await giveLinks(pkg.id, links, "");
    } catch (e) {
      error = (e as Error).message;
    }
  }
</script>

<div data-slot="stack">
  <DialogTitle>{pkg.folder || pkg.name || "Open the page"}</DialogTitle>
  <DialogDescription>
    Solve the captcha there, pick Mega if there are several mirrors, and press "Send to bdownloader". That button needs
    the <a href="/clicknload.user.js" target="_blank">browser script</a>.
  </DialogDescription>
</div>
<div>
  <Button data-variant="solid">
    {#snippet render({ props })}
      <a {...props} href={pkg.link} target="_blank" rel="noopener noreferrer">
        Open page <ExternalLink size={16} aria-hidden="true" />
      </a>
    {/snippet}
  </Button>
</div>
<div class="paste">
  <Label for="container-links">Or paste the links from the page</Label>
  <Textarea
    id="container-links"
    rows={3}
    aria-invalid={error ? "true" : undefined}
    placeholder="https://mega.nz/file/…"
    bind:value={text}
  />
</div>
{#if error}<p role="alert">{error}</p>{/if}
<div class="actions">
  <Button data-variant="ghost" disabled={links.length === 0} onclick={give}>Show files</Button>
</div>

<style>
  a:not([data-slot]) {
    color: inherit;
    text-decoration: underline;
  }

  .paste {
    display: grid;
    gap: var(--space-2);
  }

  p {
    color: var(--danger);
    overflow-wrap: anywhere;
  }

  .actions {
    display: flex;
    justify-content: flex-end;
  }
</style>
