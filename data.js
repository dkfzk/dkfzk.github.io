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
        isItem: true,
        statKey: "bonusAtk",
        statName: "공격력",
        value: 2, // 💡 증가량 설정
        itemStyle: "drop-shadow(0 0 6px #ff4444)"
    },
    {
        piece: "def_boost",
        symbol: "🛡️",
        name: "방패",
        description: "공격을 더 수월하게 막습니다. (기물 방어력 +1)",
        price: 20,
        weight: 15,
        isItem: true,
        statKey: "bonusDef",
        statName: "방어력",
        value: 1, // 💡 증가량 설정
        itemStyle: "drop-shadow(0 0 6px #4488ff)"
    },
    {
        piece: "Bingpiece",
        symbol: "X",
        name: "양면말",
        description: "어디서 본 듯한 게임",
        price: 0,
        weight: 0, // 일반 상점 등장 안 함
        isItem: false
    },
];
//-------------------------------------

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
    Bingpiece: {
        atk: 5,
        atkDice: [1, 2, 2, 3, 3, 3],

        def: 5,
        defDice: [1, 2, 3, 3, 4, 4]
    },

};

window.pieceSrc = {
                w: {
                    k: 'https://lab.en-passant.org/pieces/w_king.svg',
                    q: 'https://lab.en-passant.org/pieces/w_queen.svg',
                    r: 'https://lab.en-passant.org/pieces/w_rook.svg',
                    b: 'https://lab.en-passant.org/pieces/w_bishop.svg',
                    n: 'https://lab.en-passant.org/pieces/w_knight.svg',
                    p: 'https://lab.en-passant.org/pieces/w_pawn.svg',
                    dk: 'https://lh3.google.com/u/0/d/1wIMH6F-wL0XzKCo3Z4vRGmVi12P9sLvw=w1160-h878-iv1?auditContext=prefetch'
                },
                b: {
                    k: 'https://lab.en-passant.org/pieces/b_king.svg',
                    q: 'https://lab.en-passant.org/pieces/b_queen.svg',
                    r: 'https://lab.en-passant.org/pieces/b_rook.svg',
                    b: 'https://lab.en-passant.org/pieces/b_bishop.svg',
                    n: 'https://lab.en-passant.org/pieces/b_knight.svg',
                    p: 'https://lab.en-passant.org/pieces/b_pawn.svg',
                    dk: 'https://lh3.google.com/u/0/d/10OU-iXlTRjjzrOUKdCwmmqs79yE2DrE-=w1920-h878-iv1?auditContext=forDisplay',
                    Bingpiece: 'https://lh3.google.com/u/0/d/1lP_p4GRfTTXFjkFNpNkAg0L4klPB-467=w1920-h878-iv1?auditContext=prefetch'
                }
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

newmovementfor(Bingpiece){
takemove(0, -1); take(1, 0); take(-1, 0);
}
`