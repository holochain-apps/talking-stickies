<script lang="ts">
  // What a link chip's tooltip shows: the item's full name and the tool it belongs to.
  export let name: string | undefined
  export let toolName: string | undefined
  export let toolIcon: string | undefined
  export let error: string | undefined
</script>

<div class="tip">
  {#if !name}
    <div>This item cannot be found. It may have been deleted, or its tool is not installed.</div>
  {:else}
    <div class="name">{name}</div>
    {#if toolName}
      <div class="tool">
        {#if toolIcon}<img src={toolIcon} alt="" />{/if}
        <span>{toolName}</span>
      </div>
    {/if}
    {#if error}
      <div class="error">Could not open it: {error}</div>
    {/if}
  {/if}
</div>

<style>
  .tip {
    max-width: 260px;
  }
  .name {
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .tool {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 4px;
    opacity: .85;
  }
  .tool img {
    width: 16px;
    height: 16px;
    border-radius: 3px;
  }
  .error {
    margin-top: 4px;
    color: #ffb4b4;
  }
</style>
