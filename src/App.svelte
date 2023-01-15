<script>
    import { gameOver } from "./store.js";
    import { fade } from "svelte/transition";
    import Keyboard from "./components/Keyboard.svelte";
    import Board from "./components/Board.svelte";
    import GameOver from "./components/GameOver.svelte";
</script>


<main>
    <nav>Chartle</nav>

    {#if $gameOver}
    <div in:fade={{duration: 1000}}>
        <GameOver />
    </div>
    {:else}
        <div in:fade={{duration: 800}}>
            <Board />
            <Keyboard />
        </div>
    {/if}
</main>

<style>
    nav {
        background-color: var(--bg);
        color: white;
        font-weight: bold;
        padding: 15px;
        font-size: 2em;
        text-align: center;
    }
</style>
