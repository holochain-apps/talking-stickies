<script lang="ts">
    import { getContext } from "svelte";
    import { encodeHashToBase64, type EntryHash } from '@holochain/client';
    import SvgIcon from './SvgIcon.svelte';
    import '@shoelace-style/shoelace/dist/components/select/select.js';
    import '@shoelace-style/shoelace/dist/components/option/option.js';
    import '@shoelace-style/shoelace/dist/components/input/input.js';
    import '@shoelace-style/shoelace/dist/components/icon/icon.js';
    import '@shoelace-style/shoelace/dist/components/menu/menu.js';
    import '@shoelace-style/shoelace/dist/components/menu-item/menu-item.js';
    import '@shoelace-style/shoelace/dist/components/menu-label/menu-label.js';
    import type { Uuid } from "./board";
    import type { TalkingStickiesStore } from "./store";
    import { toPromise } from "@holochain-open-dev/stores";
    import type { BoardState, BoardStateData } from "./board";
    import type { BoardAndLatestState } from "./boardList";
    import { searchBoards, stickyGroupName } from "./boardSearch";

    type FoundSticky = {
        hash: EntryHash,
        state: BoardState,
        sticky: Uuid,
        text: string,
    }
    let foundStickies: Array<FoundSticky> = []
    let foundBoards: Array<BoardStateData> = []
    $: foundStickies
    $: foundBoards
    const { getStore } :any = getContext('store');

    const store:TalkingStickiesStore = getStore();
    $: activeHashB64 = store.boardList.activeBoardHashB64;

    const selectBoard = async (hash: EntryHash) => {
        await store.boardList.setActiveBoard(hash)
    }

    const doSearch = async (text:string) => {
        showSearchResults = true
        const all = await toPromise(store.boardList.allBoards) as ReadonlyMap<EntryHash, BoardAndLatestState>
        const boards: Array<[EntryHash, BoardState]> = Array.from(all.entries()).map(([hash, b]) => [hash, b.latestState])
        const results = searchBoards(boards, text, 0)
        foundBoards = results
            .filter((r) => r.inTitle || r.inDescription || r.inGroup)
            .map((r) => ({hash: r.hash, state: r.state}))
        foundStickies = results.flatMap((r) =>
            r.stickies.map((s) => ({hash: r.hash, state: r.state, sticky: s.sticky, text: s.text})))
    }
    const clearSearch = () => {
        searchInput.value = ""
        showSearchResults = false
    }

    const getStickyGroup = stickyGroupName

    let searchInput
    let showSearchResults = false

</script>

<div class="search">

<div style="position:relative; margin-left:10px;">
    <sl-input
        bind:this={searchInput}
        placeholder="Search"
        pill
        on:sl-input={async (e)=>doSearch(e.target.value)}
        on:sl-focus={async (e)=>doSearch(e.target.value)}
    >
    <span slot="prefix"style="margin-left:10px;"><SvgIcon icon=faSearch /></span>
    </sl-input>
    {#if showSearchResults && (foundBoards.length>0 || foundStickies.length>0)}
    <sl-menu class="search-results"
    >
        {#if foundStickies.length>0}
            <sl-menu-label>Stickies</sl-menu-label>
            {#each foundStickies as found}
                {@const stickyGroup = getStickyGroup(found.state, found.sticky)}
                <sl-menu-item
                    on:mousedown={(e)=>{
                        if (encodeHashToBase64(found.hash) != $activeHashB64) {
                            selectBoard(found.hash)
                        }
                        //store.boardList.setActiveSticky(found.card)
                        clearSearch()
                    }}
                >
                <div style="margin-left:10px;display:flex;flex-direction: column;">
                    <span>{found.text} {stickyGroup ? `in ${stickyGroup}` : ''}</span>
                    <span style="font-size:70%;color:gray;line-heigth:50%;">Board: {found.state.name}</span>
                </div>
                </sl-menu-item>
            {/each}
        {/if}
        {#if foundBoards.length>0}
            {#if foundStickies.length> 0}<sl-divider></sl-divider>{/if}
            <sl-menu-label>Boards</sl-menu-label>
            {#each foundBoards as found}
                <sl-menu-item
                    on:mousedown={(e)=>{
                        if (encodeHashToBase64(found.hash) != $activeHashB64) {
                            selectBoard(found.hash)
                        }
                        clearSearch()
                    }}
                >
                <div style="margin-left:10px;">
                    {found.state.name} 
                </div>
                </sl-menu-item>
            {/each}
        {/if}
    </sl-menu>
    {/if}
</div>

</div>
<style>
.search {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
}
.search-results {
    position: absolute;
    z-index: 10;
    box-shadow: 0px 0px 20px rgba(0, 0, 0, .15);
}
sl-input::part(base) {
    color: rgba(95, 90, 83, 1.0);
    background-color: rgba(215, 203, 193, .1);
    border: none;
    border-radius: 5px;
    background-color: transparent;
}

sl-input::part(input) {
    color: rgba(95, 90, 83, 1.0);
    font-family: "Figtree", sans-serif;
}
</style>