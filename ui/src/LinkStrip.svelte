<script context="module" lang="ts">
  import type { AssetLocationAndInfo } from "@theweave/api";

  // Asset info by WAL URL, shared by every strip so chips do not refetch on each render.
  type LinkInfo = AssetLocationAndInfo & { toolName?: string, toolIcon?: string }
  const infoCache = new Map<string, Promise<LinkInfo | undefined>>()
</script>

<script lang="ts">
  import { getContext, onDestroy } from "svelte";
  import { weaveUrlFromWal, weaveUrlToWAL } from "@theweave/api";
  import type { TalkingStickiesStore } from "./store";
  import type { WALUrl } from "./util";
  import { addLink, removeLink, restoreLink } from "./links";
  import SvgIcon from "./SvgIcon.svelte";
  import LinkTip from "./LinkTip.svelte";
  import "@shoelace-style/shoelace/dist/components/tooltip/tooltip.js";

  const { getStore }: any = getContext("store");
  const store: TalkingStickiesStore = getStore();

  /** The links to show. */
  export let links: Array<WALUrl> = []
  /** Links that Moss manages, shown read-only after a divider. */
  export let boundTo: Array<WALUrl> = []
  /** Called with the new list when the user adds, removes or restores a link. Leave out for a read-only strip. */
  export let onChange: ((links: Array<WALUrl>) => void) | undefined = undefined
  /** How many chips to show before the rest go into a "+N" popover. */
  export let maxVisible = Infinity
  export let size: "small" | "medium" = "medium"
  /** What the links are on, for wording such as "Remove from board". */
  export let place = "board"
  /** Where the add button sits. New assets go at the end of the list either way, so
   *  "start" puts them furthest from the button and "end" right next to it. */
  export let addAt: "start" | "end" = "start"
  /** Set when the strip fills a wide space, as in the sticky editor. The empty tray then keeps
   *  its width and the divider after the add button, instead of shrinking to a round button. */
  export let wide = false

  let highlighted: WALUrl | undefined
  let unavailable: { [url: string]: string } = {}
  let removed: { url: WALUrl, index: number } | undefined
  let removedTimer: ReturnType<typeof setTimeout> | undefined
  let showAll = false
  let stripElem: HTMLElement

  $: visible = links.slice(0, maxVisible)
  $: hiddenCount = links.length - visible.length

  const infoOf = (url: WALUrl) => {
    let info = infoCache.get(url)
    if (!info) {
      info = (async () => {
        const location = await store.weaveClient.assets.assetInfo(weaveUrlToWAL(url))
        if (!location) return undefined
        const tool = await store.weaveClient.appletInfo(location.appletHash).catch(() => undefined)
        return { ...location, toolName: tool?.appletName, toolIcon: tool?.appletIcon }
      })().catch(() => undefined)
      infoCache.set(url, info)
    }
    return info
  }

  const open = async (url: WALUrl) => {
    showAll = false
    try {
      await store.weaveClient.openAsset(weaveUrlToWAL(url))
    } catch (e) {
      unavailable = { ...unavailable, [url]: `${e}` }
    }
  }

  const add = async () => {
    const wal = await store.weaveClient.assets.userSelectAsset()
    if (!wal) return
    const url = weaveUrlFromWal(wal)
    const next = addLink(links, url)
    if (next === links) {
      highlighted = url
      setTimeout(() => { if (highlighted === url) highlighted = undefined }, 1500)
      return
    }
    onChange?.(next)
  }

  const remove = (url: WALUrl) => {
    const index = links.indexOf(url)
    if (index < 0) return
    onChange?.(removeLink(links, index))
    removed = { url, index }
    clearTimeout(removedTimer)
    removedTimer = setTimeout(() => { removed = undefined }, 6000)
  }

  const undo = () => {
    if (!removed) return
    onChange?.(restoreLink(links, removed.url, removed.index))
    removed = undefined
    clearTimeout(removedTimer)
  }

  const clickOutside = (e: MouseEvent) => {
    if (showAll && stripElem && !e.composedPath().includes(stripElem)) showAll = false
  }

  onDestroy(() => clearTimeout(removedTimer))
</script>

<svelte:window on:click={clickOutside} />

<div class="strip {size}" class:tray={!!onChange} class:wrap={wide} class:empty={!wide && links.length == 0 && boundTo.length == 0} bind:this={stripElem}>
  {#if onChange && addAt == "start"}
    <button class="chip add {addAt}" title="Add asset" aria-label="Add asset" on:click|stopPropagation={add}>
      <SvgIcon icon="addAsset" size={size == "small" ? "16px" : "20px"} />
    </button>
  {/if}
  {#each [{ urls: visible, editable: !!onChange, bound: false }, { urls: boundTo, editable: false, bound: true }] as group}
    {#if group.bound && boundTo.length > 0}
      <span class="divider" title="Bound to by Moss">Bound to</span>
    {/if}
    {#each group.urls as url}
      {#await infoOf(url)}
        <span class="chip loading">…</span>
      {:then info}
        <sl-tooltip hoist placement="bottom">
        <div slot="content"><LinkTip name={info?.assetInfo.name} toolName={info?.toolName} toolIcon={info?.toolIcon} error={unavailable[url]} /></div>
        <span class="chip" class:bound={group.bound} class:highlighted={highlighted === url}
          class:unavailable={!info || unavailable[url]}>
          <button class="open" on:click|stopPropagation={() => open(url)} disabled={!info}>
            {#if info}
              <img class="icon" src={info.assetInfo.icon_src} alt="" />
              <span class="name">{info.assetInfo.name}</span>
            {:else}
              <span class="name">Unavailable</span>
            {/if}
          </button>
          {#if group.editable}
            <button class="remove" title="Remove from {place}" aria-label="Remove from {place}"
              on:click|stopPropagation={() => remove(url)}>×</button>
          {/if}
        </span>
        </sl-tooltip>
      {/await}
    {/each}
    {#if !group.bound && hiddenCount > 0}
      <button class="chip more" title="Show all assets" on:click|stopPropagation={() => showAll = !showAll}>+{hiddenCount}</button>
    {/if}
  {/each}

  {#if onChange && addAt == "end"}
    <button class="chip add {addAt}" title="Add asset" aria-label="Add asset" on:click|stopPropagation={add}>
      <SvgIcon icon="addAsset" size={size == "small" ? "16px" : "20px"} />
    </button>
  {/if}

  {#if showAll}
    <div class="popover">
      {#each links as url}
        {#await infoOf(url) then info}
          <sl-tooltip hoist placement="right">
          <div slot="content"><LinkTip name={info?.assetInfo.name} toolName={info?.toolName} toolIcon={info?.toolIcon} error={unavailable[url]} /></div>
          <div class="row" class:unavailable={!info}>
            <button class="open" on:click|stopPropagation={() => open(url)} disabled={!info}>
              {#if info}<img class="icon" src={info.assetInfo.icon_src} alt="" />{/if}
              <span class="name">{info ? info.assetInfo.name : "Unavailable"}</span>
            </button>
            {#if onChange}
              <button class="remove" title="Remove from {place}" aria-label="Remove from {place}"
                on:click|stopPropagation={() => remove(url)}>×</button>
            {/if}
          </div>
          </sl-tooltip>
        {/await}
      {/each}
    </div>
  {/if}

  {#if removed}
    <div class="toast">Removed from {place} <button on:click|stopPropagation={undo}>Undo</button></div>
  {/if}
</div>

<style>
  .strip {
    position: relative;
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: 4px;
    min-width: 0;
    flex: 0 1 auto;
  }
  /* On one line, chips shorten their names as space runs out, down to just the icon. */
  .strip:not(.wrap) .chip:not(.add):not(.more) {
    flex-shrink: 1;
    min-width: 30px;
  }
  .strip:not(.wrap) .chip.add, .strip:not(.wrap) .chip.more {
    flex-shrink: 0;
  }
  .strip.wrap {
    flex-wrap: wrap;
  }
  /* The tooltip wrapper must not take part in the layout, so the chip inside it can shrink. */
  .strip :global(sl-tooltip) {
    display: contents;
  }
  /* An editable strip is one tray: the add button is its cap, and the assets it added sit inside. */
  .strip.tray {
    box-sizing: border-box;
    min-height: 30px;
    padding: 2px;
    gap: 3px;
    border: 1px solid rgba(86, 94, 109, .2);
    border-radius: 15px;
    background: rgba(255, 255, 255, .8);
  }
  .small.tray {
    min-height: 24px;
    border-radius: 12px;
  }
  .tray .chip {
    height: 24px;
    border-color: transparent;
    border-radius: 12px;
    background: rgba(86, 94, 109, .08);
  }
  .small.tray .chip {
    height: 18px;
    border-radius: 9px;
  }
  .tray .chip.bound, .tray .chip.unavailable {
    border-color: rgba(86, 94, 109, .3);
    background: transparent;
  }
  .tray .chip.add {
    width: 30px;
    background: transparent;
    border-radius: 0;
  }
  .small.tray .chip.add {
    width: 24px;
  }
  .tray .chip.add.start {
    border-right: 1px solid rgba(86, 94, 109, .2);
    padding-right: 2px;
  }
  .tray .chip.add.end {
    border-left: 1px solid rgba(86, 94, 109, .2);
    padding-left: 2px;
  }
  /* With nothing in it the tray is just the add button, a circle like the pocket button. */
  .tray.empty {
    padding: 0;
  }
  .tray.empty .chip.add {
    width: 28px;
    height: 28px;
    padding: 0;
    border: none;
    border-radius: 50%;
  }
  .small.tray.empty .chip.add {
    width: 22px;
    height: 22px;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    max-width: 180px;
    height: 30px;
    border: 1px solid rgba(86, 94, 109, .2);
    border-radius: 15px;
    background: rgba(255, 255, 255, .8);
    font-size: 13px;
    color: #333;
    overflow: hidden;
  }
  .small .chip {
    height: 22px;
    border-radius: 11px;
    font-size: 11px;
    max-width: 150px;
  }
  .chip.bound {
    border-style: dashed;
    background: transparent;
  }
  .chip.highlighted {
    animation: flash 1.5s ease;
  }
  @keyframes flash {
    0%, 60% { box-shadow: 0 0 0 3px rgba(255, 180, 0, .7); }
    100% { box-shadow: none; }
  }
  .chip.unavailable {
    color: #999;
    border-style: dashed;
  }
  .chip.loading {
    padding: 0 8px;
    color: #999;
  }
  button {
    font: inherit;
    color: inherit;
    background: none;
    border: none;
    cursor: pointer;
  }
  button:disabled {
    cursor: default;
  }
  .open {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
    height: 100%;
    padding: 0 8px;
  }
  .name {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .icon {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
  }
  .remove {
    width: 0;
    padding: 0;
    overflow: hidden;
    color: #777;
    font-size: 14px;
    line-height: 1;
  }
  .chip:hover .remove, .chip:focus-within .remove, .row .remove {
    width: auto;
    padding: 0 6px 0 0;
  }
  .remove:hover {
    color: #c00;
  }
  .more {
    padding: 0 10px;
  }
  .add {
    justify-content: center;
    width: 30px;
    padding: 0;
    opacity: .8;
  }
  .small .add {
    width: 22px;
  }
  .add :global(.icon) {
    display: flex;
  }
  .add:hover, .more:hover, .open:not(:disabled):hover {
    background: rgba(0, 0, 0, .05);
  }
  .add:hover {
    opacity: 1;
  }
  .divider {
    margin: 0 2px 0 6px;
    font-size: 11px;
    color: #888;
  }
  .popover, .toast {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    z-index: 20;
    background: white;
    border-radius: 8px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, .15);
  }
  .popover {
    min-width: 220px;
    max-height: 300px;
    overflow-y: auto;
    padding: 4px;
  }
  .row {
    display: flex;
    align-items: center;
    height: 28px;
    border-radius: 6px;
  }
  .row:hover {
    background: rgba(0, 0, 0, .05);
  }
  .row .open {
    flex: 1;
    justify-content: flex-start;
  }
  .row.unavailable {
    color: #999;
  }
  .toast {
    padding: 6px 10px;
    font-size: 12px;
    white-space: nowrap;
  }
  .toast button {
    margin-left: 6px;
    font-weight: bold;
    color: #2a6ad3;
  }
</style>
