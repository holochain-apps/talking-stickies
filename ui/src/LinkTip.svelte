<script lang="ts">
  // What a link chip's tooltip shows, on one line: the item's full name and the tool it belongs to.
  export let name: string | undefined
  export let toolName: string | undefined
  export let toolIcon: string | undefined
  export let error: string | undefined
</script>

<div class="tip">
  {#if !name}
    <span>This item cannot be found. It may have been deleted, or its tool is not installed.</span>
  {:else}
    <span class="name">{name}</span>
    {#if toolName}
      <span class="tool">
        {#if toolIcon}<img src={toolIcon} alt="" />{/if}{toolName}
      </span>
    {/if}
    {#if error}
      <span class="error">Could not open it: {error}</span>
    {/if}
  {/if}
</div>

<style>
  .tip, .tip span {
    color: #fff;
  }
  .tip {
    max-width: 320px;
  }
  .name {
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .tool {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin-left: 8px;
    padding-left: 8px;
    border-left: 1px solid rgba(255, 255, 255, .35);
    vertical-align: middle;
  }
  .tip .tool {
    color: rgba(255, 255, 255, .8);
  }
  .tool img {
    width: 14px;
    height: 14px;
    border-radius: 3px;
  }
  .tip .error {
    display: block;
    margin-top: 4px;
    color: #ffb4b4;
  }
</style>
