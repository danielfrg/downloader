<script lang="ts">
  import X from "@lucide/svelte/icons/x";
  import { Dialog, DialogBackdrop, DialogClose, DialogContent } from "@ui-sdk/svelte/dialog";
  import type { HandedOver } from "../lib/clicknload";
  import type { Package } from "../lib/types";
  import AddLinks from "./AddLinks.svelte";
  import ChooseFiles from "./ChooseFiles.svelte";
  import OpenContainer from "./OpenContainer.svelte";

  /** `ids` are the packages to choose files of, one after the other. Without any it asks for links. */
  let {
    open = $bindable(),
    ids = $bindable(),
    packages,
    handed,
  }: { open: boolean; ids: number[]; packages: Package[]; handed: HandedOver | null } = $props();

  let added = $state<Package[]>([]);

  // What was just added isn't in the page's list yet.
  const pkg = $derived(packages.find((p) => p.id === ids[0]) ?? added.find((p) => p.id === ids[0]));

  function next() {
    ids = ids.slice(1);
    if (ids.length === 0) open = false;
  }
</script>

<Dialog bind:open>
  <DialogBackdrop />
  <DialogContent class="link-dialog">
    {#if pkg?.state === "opening"}
      {#key pkg.id}<OpenContainer {pkg} />{/key}
    {:else if pkg}
      {#key pkg.id}<ChooseFiles {pkg} onclose={next} />{/key}
    {:else}
      <AddLinks
        {handed}
        onadded={(packages) => {
          added = packages;
          ids = packages.map((p) => p.id);
        }}
      />
    {/if}
    <DialogClose aria-label="Close"><X aria-hidden="true" /></DialogClose>
  </DialogContent>
</Dialog>

<style>
  :global(.link-dialog[data-slot="dialog-content"]) {
    width: min(44rem, calc(100% - 2rem));
  }

  :global(.link-dialog :is([data-slot="textarea"], [data-slot="input"])) {
    width: 100%;
    max-width: none;
  }
</style>
