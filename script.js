const lifePointsCount = document.getElementById("lifePoints");
const poisonCounters = document.getElementById("poisonPoints");
const treasureToken = document.getElementById("treasureTokens");

const reduceLifePoint = document.getElementById("minusLife");
const addLifePoint = document.getElementById("plusLife");

const reducePoisonCounters = document.getElementById("minusPoison");
const addPoisonCounters = document.getElementById("plusPoison");

const reduceTreasureTokens = document.getElementById("minusTreasure");
const addTreasureTokens = document.getElementById("plusTreasure");

const resetButton = document.getElementById("resetAll")

let currentLife = 20;
let poisonCount = 0;
let treasures = 0;

const resetAll = () => {
    currentLife = 20;
    poisonCount = 0;
    treasures = 0;

    lifePointsCount.textContent = currentLife;
    poisonCounters.textContent = poisonCount;
    treasureToken.textContent = treasures;
};

resetButton.addEventListener("click", () => {
    resetAll();
});

// Minus Life Points 
const reduceLife = () => {
    currentLife = currentLife - 1;
    if (currentLife <= 0) {
        lifePointsCount.textContent = "Du bist tot";
    } else {
        lifePointsCount.textContent = currentLife;
    };
};

reduceLifePoint.addEventListener("click", () => {
    reduceLife();
});

// Plus Life Points
const addLife = () => {
    currentLife = currentLife + 1;
    lifePointsCount.textContent = currentLife;
};

addLifePoint.addEventListener("click", () => {
    addLife();
});

// Minus Poison 
const reducePoison = () => {
    if (poisonCount > 0) {
        poisonCount = poisonCount - 1;
        poisonCounters.textContent = poisonCount;
    }
};

reducePoisonCounters.addEventListener("click", () => {
    reducePoison();
});

// Plus Poison
const addPoison = () => {
    if (poisonCount < 10) {
        poisonCount = poisonCount + 1;
    }

    if (poisonCount >= 10) {
        poisonCounters.textContent = "Du bist tot";
    } else {
        poisonCounters.textContent = poisonCount;
    }
};

addPoisonCounters.addEventListener("click", () => {
    addPoison();
});

 const reduceTreasure = () => {
    if (treasures > 0) {
        treasures = treasures - 1;
        treasureToken.textContent = treasures;
    };
 };

 reduceTreasureTokens.addEventListener("click", () => {
    reduceTreasure();
 });

 const addTreasure = () => {
        treasures = treasures + 1;
        treasureToken.textContent = treasures;
 };

 addTreasureTokens.addEventListener("click", () => {
    addTreasure();
 });