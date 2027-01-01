<script lang="ts">
  import { onDestroy } from "svelte";
  import arrowImg from "../assets/logo/arrow.webp";
  import trayImg from "../assets/logo/tray.webp";

  let { size = 28, interactive = true }: { size?: number; interactive?: boolean } = $props();

  export function animate() {
    trigger(true);
  }

  // Live physics transforms (%)
  let arrowY = $state(0);
  let arrowScaleX = $state(1);
  let arrowScaleY = $state(1);
  let trayY = $state(0);
  let trayScaleX = $state(1);
  let trayScaleY = $state(1);

  let raf = 0;

  function trigger(force = false) {
    if (!force && !interactive) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    cancelAnimationFrame(raf);

    // Rigid-body plunge to exact top edge of tray (measured gap = 5.5%) + squash-and-stretch on contact
    const IMPACT_Y = 5.7;
    const GRAVITY = 2200;
    const SPRING_K = 320;
    const SPRING_C = 22;
    const SQUASH_K = 360;
    const SQUASH_C = 22;
    const TRAY_K = 340;
    const TRAY_C = 22;

    let phase: "fall" | "dwell" | "rebound" = "fall";
    let dwellLeft = 0;

    let y = arrowY;
    let vy = 75; // crisp downward impulse
    let sq = 0; // scaleY = 1 + sq
    let vsq = 0.5; // slight vertical stretch as it accelerates down

    let ty = trayY;
    let vty = 0;
    let tsq = 0;
    let vtsq = 0;

    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.025, Math.max(0.001, (now - last) / 1000));
      last = now;

      if (phase === "fall") {
        vy += GRAVITY * dt;
        y += vy * dt;
        sq += (0.06 - sq) * Math.min(1, dt * 18);
        if (y >= IMPACT_Y) {
          y = IMPACT_Y;
          vy = 0;
          // Squish right on top of the tray without penetrating into it
          sq = -0.28;
          vsq = -0.45;
          vty = 55;
          tsq = -0.11;
          vtsq = -0.25;
          phase = "dwell";
          dwellLeft = 0.065;
        }
      } else if (phase === "dwell") {
        dwellLeft -= dt;
        if (dwellLeft <= 0) {
          phase = "rebound";
          vy = -95; // crisp elastic rebound upward
          vsq = 3.0; // spring un-squish into brief stretch
        }
      } else {
        // Damped spring back to rest y = 0
        const ay = -SPRING_K * y - SPRING_C * vy;
        vy += ay * dt;
        y += vy * dt;

        const asq = -SQUASH_K * sq - SQUASH_C * vsq;
        vsq += asq * dt;
        sq += vsq * dt;
      }

      // Tray spring recoil & recovery
      const aty = -TRAY_K * ty - TRAY_C * vty;
      vty += aty * dt;
      ty += vty * dt;

      const atsq = -TRAY_K * tsq - TRAY_C * vtsq;
      vtsq += atsq * dt;
      tsq += vtsq * dt;

      const sy = Math.max(0.62, 1 + sq);
      const sx = 1 / Math.sqrt(sy); // volume-preserving squash & stretch
      const tsy = Math.max(0.8, 1 + tsq);
      const tsx = 1 / Math.sqrt(tsy);

      arrowY = y;
      arrowScaleX = sx;
      arrowScaleY = sy;
      trayY = ty;
      trayScaleX = tsx;
      trayScaleY = tsy;

      const settled =
        phase === "rebound" &&
        Math.abs(y) < 0.08 &&
        Math.abs(vy) < 0.8 &&
        Math.abs(sq) < 0.004 &&
        Math.abs(vsq) < 0.04 &&
        Math.abs(ty) < 0.05 &&
        Math.abs(tsq) < 0.004;

      if (settled) {
        arrowY = 0;
        arrowScaleX = 1;
        arrowScaleY = 1;
        trayY = 0;
        trayScaleX = 1;
        trayScaleY = 1;
        raf = 0;
        return;
      }

      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
  }

  onDestroy(() => cancelAnimationFrame(raf));
</script>

{#snippet layers()}
  <img
    class="layer tray"
    src={trayImg}
    alt=""
    draggable="false"
    style:transform={`translateY(${trayY.toFixed(2)}%) scale(${trayScaleX.toFixed(4)}, ${trayScaleY.toFixed(4)})`}
  />
  <img
    class="layer arrow"
    src={arrowImg}
    alt=""
    draggable="false"
    style:transform={`translateY(${arrowY.toFixed(2)}%) scale(${arrowScaleX.toFixed(4)}, ${arrowScaleY.toFixed(4)})`}
  />
{/snippet}

{#if interactive}
  <button
    type="button"
    class="dl-logo interactive"
    style:width={`${size}px`}
    style:height={`${size}px`}
    aria-label="Animate downloader logo"
    onclick={(e) => {
      e.stopPropagation();
      trigger();
    }}
  >
    {@render layers()}
  </button>
{:else}
  <span class="dl-logo" style:width={`${size}px`} style:height={`${size}px`} aria-hidden="true">
    {@render layers()}
  </span>
{/if}

<style>
  .dl-logo,
  .dl-logo:hover,
  .dl-logo:active {
    position: relative;
    display: inline-block;
    flex-shrink: 0;
    min-height: 0;
    padding: 0;
    border: 0;
    border-radius: 0;
    box-shadow: none;
    background: transparent;
    overflow: visible;
    user-select: none;
  }

  .dl-logo.interactive {
    cursor: pointer;
  }

  .layer {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
    pointer-events: none;
    will-change: transform;
  }

  .tray {
    transform-origin: 50% 76%;
  }

  .arrow {
    transform-origin: 50% 65.25%;
  }
</style>
