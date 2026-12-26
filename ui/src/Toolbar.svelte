<script lang="ts">
  import Search from "./Search.svelte";
  import Folk from "./Folk.svelte";
  import EditBoardDialog from "./EditBoardDialog.svelte";
  import type { TalkingStickiesStore } from "./store";
  import { getContext } from "svelte";
  import SvgIcon from "./SvgIcon.svelte";
  import AboutDialog from "./AboutDialog.svelte";
  import tsIcon from "./icons/talking-stickies_icon.png";

  const { getStore } :any = getContext('store');
  const store:TalkingStickiesStore = getStore();
  $: uiProps = store.uiProps
  $: activeBoard = store.boardList.activeBoard;
  $: state = $activeBoard ? $activeBoard.readableState() : undefined
  let editBoardDialog
  let aboutDialog

  const closeBoard = async () => {
    await store.closeActiveBoard(false)
  };

  const leaveBoard = async () => {
    await store.closeActiveBoard(true)
  };

</script>

<div class='toolbar'>  <EditBoardDialog bind:this={editBoardDialog}></EditBoardDialog>
  <AboutDialog bind:this={aboutDialog} />
  {#if $activeBoard}
    <div style="display: flex;">
      {#if $uiProps.showMenu}
        <div class="close tool-item menu" on:click={()=>{store.setUIprops({showMenu:false})}}><div title="Hide Board Menu"><SvgIcon icon=faClose size=16px color="#fff" /></div></div>

      {:else}
        <div class="open tool-item menu" on:click={()=>{store.setUIprops({showMenu:true})}}  title="Show Board Menu"><SvgIcon icon=faBars size=16px /></div>
      {/if}
      <sl-dropdown>
        <sl-button slot="trigger" caret class="board-options">{$state.name}</sl-button>
        <sl-menu>
          <sl-menu-item on:click={()=> editBoardDialog.open($activeBoard.hash)} >
            <SvgIcon icon=faCog size=16px /> Board Settings
          </sl-menu-item>
          <sl-menu-item on:click={closeBoard} title="Leave">
            <SvgIcon icon=faClose size=16px /> Close Board
          </sl-menu-item>
          <sl-menu-item on:click={leaveBoard} title="Leave">
            <SvgIcon icon=faArrowTurnDown size=16px /> Leave Board
          </sl-menu-item>
        </sl-menu>
      </sl-dropdown>
    </div>
  {/if}

  <div class="tool-item search"><Search></Search></div>

  <div class="items">
    <div class="tool-item about" title="About TalkingStickies!" on:click={()=>aboutDialog.open()}>
      <img src={tsIcon} alt="TalkingStickies!" />
    </div>
    <Folk></Folk>
  </div>
</div>

<style>
  .toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-left: 15px;
    padding-right: 15px;
    padding-top: 0;
    padding-bottom: 0;
    position: fixed;
    top: 40px;
    height:0;
    z-index: 200;
    width: 100vw;
  }
  .logo {
    height: 40px;
    margin-right: 10px;
    display: contents;
    cursor: pointer;
  }

  .board-options::part(base) {
    font-size: 16px;
    font-weight: bold;
    color: rgba(95, 90, 83, 1.0);
    font-family: "Figtree", sans-serif !important;
  }

  .tool-item, .board-options::part(base) {
    background: #FFFFFF;
    border: 2px solid rgb(166 115 55 / 26%);
    border-bottom: 2px solid rgb(84 54 19 / 50%);
    border-top: 2px solid rgb(166 115 55 / 15%);
    box-shadow: 0px 15px 20px rgb(130 107 58 / 25%);
    border-radius: 10px;
    height: 50px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all .25s ease;
    transform: scale(1);
  }

  .tool-item:hover,  .board-options::part(base):hover {
    cursor: pointer;
    transform: scale(1.15);
  }

  .tool-item.search:hover {
    transform: scale(1.1);
  }

  .menu {
    width: 50px;
    margin-right: 15px;
  }

  .menu.close {
    border: 2px solid rgb(76, 106, 167);
    border-top: 2px solid rgb(123, 166, 252);
    background-color: rgb(77, 123, 214);
    box-shadow: 0 4px 5px rgba(0,0,0,.2);
    border-bottom: 2px solid rgb(36, 53, 86);
    color: rgba(255,255,255,1);
    animation: zoom-in .25s;
    animation-timing-function: ease;
  }

  @keyframes zoom-in {
    0% {
      transform: scale(.75)
    }
    100% {
      transform: scale(1);
    }
  }

  .search {
    padding: 0 10px 0 0;
  }

  .about {
    width: 50px;
  }
  .about img {
    width: 34px;
    height: 34px;
    border-radius: 7px;
  }

  .settings {
    padding: 0 15px;
    font-weight: bold;
    font-size: 16px;
  }

  .logo-text {
    padding-bottom: 5px;
    margin-left: 15px;
  }
  .items {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    gap: 15px;
  }
  .icon-button {
    margin-right: 15px;
    width:50px;
  }

  sl-menu::part(panel) {
    border-radius: 10px
  }
</style>