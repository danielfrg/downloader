<script lang="ts">
  import { StatusBadge } from "../design-system/custom/status-badge";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../design-system/custom/table";
  import { bytes, duration } from "../lib/format";
  import { describe, type Row } from "../lib/status";
  import ProgressBar from "./ProgressBar.svelte";

  let {
    rows,
    selected,
    onselect,
    onopen,
  }: { rows: Row[]; selected: number | null; onselect: (id: number) => void; onopen: (id: number) => void } = $props();
</script>

<div class="packages">
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Name</TableHead>
        <TableHead align="end" class="size">Size</TableHead>
        <TableHead class="progress">Progress</TableHead>
        <TableHead class="status">Status</TableHead>
        <TableHead align="end" class="files">Files</TableHead>
        <TableHead align="end" class="speed">Speed</TableHead>
        <TableHead align="end" class="left">Time left</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {#each rows as row (row.pkg.id)}
        <TableRow
          data-state={row.pkg.id === selected ? "selected" : undefined}
          onclick={() => onselect(row.pkg.id)}
          ondblclick={() => onopen(row.pkg.id)}
        >
          <TableCell>
            <button data-slot="package-name" type="button" aria-pressed={row.pkg.id === selected} title={row.name}>
              {row.name}
            </button>
          </TableCell>
          <TableCell align="end">{row.chosen > 0 ? (row.size === 0 && row.status !== "finished" ? "—" : bytes(row.size)) : ""}</TableCell>
          <TableCell>
            {#if row.chosen > 0}<ProgressBar done={row.done} size={row.size} label={row.name} active={row.status === "downloading"} finished={row.status === "finished"} />{/if}
          </TableCell>
          <TableCell>
            {#if row.status === "choosing" || row.status === "opening"}
              <button data-slot="choose" type="button" onclick={() => onopen(row.pkg.id)}>
                <StatusBadge tone={describe(row.status).tone}>{describe(row.status).label}</StatusBadge>
              </button>
            {:else}
              <StatusBadge tone={describe(row.status).tone}>{describe(row.status).label}</StatusBadge>
            {/if}
          </TableCell>
          <TableCell align="end">{row.chosen > 0 ? `${row.finished}/${row.chosen}` : ""}</TableCell>
          <TableCell align="end">{row.speed > 0 ? `${bytes(row.speed)}/s` : ""}</TableCell>
          <TableCell align="end">{row.speed > 0 && row.size > 0 && row.done < row.size ? duration((row.size - row.done) / row.speed) : ""}</TableCell>
        </TableRow>
      {/each}
    </TableBody>
  </Table>
</div>

<style>
  .packages :global([data-slot="table"]) {
    table-layout: fixed;
  }

  .packages :global([data-slot="table-row"]) {
    cursor: default;
  }

  .packages :global(:is([data-slot="table-head"], [data-slot="table-cell"])) {
    height: 34px;
    padding-block: var(--space-1);
  }

  .packages :global([data-slot="table-head"]) {
    position: sticky;
    top: 0;
    z-index: 1;
    background: var(--surface-1);
    box-shadow: inset 0 -1px var(--line-faint);
  }

  .packages :global([data-slot="table-container"]) {
    overflow: visible;
  }

  .packages :global(:is(.size, .speed, .left)) {
    width: 96px;
  }

  .packages :global(.progress) {
    width: 190px;
  }

  .packages :global(.status) {
    width: 156px;
  }

  .packages :global(.files) {
    width: 64px;
  }

  button {
    max-width: 100%;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }

  [data-slot="package-name"] {
    display: block;
    width: 100%;
    overflow: hidden;
    cursor: default;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* On a phone: name, progress and status. */
  @media (max-width: 800px) {
    .packages :global(:is([data-slot="table-head"], [data-slot="table-cell"]):is(:nth-child(2), :nth-child(n + 5))) {
      display: none;
    }

    .packages :global(.progress) {
      width: 28%;
    }

    .packages :global(.status) {
      width: 152px;
    }
  }
</style>
