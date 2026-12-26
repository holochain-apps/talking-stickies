<script lang="ts">
    import '@shoelace-style/shoelace/dist/components/dialog/dialog.js';
    import { getContext } from 'svelte';
    import type { TalkingStickiesStore } from './store';
    import SvgIcon from './SvgIcon.svelte';
    import TSLogoIcon from './icons/TSLogoIcon.svelte';
    import {asyncDerived, toPromise} from '@holochain-open-dev/stores'
    import type { Board, BoardEphemeralState, BoardState } from './board';
    import { BoardType } from './boardList';
    import { DocumentStore, WorkspaceStore } from '@holochain-syn/core';
    import { encodeHashToBase64 } from '@holochain/client';
    import { deserializeExport, exportBoards } from './export';
    import { APP_VERSION, DNA_VERSION } from './util';

    let dialog
    const { getStore } :any = getContext('store');

    const store:TalkingStickiesStore = getStore();

    const createBoardFrom = async (oldBoard: BoardState) => {
        const board = await store.boardList.cloneBoard(oldBoard)
        store.setActiveBoard(board.hash)
    }

    let fileinput;
	const onFileSelected = (e)=>{
        let file = e.target.files[0];
        let reader = new FileReader();

        reader.addEventListener("load", async () => {
            const importedBoardStates = deserializeExport(reader.result as string)
            if ( importedBoardStates.length > 0) {
                const boards:Array<Board> = []
                for (const b of importedBoardStates) {
                    boards.push(await store.boardList.makeBoard(b))
                }
                if (importedBoardStates.length == 1) {
                    store.setActiveBoard(boards[0].hash)
                }
            }
            importing = false
        }, false);
        importing = true
        reader.readAsText(file);
    };
    export const open = ()=>{dialog.show()}

    const exportAllBoards = async () => {
        const boardStates = []
        exporting = true

        const hashes = await toPromise(asyncDerived(store.synStore.documentsByTag.get(BoardType.active),x=>Array.from(x.keys())))
        const docs = hashes.map(hash=>new DocumentStore<BoardState, BoardEphemeralState>(store.synStore, hash))
        for (const docStore of docs) {
            try {
                const workspaces = await toPromise(docStore.allWorkspaces)
                const workspaceStore = new WorkspaceStore(docStore, Array.from(workspaces.keys())[0])
                boardStates.push(await toPromise(workspaceStore.latestSnapshot))
            } catch(e) {
                console.log("Error getting snapshot for ", encodeHashToBase64(docStore.documentHash), e)
            }
        }
        exportBoards(boardStates)
        exporting = false
    }

    let importing = false
    let exporting = false

    $: allBoards = store.boardList.allBoards

</script>


<sl-dialog bind:this={dialog} style="--width: calc(31rem + 50px)">
    <div slot="label" class="title">
        <TSLogoIcon />
        <span class="version">UI {APP_VERSION} (DNA v{DNA_VERSION})</span>
    </div>
    <div class="about">
        <p>TalkingStickies! is a demonstration Holochain app built by the Holochain Foundation.</p>
        <p> <b>Developers:</b>
            Check out this hApp's source-code in our <a href="https://github.com/holochain-apps/talking-stickies" target="_blank">github repo</a>.
            This project's real-time syncronization is powered by the <a href="https://github.com/holochain/syn" target="_blank">Syn library</a>,
            which makes it really easy to build this kind of real-time collaboaration into Holochain apps.
        </p>
    <p class="small">Copyright © 2023-2027 Holochain Foundation.  This software is distributed under the MIT License</p> 
 
    {#if importing}
        <div class="export-import" title="Import Boards">
            <div class="spinning" style="margin:auto"><SvgIcon icon=faSpinner color="#fff"/></div>
        </div>
    {:else}
        <div class="export-import" on:click={()=>{fileinput.click();}} title="Import Boards">
            <SvgIcon color="#fff" icon=faFileImport size=20px style="margin-left: 15px;"/><span>Import Boards </span>
        </div>
    {/if}
    {#if exporting}
        <div class="export-import" title="Import Boards">
            <div class="spinning" style="margin:auto"><SvgIcon icon=faSpinner  color="#fff"/></div>
        </div>
    {:else}
        <div class="export-import" on:click={()=>{exportAllBoards()}} title="Export All Boards"><SvgIcon color="#fff" icon=faFileExport size=20px style="margin-left: 15px;"/><span>Export All Boards</span></div>
    {/if}

    <div class="clone-row">
    {#if $allBoards.status == "pending"}
        <div class="spinning" ><SvgIcon icon=faSpinner  color="#fff" /></div>
    {:else if $allBoards.status == "complete"}
        <sl-dropdown skidding=15>
            <sl-button slot="trigger" caret><SvgIcon icon=faClone size=20px style="margin-right: 10px"/><span>Clone Board From </span></sl-button>
            <sl-menu>
                {#each Array.from($allBoards.value.entries()) as [key,board]}
                    <sl-menu-item on:click={()=>{
                        createBoardFrom(board.latestState)
                    }} >
                        {board.latestState.name}
                    </sl-menu-item>
                {/each}
            </sl-menu>
        </sl-dropdown>
    {:else if $allBoards.status == "error"}
        Error: {$allBoards.error}
    {/if}
        <a class="bug" href="https://github.com/holochain-apps/talking-stickies/issues" title="Report a problem in our GitHub repo" target="_blank">
            <SvgIcon icon=faBug size=14px />
        </a>
    </div>


    <input style="display:none" type="file" accept=".json" on:change={(e)=>onFileSelected(e)} bind:this={fileinput} >

    </div>
</sl-dialog>

<style>
    .about {
        font-size: 16px;
        background-color: white;
    }
    .about p a {
        color: rgb(77, 123, 214);
        text-decoration: underline;
    }
    .about p {

        margin-bottom:10px;
     }
     .small {
        font-size: 80%;
    }
    .export-import {
        margin-bottom:5px;
        box-sizing: border-box;
        position: relative;
        width: 100%;
        height: 50px;
        background: #243076;
        border: 1px solid #4A559D;
        color: #fff;
        display: flex;
        align-items: center;
        border-radius: 5px;
    }
    .export-import:hover {
        cursor: pointer;
        z-index: 100;
        transform: scale(1.03);
        box-shadow: 0px 15px 25px rgb(130 107 58 / 25%);
        z-index: 100;
        margin-left: -3px;
    }

    .export-import span {
        color: #fff;
        display: block;
        padding: 0 15px;
    }
    .title {
        display: flex;
        align-items: center;
        gap: 12px;
    }
    .version {
        font-size: 13px;
        color: rgba(95, 90, 83, 1.0);
    }
    .clone-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
    }
    .bug {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 30px;
        height: 30px;
        border-radius: 50%;
        border: 1px solid rgba(86, 94, 109, .2);
        transition: transform .25s ease;
    }
    .bug:hover {
        background-color: rgba(0,0,0,.05);
        transform: scale(1.2);
    }
    sl-dialog::part(panel) {
        background: #FFFFFF;
        border: 2px solid rgb(166 115 55 / 26%);
        border-bottom: 2px solid rgb(84 54 19 / 50%);
        border-top: 2px solid rgb(166 115 55 / 5%);
        box-shadow: 0px 15px 40px rgb(130 107 58 / 35%);
        border-radius: 10px;
    }
</style>
  