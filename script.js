const lifePointsCount = document.getElementById("lifePoints");
const poisonCounters = document.getElementById("poisonPoints");
const treasureToken = document.getElementById("treasureTokens");

const reduceLifePoint = document.getElementById("minusLife");
const addLifePoint = document.getElementById("plusLife");

const reducePoisonCounters = document.getElementById("minusPoison");
const addPoisonCounters = document.getElementById("plusPoison");

const reduceTreasureTokens = document.getElementById("minusTreasure");
const addTreasureTokens = document.getElementById("plusTreasure");

const resetButton = document.getElementById("resetAll");


// GAME STATE

const game = {
    life: 20,
    poison: 0,
    treasures: 0
};


// ANZEIGE AKTUALISIEREN

const renderGame = () => {
    lifePointsCount.textContent = game.life;
    poisonCounters.textContent = game.poison;
    treasureToken.textContent = game.treasures;
};


// RESET

const resetAll = () => {
    game.life = 20;
    game.poison = 0;
    game.treasures = 0;

    renderGame();
};

resetButton.addEventListener("click", () => {
    resetAll();
});


// MINUS LIFE

const reduceLife = () => {
    game.life = game.life - 1;

    if (game.life <= 0) {
        lifePointsCount.textContent = "Du bist tot";
    } else {
        renderGame();
    }
};

reduceLifePoint.addEventListener("click", () => {
    reduceLife();
});


// PLUS LIFE

const addLife = () => {
    game.life = game.life + 1;
    renderGame();
};

addLifePoint.addEventListener("click", () => {
    addLife();
});


// MINUS POISON

const reducePoison = () => {
    if (game.poison > 0) {
        game.poison = game.poison - 1;
        renderGame();
    }
};

reducePoisonCounters.addEventListener("click", () => {
    reducePoison();
});


// PLUS POISON

const addPoison = () => {
    if (game.poison < 10) {
        game.poison = game.poison + 1;
    }

    if (game.poison >= 10) {
        poisonCounters.textContent = "Du bist tot";
    } else {
        renderGame();
    }
};

addPoisonCounters.addEventListener("click", () => {
    addPoison();
});


// MINUS TREASURE

const reduceTreasure = () => {
    if (game.treasures > 0) {
        game.treasures = game.treasures - 1;
        renderGame();
    }
};

reduceTreasureTokens.addEventListener("click", () => {
    reduceTreasure();
});


// PLUS TREASURE

const addTreasure = () => {
    game.treasures = game.treasures + 1;
    renderGame();
};

addTreasureTokens.addEventListener("click", () => {
    addTreasure();
});