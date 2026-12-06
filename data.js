window.SHOP_CATALOG = [
    {
        piece: "p",
        symbol: "P",
        name: "폰",
        description: "승진 가능",
        price: 10,
        weight: 60
    },
    {
        piece: "n",
        symbol: "N",
        name: "나이트",
        description: "민첩한 이레귤러",
        price: 30,
        weight: 30
    },
    {
        piece: "b",
        symbol: "B",
        name: "비숍",
        description: "높은 공격 낮은 방어",
        price: 30,
        weight: 30
    },
    {
        piece: "r",
        symbol: "R",
        name: "룩",
        description: "수비적 원거리 기물",
        price: 50,
        weight: 10
    },
    {
        piece: "q",
        symbol: "Q",
        name: "퀸",
        description: "일반 기물중 가장 강력한 기물",
        price: 90,
        weight: 3
    },
    {
        piece: "dk",
        symbol: "dk",
        name: "더블 킹",
        description: "킹처럼 최대 2번 이동합니다",
        price: 60,
        weight: 10
    },
    {
        piece: "atk_boost",
        symbol: "🥔",
        name: "감자",
        description: "감자를 먹고 힘을 냅니다. (기물 공격력 +2)",
        price: 30,
        weight: 15,
        isItem: true
    }
];
//-------------------------------------
window.langpl = `
newmovementfor(wpm){move(0,2)}newmovementfor(bpm){move(0,-2)}
newmovementfor(ko){
over(@casle,0)
if(tiwp,@casle,3,0,r,1)
if(run,@casle,1,koo)
over(@casle,0)
if(tiwp,@casle,-4,0,r,1)
if(run,@casle,1,rooo)
over(@casle,0)
}
newmovementfor(koo){
shiftjump(3,0,1,0,2,0,0)
}
newmovementfor(rooo){
over(@casle,0)
if(pit,@casle,1,0)
if(run,@casle,0,kooo)
}
newmovementfor(kooo){
shiftjump(-4,0,-1,0,-2,0,0)
}

newmovementfor(dk){
    moveorigin(1, 0);
    takemove(1, 0); takemove(-1, 0); takemove(0, 1); takemove(0, -1);
    takemove(1, 1); takemove(1, -1); takemove(-1, 1); takemove(-1, -1);
    back();

    moveorigin(-1, 0);
    takemove(1, 0); takemove(-1, 0); takemove(0, 1); takemove(0, -1);
    takemove(1, 1); takemove(1, -1); takemove(-1, 1); takemove(-1, -1);
    back();

    moveorigin(0, 1);
    takemove(1, 0); takemove(-1, 0); takemove(0, 1); takemove(0, -1);
    takemove(1, 1); takemove(1, -1); takemove(-1, 1); takemove(-1, -1);
    back();

    // === 4) 아래쪽 (0, -1) ===
    moveorigin(0, -1);
    takemove(1, 0); takemove(-1, 0); takemove(0, 1); takemove(0, -1);
    takemove(1, 1); takemove(1, -1); takemove(-1, 1); takemove(-1, -1);
    back();

    // === 5) 우상단 (1, 1) ===
    moveorigin(1, 1);
    takemove(1, 0); takemove(-1, 0); takemove(0, 1); takemove(0, -1);
    takemove(1, 1); takemove(1, -1); takemove(-1, 1); takemove(-1, -1);
    back();

    // === 6) 우하단 (1, -1) ===
    moveorigin(1, -1);
    takemove(1, 0); takemove(-1, 0); takemove(0, 1); takemove(0, -1);
    takemove(1, 1); takemove(1, -1); takemove(-1, 1); takemove(-1, -1);
    back();

    // === 7) 좌상단 (-1, 1) ===
    moveorigin(-1, 1);
    takemove(1, 0); takemove(-1, 0); takemove(0, 1); takemove(0, -1);
    takemove(1, 1); takemove(1, -1); takemove(-1, 1); takemove(-1, -1);
    back();

    // === 8) 좌하단 (-1, -1) ===
    moveorigin(-1, -1);
    takemove(1, 0); takemove(-1, 0); takemove(0, 1); takemove(0, -1);
    takemove(1, 1); takemove(1, -1); takemove(-1, 1); takemove(-1, -1);
    back();
}


`

window.pieceStat = {

    p: {
        atk: 1,
        atkDice: [0, 0, 0, 1, 2, 5],

        def: 0,
        defDice: [0, 0, 1, 1, 2, 2]

        , moveType: "short"
        , defendType: "atk"
    },

    n: {
        atk: 3,
        atkDice: [0, 1, 2, 2, 3, 4],

        def: 3,
        defDice: [0, 0, 1, 2, 2, 3]

        , moveType: "irre"
        , defendType: "spe"
    },

    b: {
        atk: 3,
        atkDice: [0, 1, 2, 2, 3, 6],

        def: 2,
        defDice: [0, 0, 0, 1, 1, 2]

        , moveType: "long"
        , defendType: "atk"
    },

    r: {
        atk: 4,
        atkDice: [0, 0, 0, 2, 2, 4],

        def: 5,
        defDice: [2, 3, 4, 5, 6, 6]

        , moveType: "long"
        , defendType: "def"
    },

    q: {
        atk: 9,
        atkDice: [0, 0, 0, 1, 2, 4],

        def: 5,
        defDice: [0, 1, 1, 2, 2, 3]

        , moveType: "long"
        , defendType: "spe"
    },

    k: {
        atk: 3,
        atkDice: [1, 2, 3, 4, 4, 4],

        def: 0,
        defDice: [0, 0, 0, 0, 0, 0]

        , moveType: "short"
        , defendType: "proed"
    },
    dk: {
        atk: 5,
        atkDice: [1, 2, 2, 3, 3, 3],

        def: 5,
        defDice: [1, 2, 3, 3, 4, 4]

        , moveType: "short"
        , defendType: "def"
    },

};
window.combatMatchup = {
    short: {
        atk: +1.5,
        def: 0,
        spe: -1.5,
        proed: -1.5,
    },
    long: {
        atk: 0,
        def: -1.5,
        spe: +1.5,
        proed: +1.5,
    },
    irre: {
        atk: -1.5,
        def: +1.5,
        spe: 0,
        proed: 0,
    }
}