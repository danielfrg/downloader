<script lang="ts">
  import Check from "@lucide/svelte/icons/check";
  import Minus from "@lucide/svelte/icons/minus";
  import { Checkbox, CheckboxIndicator, type CheckedState } from "@ui-sdk/svelte/checkbox";

  let {
    checked,
    label,
    disabled = false,
    onchange,
  }: { checked: CheckedState; label?: string; disabled?: boolean; onchange: (checked: boolean) => void } = $props();
</script>

<Checkbox bind:checked={() => checked, (next) => onchange(next === true)} aria-label={label} {disabled}>
  <CheckboxIndicator>
    {#if checked === "indeterminate"}<Minus aria-hidden="true" />{:else}<Check aria-hidden="true" />{/if}
  </CheckboxIndicator>
</Checkbox>
