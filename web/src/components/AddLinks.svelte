<script lang="ts">
  import { untrack } from "svelte";
  import { Button } from "@ui-sdk/svelte/button";
  import { DialogDescription, DialogTitle } from "@ui-sdk/svelte/dialog";
  import { Input } from "@ui-sdk/svelte/input";
  import { Label } from "@ui-sdk/svelte/label";
  import { Textarea } from "@ui-sdk/svelte/textarea";
  import { addLinks, giveLinks } from "../lib/api";
  import { containerId, type HandedOver } from "../lib/clicknload";
  import { toFolder, whileTyping } from "../lib/folder";
  import type { Package } from "../lib/types";

  let { handed, onadded }: { handed: HandedOver | null; onadded: (packages: Package[]) => void } = $props();

  // Only to begin with.
  let text = $state(untrack(() => handed?.container || (handed?.links.join("\n") ?? "")));
  let folder = $state(untrack(() => toFolder(handed?.name ?? "")));
  let error = $state("");

  const links = $derived(text.split(/\s+/).filter(Boolean));

  async function add() {
    if (links.length === 0) return;
    error = "";
    try {
      const packages = await addLinks(links, toFolder(folder));
      if (handed?.container) {
        const id = containerId(handed.container);
        const container = packages.find((p) => containerId(p.link) === id);
        if (container) await giveLinks(container.id, handed.links, handed.name);
      }
      onadded(packages);
    } catch (e) {
      error = (e as Error).message;
    }
  }

  function onnamekeydown(event: KeyboardEvent) {
    if (event.key === "Enter" && !event.isComposing) void add();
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
  <DialogDescription>
    Links to Mega, Pixeldrain, Gofile, MediaFire, Archive.org, Dropbox, FuckingFast, 1fichier, Google Drive, Filecrypt
    containers, or direct HTTP files — one or many. You choose the files next.
  </DialogDescription>
</div>
<Textarea
  rows={4}
  aria-label="Links"
  aria-invalid={error ? "true" : undefined}
  placeholder="https://mega.nz/folder/… or https://example.com/file.zip"
  bind:value={text}
  {onkeydown}
/>
<div data-slot="stack">
  <Label for="folder">Name</Label>
  <Input
    id="folder"
    autocomplete="off"
    autocapitalize="none"
    spellcheck={false}
    maxlength={100}
    placeholder="my-show"
    aria-describedby="folder-help"
    bind:value={() => folder, (value) => (folder = whileTyping(String(value ?? "")))}
    onkeydown={onnamekeydown}
  />
  <small id="folder-help">
    Optional. The files go in a folder called this: lowercase letters, numbers and dashes. Without it, the folder uses
    the name from the site.
  </small>
</div>
{#if error}<p role="alert">{error}</p>{/if}
<div class="actions">
  <Button data-variant="solid" disabled={links.length === 0} onclick={add}>Show files</Button>
</div>

<style>
  small {
    color: var(--muted);
    font-size: var(--text-xs);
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
