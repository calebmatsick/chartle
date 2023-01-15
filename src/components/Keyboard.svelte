<script>
    import Key from "./Key.svelte"
    import { board, gameInfo, colors, GAME_WORD, guess, gameOver } from "../store";
    const row1 = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'];
	const row2 = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'];
	const row3 = ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'Z', 'DEL'];

    const handleDel = () => {
        if ($gameInfo.char === 0)
            return;

        gameInfo.update((prev) => {
            return {
                char: prev.char - 1,
                attempt: prev.attempt
            }
        });

        board.update((prevBoard) => {
            const newBoard = prevBoard;
            newBoard[$gameInfo.attempt][$gameInfo.char] = "";
            return newBoard;
        });
    }

    const handleEnter = () => {
        let { attempt, char } = $gameInfo;

        if (char !== 5)
            return;

        gameInfo.set({
            attempt: attempt + 1,
            char: 0
        });

        const prevAttempt = $gameInfo.attempt - 1;
        const newColorsBoard = $colors;
        const duplicateChars = new Set();

        for (let i = 0; i < 5; i++) {
            let char = $board[prevAttempt][i];
            guess.update((prevChars) => prevChars + char);

            if ($GAME_WORD[i] === char)
                newColorsBoard[prevAttempt][i] = "correct";
            else if ($GAME_WORD.includes(char)) {
                newColorsBoard[prevAttempt][i] = "close";

                if (!duplicateChars.has(char)) {
                    newColorsBoard[prevAttempt][i] = "close";
                    duplicateChars.add(char);
                }
            }
            else newColorsBoard[prevAttempt][i] = "incorrect";
        }

        colors.set(newColorsBoard)

        if ($guess == $GAME_WORD || prevAttempt == 5)
            gameOver.set(true);
        else guess.set("");
    }

    const keyPress = (key = "") => {
        if (key == "DEL")
            handleDel();
        
        else if (key == "ENTER")
            handleEnter();
            
        else {
            let { attempt, char } = $gameInfo;
            if (char > 4)
                return;
                
            board.update((prevBoard) => {
                const newBoard = prevBoard;
                newBoard[attempt][char++] = key;
                return newBoard;
            });
            gameInfo.set({attempt, char})
        }
    }
</script>

<div class="keyboard">
    <div class="row">
        {#each row1 as char}
            <Key {char} {keyPress}/>
        {/each}
    </div>
    <div class="row">
        {#each row2 as char}
            <Key {char} {keyPress}/>
        {/each}
    </div>
    <div class="row">
        {#each row3 as char}
            <Key {char} {keyPress}/>
        {/each}
    </div>
</div>


<style>
    .keyboard {
        position:fixed;
        width: fit-content;
        bottom: 20px;
        left: 50%;
        transform: translate(-50%, 0%);
    }

    .row {
        display: flex;
        align-items: center;
        justify-content: center;
    }
</style>
