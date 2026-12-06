let playerGold = 100;
let turnCount = 0;
let itemMode = false;
let selectedItemType = null;
// 💡 보스전 관련 상태 변수 추가
let isBossBattle = false;
let bossTurnCount = 0;

// 이제 기존처럼 SHOP_CATALOG 등을 자유롭게 사용 가능합니다!

// 가중치에 따라 상품 하나 추첨
function weightedRandomPick(items) {
    const totalWeight = items.reduce(
        (sum, item) => sum + item.weight,
        0
    );

    let random = Math.random() * totalWeight;

    for (let i = 0; i < items.length; i++) {
        random -= items[i].weight;

        if (random < 0) {
            return i;
        }
    }

    return items.length - 1;
}

// 상점 상품 랜덤 갱신
function refreshShop() {
    const shopItems = document.querySelector(".shop-items");

    if (!shopItems) return;

    // 원본 목록은 유지하고 복사본으로 추첨
    const pool = [...SHOP_CATALOG];
    const selectedItems = [];

    // 중복 없이 상품 추첨
    while (
        selectedItems.length < SHOP_SLOT_COUNT &&
        pool.length > 0
    ) {
        const index = weightedRandomPick(pool);

        selectedItems.push(pool[index]);
        pool.splice(index, 1);
    }

    // 상점 HTML 생성
    shopItems.innerHTML = selectedItems.map(item => `
        <div class="shop-item">
            <div class="shop-piece">${item.symbol}</div>

            <div class="shop-info">
                <strong>${item.name}</strong>
                <span>${item.description}</span>
                <b>🪙 ${item.price}</b>
            </div>

            <button
                class="shop-buy-button"
                data-piece="${item.piece}"
                data-price="${item.price}"
            >
                구매
            </button>
        </div>
    `).join("");

    console.log(
        "상점 갱신:",
        selectedItems.map(item => item.name)
    );
}

// 한 번에 상점에 표시할 상품 개수
const SHOP_SLOT_COUNT = 3;

let whiteQueue = [];
let blackQueue = [];
const MAX_QUEUE = 3;

let placementMode = false;
let selectedShopPiece = null;

let blackPlan = [];

let picee

const reservedPieces = new Set();      // 예약된 기물
const reservedCells = new Map();       // "x,y" -> 예약 정보

let reserving = true;

let virtualBoard = [];

let lang = ''
let selectedX = null;
let selectedY = null;
let selectedPiece = null;
let pinx = null;
let piny = null;
let origin = 0;
const movementByType = {};
const dslVars = {};
let turn = null;
let jx = null;
let jy = null;
let jnx = null;
let jny = null;
let jcx;
let jcy;
let lmplett;
let lmpletc;

let generatedMoves = [];

force = null

function rollDice() {
    return Math.floor(Math.random() * 6);
}

async function canCapture(attacker, defender) {
    if (!attacker || !defender) return true;

    const atkStat = pieceStat[attacker.dataset.type];
    const defStat = pieceStat[defender.dataset.type];

    if (!atkStat || !defStat) return false;

    const atkDice = rollDice();
    const defDice = rollDice();

    const matchupBonus = getMatchupBonus(attacker, defender);
    const bonusAtk = Number(attacker.dataset.bonusAtk || 0);
    const bonusDef = Number(defender.dataset.bonusDef || 0); // 💡 방어력 버프 반영

    const atk = {
        dice: atkDice + 1,
        matchup: matchupBonus,
        value: atkStat.atk + bonusAtk + atkStat.atkDice[atkDice] + matchupBonus
    };

    const def = {
        dice: defDice + 1,
        value: defStat.def + bonusDef + defStat.defDice[defDice]
    };

    const success = atk.value > def.value;
    await showCombatResult(attacker, defender, atk, def, success);
    return success;
}

function canReserveMore(color) {

    const pieces = [...document.querySelectorAll(".piece")]
        .filter(p =>
            p.dataset.color.replace(/^tx/, "") === color &&
            !reservedPieces.has(p)
        );

    for (const piece of pieces) {

        const cell = piece.parentElement;
        const x = Number(cell.dataset.x);
        const y = Number(cell.dataset.y);

        // 행마 생성
        handlePieceClick(piece, x, y);

        if (generatedMoves.length > 0) {
            delMoves();
            return true;
        }

        delMoves();
    }

    return false;
}

function drawBlackArrow(piece, targetCell) {

    const board = document.getElementById("chessboard");
    const canvas = document.getElementById("arrowCanvas");

    if (!board || !canvas) return;

    const ctx = canvas.getContext("2d");

    const b = board.getBoundingClientRect();
    const p = piece.getBoundingClientRect();
    const t = targetCell.getBoundingClientRect();

    const x1 = p.left + p.width / 2 - b.left;
    const y1 = p.top + p.height / 2 - b.top;

    const x2 = t.left + t.width / 2 - b.left;
    const y2 = t.top + t.height / 2 - b.top;

    //------------------------------------
    // 곡선 계산
    //------------------------------------

    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2 - 25;

    //------------------------------------
    // 화살촉이 선분을 먹지 않도록
    //------------------------------------

    const angle = Math.atan2(y2 - my, x2 - mx);

    const head = 14;

    const endX = x2 - Math.cos(angle) * (head - 2);
    const endY = y2 - Math.sin(angle) * (head - 2);

    //------------------------------------
    // 선
    //------------------------------------

    ctx.save();

    ctx.strokeStyle = "red";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(mx, my, endX, endY);
    ctx.stroke();

    //------------------------------------
    // 화살촉
    //------------------------------------

    ctx.beginPath();
    ctx.moveTo(x2, y2);

    ctx.lineTo(
        x2 - head * Math.cos(angle - Math.PI / 6),
        y2 - head * Math.sin(angle - Math.PI / 6)
    );

    ctx.lineTo(
        x2 - head * Math.cos(angle + Math.PI / 6),
        y2 - head * Math.sin(angle + Math.PI / 6)
    );

    ctx.closePath();

    ctx.fillStyle = "red";
    ctx.fill();

    ctx.restore();
}

function setchess() {

    for (let dy = 7; dy > -1; dy--) {
        for (let dx = 7; dx > -1; dx--) {
            const ddiv = document.querySelector(`div[data-x="${dx}"][data-y="${dy}"]`);
            ddiv.dataset.bpower = 0
            ddiv.dataset.wpower = 0
            ddiv.innerHTML = '';
        }
        dx = 8
    }

    force = `uset(w,k,4,0)
    uset(w,p,3,1)uset(w,p,4,1)
    set(b,k,4,7)
    uset(b,p,3,6)uset(b,p,4,6)`
    fmove()

    lang = lang + langpl
    const str = lang;
    parseNewMovementFor(lang);

    const timerId = setTimeout(() => {
        yesturn();
        refreshShop();
    }, 100);

}

const NO_RESOLVE_COMMANDS = new Set([
    "make",
    "over",
    "if",
    "pp",
    "outvar",
]);

function clearBlackPreview() {

    const canvas = document.getElementById("arrowCanvas");

    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function showBlackPreview() {

    const board = document.getElementById("chessboard");
    const canvas = document.getElementById("arrowCanvas");

    canvas.width = board.clientWidth;
    canvas.height = board.clientHeight;

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const move of blackPlan) {

        const cell = document.querySelector(
            `div[data-x="${move.x}"][data-y="${move.y}"]`
        );

        if (!cell) continue;

        drawBlackArrow(move.piece, cell);
    }
    turn = 'w'
}

async function executeBlackPlan() {
    clearBlackPreview();

    for (const move of blackPlan) {
        if (!move.piece.isConnected) continue;
        if (!document.body.contains(move.piece)) continue;

        const cell = document.querySelector(`div[data-x="${move.targetX}"][data-y="${move.targetY}"]`);

        // 💡 만약 목적지에 백의 요격/예약이 걸려있는지 확인
        const intercepterMove = whiteQueue.find(m => m.x === move.targetX && m.y === move.targetY);

        if (intercepterMove) {
            console.log("⚡ 백의 예측 요격에 걸렸습니다!");
            // 전투 발생 (백 기물 vs 흑 기물)
            const success = await canCapture(intercepterMove.piece, move.piece);
            if (!success) {
                // 요격 실패 시 흑은 정상 이동
                await move.exec();
            } else {
                // 요격 성공 시 흑 기물 처치
                killPiece(move.targetX, move.targetY);
            }
        } else {
            // 평소대로 이동
            selectedPiece = move.piece;
            const currentCell = move.piece.parentElement;
            if (currentCell) {
                selectedX = Number(currentCell.dataset.x);
                selectedY = Number(currentCell.dataset.y);
            }
            await move.exec();
        }

        await new Promise(r => setTimeout(r, 250));
    }

    blackPlan = [];
    turn = "w";
    document.getElementById("turn").innerText = "백턴";
    await makeBlackPlan();
}

function removeReservedMoves() {

    for (const [key] of reservedCells) {

        const [x, y] = key.split(",").map(Number);

        const cell = document.querySelector(
            `div[data-x="${x}"][data-y="${y}"]`
        );

        if (!cell) continue;

        if (!cell._moves) continue;

        cell._moves.forEach(m => m.node.remove());

        delete cell._moves;
        delete cell._activeMove;
    }
}

async function blackAI3() {

    const usedPieces = new Set();

    for (let i = 0; i < 3; i++) {
        await blackAI(usedPieces);
        await new Promise(r => setTimeout(r, 250));
    }

    turn = "w";
    document.getElementById("turn").innerText = "백턴";
}


async function makeBlackPlan() {

    blackPlan = [];

    const usedPieces = new Set();

    await aiSummonPiece();

    // 이미 예약된 목적지
    const reservedTargets = new Set();

    while (blackPlan.length < 3) {

        const move = await blackAI(usedPieces, reservedTargets);

        if (!move)
            break;

        const key = `${move.x},${move.y}`;

        // 혹시 중복이 들어오면 무시
        if (reservedTargets.has(key))
            continue;

        reservedTargets.add(key);
        blackPlan.push(move);
        turn = 'w'
    }

    showBlackPreview();
}

async function blackAI(usedPieces, reservedTargets) {
    turn = 'b'
    let bestMove = null;
    let bestScore = -999999;

    const pieces = [...document.querySelectorAll(".piece")]
        .filter(p =>
            p.dataset.color === "b" &&
            !usedPieces.has(p)
        )
        .sort(() => Math.random() - 0.5);

    for (const piece of pieces) {

        if (piece.dataset.color !== "b")
            continue;

        const cell = piece.parentElement;
        const x = Number(cell.dataset.x);
        const y = Number(cell.dataset.y);

        await handlePieceClick(piece, x, y);

        for (const move of generatedMoves) {

            const node = move.node;

            const tx = Number(node.parentElement.dataset.x);
            const ty = Number(node.parentElement.dataset.y);

            const key = `${tx},${ty}`;

            // 이미 다른 흑 기물이 예약한 칸이면 후보 제외
            if (reservedTargets.has(key))
                continue;

            let score = 0;

            if (node.classList.contains("move"))
                score += 50;

            if (node.classList.contains("shift"))
                score += 40;

            if (node.classList.contains("take") ||
                node.classList.contains("take-move") ||
                node.classList.contains("take-jump")) {
                score += 100;
            }

            // 🎯 [개선 포인트] 상점 가격과 전투 승률을 고려한 공격 평가
            if (
                node.classList.contains("take") ||
                node.classList.contains("take-move") ||
                node.classList.contains("shift") ||
                node.classList.contains("take-jump")
            ) {
                const target = node.parentElement.querySelector(".piece");

                if (target) {
                    const targetType = target.dataset.type;

                    // 1. 상점에서 책정된 기물의 가격(가치) 가져오기
                    const pieceValue = getPieceValue(targetType);

                    // 2. 전투 승률 계산 (0.0 ~ 1.0)
                    const winRate = calculateWinRate(piece, target);

                    // 3. 기대 가치 = (타겟 기물 상점 가격) × (승률)
                    // 가치가 높고 이길 확률이 높을수록 점수가 크게 상승합니다.
                    score += pieceValue * winRate * 3.0;

                    // 4. 승률이 너무 낮을 경우(예: 35% 미만), 무모한 공격이므로 큰 페널티 부여
                    if (winRate < 0.35) {
                        score -= 300;
                    }
                }
            }

            score += Math.random() * 5; // 무작위성 부여

            if (score > bestScore) {

                bestScore = score;
                picee = piece;
                bestMove = {
                    piece,
                    x,
                    y,
                    className: node.className,
                    targetX: tx,
                    targetY: ty,
                    exec: move.exec
                };
            }
        }

        delMoves();
    }

    if (!bestMove) {
        return;
    }

    usedPieces.add(bestMove.piece);
    return {
        piece: bestMove.piece,
        x: bestMove.targetX,
        y: bestMove.targetY,
        exec: bestMove.exec
    };
}


async function queueMove(move) {
    const queue = (turn === "w") ? whiteQueue : blackQueue;
    const key = `${move.x},${move.y}`;

    const isPlace = move.kind === "place";

    // 일반 이동은 같은 기물을 중복 예약할 수 없음
    if (!isPlace && reservedPieces.has(move.piece)) {
        return;
    }

    // 목적지가 이미 예약되어 있는지 검사
    if (reservedCells.has(key)) {
        const old = reservedCells.get(key);

        if (old.piece) {
            old.piece.classList.remove("reserved");
            old.piece.style.opacity = "";
            old.piece.style.outline = "";
            reservedPieces.delete(old.piece);
        }

        if (old.kind === "place") {
            const oldCell = document.querySelector(
                `div[data-x="${old.x}"][data-y="${old.y}"]`
            );
            oldCell?.classList.remove("reserved-placement");
        }

        const idx = queue.indexOf(old);
        if (idx !== -1) queue.splice(idx, 1);

        reservedCells.delete(key);
    }

    // 예약 등록
    queue.push(move);
    reservedCells.set(key, move);

    if (isPlace) {
        const cell = document.querySelector(
            `div[data-x="${move.x}"][data-y="${move.y}"]`
        );
        cell?.classList.add("reserved-placement");

    } else {
        reservedPieces.add(move.piece);

        move.piece.classList.add("reserved");
        move.piece.style.opacity = "0.45";
        move.piece.style.outline = "3px solid orange";
    }

    delMoves();

    // 💡 변경 포인트: 3개가 꽉 찼을 때만 실행하던 것을 분리된 함수 호출로 변경
    if (queue.length >= MAX_QUEUE) {
        await executeQueue();
    }
}


function delchess() {
    for (let dy = 7; dy > -1; dy--) {
        for (let dx = 7; dx > -1; dx--) {
            const ddiv = document.querySelector(`div[data-x="${dx}"][data-y="${dy}"]`);
            ddiv.innerHTML = '';
        }
        dx = 8
    }
    lang = lang + langpl
    const str = lang;
    parseNewMovementFor(lang);
    const board = document.querySelector("#chessboard");
    const overlay = document.createElement("div");
    overlay.className = "combat-pause-overlay";
    overlay.textContent = "게임 끝 - 클릭하면 재시작";

    board.appendChild(overlay);

    // 플레이어가 클릭할 때까지 대기
    return new Promise(resolve => {
        overlay.addEventListener("click", () => {
            overlay.remove();
            resolve();
            setchess();
        }, { once: true });
    });

}




function ok() {
    lang = document.getElementById("inp").value
    lang = lang + langpl
    const str = lang;
    parseNewMovementFor(lang);

    const tokens = callrc(lang);
    console.log(tokens);
}

// --- 1) 명령어 파싱 ---
function parseCalls(str) {
    const callRegex = /([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)/g;
    const results = [];
    let match;

    while ((match = callRegex.exec(str)) !== null) {
        const name = match[1];
        const argsRaw = match[2].trim();
        const args = argsRaw
            ? argsRaw.split(/\s*,\s*/).map(v => {
                if (v.startsWith("@")) {
                    return { raw: v.slice(1) }; // 치환 금지
                }
                return !isNaN(v) ? Number(v) : v;
            })
            : [];
        results.push({ name, args });
    }
    return results;
}

function parseIfBlocks(str) {
    const regex = /ifvaris\s*\(\s*([A-Za-z_]\w*)\s*,\s*([^)]+)\s*\)\s*\{([\s\S]*?)\}/g;
    const results = [];
    let match;

    while ((match = regex.exec(str)) !== null) {
        results.push({
            varName: match[1],
            value: !isNaN(match[2]) ? Number(match[2]) : match[2],
            body: match[3].trim()
        });
    }

    return results;
}


function evalCondition(cond) {
    // 변수 치환
    const expr = cond.replace(
        /\b[a-zA-Z_][a-zA-Z0-9_]*\b/g,
        name => (name in dslVars ? dslVars[name] : name)
    );

    try {
        return Function(`"use strict"; return (${expr})`)();
    } catch {
        return false;
    }
}


function parseNewMovementFor(lang) {
    const regex = /newmovementfor\((\w+)\)\s*{([\s\S]*?)}/g;
    let match;

    while ((match = regex.exec(lang)) !== null) {
        const type = match[1];
        const body = match[2];

        const calls = parseCalls(body); // 🔥 여기서 사용

        if (!movementByType[type]) {
            movementByType[type] = [];
        }

        movementByType[type].push(...calls);
    }
}



// --- 2) 명령어 실행 함수 모음 (여기만 수정하면 계속 확장 가능!) ---
const handlers = {

    alert: (x) => {

        alert(x);

    },

    takejump: (x, y, jqx, jqy) => {

        if (x < 0 || x > 7 || y < 0 || y > 7) return;
        const parentDiv = document.querySelector(`div[data-x="${x}"][data-y="${y}"]`);
        if (!parentDiv) return;

        let piece = parentDiv.querySelector(".piece"); // 해당 칸의 기물 확인

        const colorKey = piece ? piece.dataset.color.replace(/^tx/, '') : null;
        const selectedColor = selectedPiece.dataset.color.replace(/^tx/, '');

        // 아군이면 막기
        if (colorKey && colorKey === selectedColor) return;
        //빈칸도 종료
        if (!colorKey) return;

        jx = jqx + x;
        jy = jqy + y;
        jnx = x
        jny = y

        if (jx < 0 || jx > 7 || jy < 0 || jy > 7) return;
        let cell = document.querySelector(`div[data-x="${jx}"][data-y="${jy}"]`);
        if (!cell) return;

        piece = cell.querySelector(".piece");

        if (!piece) {
            console.log("Doing TAKE with", x, y);
            let parentDiv = document.querySelector(`div[data-x="${x}"][data-y="${y}"]`);
            addMove(parentDiv, {
                kind: "take-fake",
            });
            parentDiv = document.querySelector(`div[data-x="${jx}"][data-y="${jy}"]`);
            addMove(cell, {
                kind: "take-jump",
                exec: () => handleJump(x, y)
            });
        }
    },

    move: (x, y) => {

        console.log("handleMove");
        console.log(selectedPiece);
        console.log(selectedX, selectedY);

        if (x < 0 || x > 7 || y < 0 || y > 7) return;
        const cell = document.querySelector(`div[data-x="${x}"][data-y="${y}"]`);
        if (!cell) return;

        const piece = cell.querySelector(".piece");

        if (!piece) {

            console.log("Doing MOVE with", x, y);

            addMove(cell, {
                kind: "move",
                exec: () => handleTakeMove(x, y)   // CSS 클래스 suffix
            });
        }

    },

    takemove: (x, y) => {
        if (!selectedPiece) return;
        if (x < 0 || x > 7 || y < 0 || y > 7) return;

        const cell = document.querySelector(
            `div[data-x="${x}"][data-y="${y}"]`
        );
        if (!cell) return;

        const piece = cell.querySelector(".piece");


        const colorKey = piece ? piece.dataset.color.replace(/^tx/, '') : null;
        const selectedColor = selectedPiece.dataset.color.replace(/^tx/, '');

        // 아군이면 막기
        if (colorKey && colorKey === selectedColor) return;

        console.log("Doing TAKEMOVE with", x, y);

        // ✅ 행마 생성은 addMove만
        addMove(cell, {
            kind: "take-move",
            exec: () => handleTakeMove(x, y)
        });

    },

    take: (x, y) => {
        if (x < 0 || x > 7 || y < 0 || y > 7) return;
        const parentDiv = document.querySelector(`div[data-x="${x}"][data-y="${y}"]`);
        if (!parentDiv) return;

        const piece = parentDiv.querySelector(".piece"); // 해당 칸의 기물 확인

        const colorKey = piece ? piece.dataset.color.replace(/^tx/, '') : null;
        const selectedColor = selectedPiece.dataset.color.replace(/^tx/, '');

        // 아군이면 막기
        if (colorKey && colorKey === selectedColor) return;
        if (colorKey == null) return;
        console.log("Doing TAKE with", x, y);
        addMove(parentDiv, {
            kind: "take",   // CSS 클래스 suffix
            exec: () => handleTakeMove(x, y)
        });
    },

    catch: (x, y) => {
        if (!selectedPiece) return;
        if (x < 0 || x > 7 || y < 0 || y > 7) return;

        const parentDiv = document.querySelector(
            `div[data-x="${x}"][data-y="${y}"]`
        );
        if (!parentDiv) return;

        const piece = parentDiv.querySelector(".piece");
        if (!piece) return;

        const colorKey = piece.dataset.color.replace(/^tx/, '');
        const selectedColor = selectedPiece.dataset.color.replace(/^tx/, '');

        if (colorKey === selectedColor) return;

        addMove(parentDiv, {
            kind: "catch",   // CSS 클래스 suffix
            exec: () => handleCatch(x, y)
        });
    },

    void: (x, y) => {
        if (x < 0 || x > 7 || y < 0 || y > 7) return;

        console.log("Doing VOID with", x, y);
        // 1. 새로운 p 태그 생성
        const newChild = document.createElement("div");
        newChild.setAttribute('class', 'move-node void');
        // 2. 부모 div 찾기 (id가 parent인 경우)
        const parentDiv = document.querySelector(`div[data-x="${x}"][data-y="${y}"]`);

        // 3. 자식 태그로 추가
        parentDiv.appendChild(newChild);
    },

    shiftall: (mode, pawn) => {
        if (!selectedPiece) return;
        console.log(mode, pawn, "쉽올")
        if (mode == 0) {
            for (let y = 0; y < 8; y++) {
                for (let x = 0; x < 8; x++) {
                    const cell = document.querySelector(
                        `div[data-x="${x}"][data-y="${y}"]`
                    );
                    if (!cell) continue;


                    const piece = cell.querySelector(".piece");
                    if (!piece) continue;
                    const whattp = piece.dataset.type


                    if (piece === selectedPiece) continue;
                    if (whattp == pawn && pawn !== null) continue;

                    addMove(cell, {
                        kind: "shift",   // CSS 클래스 suffix
                        exec: () => handleShift(x, y)
                    });
                }
            }
        }
        if (mode == 1) {
            const selectedColor =
                selectedPiece.dataset.color?.replace(/^tx/, '');
            for (let y = 0; y < 8; y++) {
                for (let x = 0; x < 8; x++) {
                    const cell = document.querySelector(
                        `div[data-x="${x}"][data-y="${y}"]`
                    );
                    if (!cell) continue;

                    const piece = cell.querySelector(".piece");
                    if (!piece) continue;
                    const whattp = piece.dataset.type


                    if (piece === selectedPiece) continue;
                    if (whattp == pawn && pawn !== null) continue;

                    const colorKey =
                        piece.dataset.color?.replace(/^tx/, '');

                    if (colorKey !== selectedColor) continue;

                    addMove(cell, {
                        kind: "shift",   // CSS 클래스 suffix
                        exec: () => handleShift(x, y)
                    });
                }
            }
        }
        if (mode == 2) {
            const selectedColor =
                selectedPiece.dataset.color?.replace(/^tx/, '');
            for (let y = 0; y < 8; y++) {
                for (let x = 0; x < 8; x++) {
                    const cell = document.querySelector(
                        `div[data-x="${x}"][data-y="${y}"]`
                    );
                    if (!cell) continue;

                    const piece = cell.querySelector(".piece");
                    if (!piece) continue;
                    const whattp = piece.dataset.type

                    if (piece === selectedPiece) continue;
                    if (whattp == pawn && pawn !== null) continue;

                    const colorKey =
                        piece.dataset.color?.replace(/^tx/, '');

                    if (colorKey === selectedColor) continue;

                    addMove(cell, {
                        kind: "shift",   // CSS 클래스 suffix
                        exec: () => handleShift(x, y)
                    });
                }
            }
        }
    },

    shift: (x, y, mode, pawn) => {
        if (!selectedPiece) {
            console.log("셀피없음");
            return;
        }
        if (x < 0 || x > 7 || y < 0 || y > 7) return;

        const parentDiv = document.querySelector(
            `div[data-x="${x}"][data-y="${y}"]`
        );
        if (!parentDiv) return;

        const selectedColor =
            selectedPiece.dataset.color?.replace(/^tx/, '');

        const piece = parentDiv.querySelector(".piece");
        if (!piece) return;
        const whattp = piece.dataset.type

        if (piece === selectedPiece) return;
        if (mode == 0) {
            console.log("mode 0")
            if (whattp == pawn && pawn !== null) return;
        }
        else if (mode == 1) {
            console.log("mode 1")
            const colorKey = piece.dataset.color?.replace(/^tx/, '');
            if (colorKey !== selectedColor) return;
            if (whattp == pawn && pawn !== null) return;
        }
        else if (mode == 2) {
            console.log("mode 2")
            const colorKey = piece.dataset.color?.replace(/^tx/, '');
            if (colorKey === selectedColor) return;
            if (whattp == pawn && pawn !== null) return;
        }

        addMove(parentDiv, {
            kind: "shift",   // CSS 클래스 suffix
            exec: () => handleShift(x, y)
        });
    },

    shiftjump: (x, y, x2, y2, x3, y3, mode) => {
        if (!selectedPiece) {
            console.log("셀피없음");
            return;
        }
        if (x < 0 || x > 7 || y < 0 || y > 7) return;

        let parentDiv = document.querySelector(
            `div[data-x="${x}"][data-y="${y}"]`
        );
        if (!parentDiv) return;

        let selectedColor =
            selectedPiece.dataset.color?.replace(/^tx/, '');

        let piece = parentDiv.querySelector(".piece");


        if (!piece) return;
        if (piece === selectedPiece) return;
        if (mode == 0) {
            console.log("mode 0")
        }
        else if (mode == 1) {
            console.log("mode 1")
            let colorKey = piece.dataset.color?.replace(/^tx/, '');
            if (colorKey === selectedColor) return;
        }
        else if (mode == 2) {
            console.log("mode 2")
            let colorKey = piece.dataset.color?.replace(/^tx/, '');
            if (colorKey !== selectedColor) return;
        }

        if (!selectedPiece) {
            console.log("셀피없음");
            return;
        }

        x2 = x2 + selectedX
        y2 = y2 + selectedY


        const parentDiv2 = document.querySelector(
            `div[data-x="${x2}"][data-y="${y2}"]`
        );
        if (!parentDiv2) return;
        piece = parentDiv2.querySelector(".piece");
        if (!piece || selectedPiece == piece) {

            x3 = x3 + selectedX
            y3 = y3 + selectedY

            const parentDiv3 = document.querySelector(
                `div[data-x="${x3}"][data-y="${y3}"]`
            );
            if (!parentDiv3) return;
            piece = parentDiv3.querySelector(".piece");
            if (!piece || selectedPiece == piece) {

                addMove(parentDiv, {
                    kind: "take-fake",   // CSS 클래스 suffix
                });

                addMove(parentDiv2, {
                    kind: "jump-fake",   // CSS 클래스 suffix
                });

                console.log('sjjjjjjj', x, y, x2, y2, x3, y3)
                addMove(parentDiv3, {
                    kind: "shift-jump",
                    data: {
                        x1: x,
                        y1: y,
                        x2: x2,
                        y2: y2,
                        x3: x3,
                        y3: y3
                    },
                    exec: (node) => {
                        const d = node.dataset;
                        handleShiftJump(
                            +d.x1, +d.y1,
                            +d.x2, +d.y2,
                            +d.x3, +d.y3
                        );
                    }
                });
            }
        }
    },

    hold: (x, y) => {
        if (x < 0 || x > 7 || y < 0 || y > 7) return;

        console.log("Doing HOLD with", x, y);
        // 1. 새로운 p 태그 생성
        const newChild = document.createElement("div");
        newChild.setAttribute('class', 'move-node pause');
        // 2. 부모 div 찾기 (id가 parent인 경우)
        const parentDiv = document.querySelector(`div[data-x="${x}"][data-y="${y}"]`);

        // 3. 자식 태그로 추가
        parentDiv.appendChild(newChild);
    },

    block: (x, y) => {
        if (x < 0 || x > 7 || y < 0 || y > 7) return;

        console.log("Doing BLOCK with", x, y);
        // 1. 새로운 p 태그 생성
        const newChild = document.createElement("div");
        newChild.setAttribute('class', 'move-node block');
        // 2. 부모 div 찾기 (id가 parent인 경우)
        const parentDiv = document.querySelector(`div[data-x="${x}"][data-y="${y}"]`);

        // 3. 자식 태그로 추가
        parentDiv.appendChild(newChild);
    },

    stop: (s) => {
        return new Promise(resolve => {
            console.log("STOP for " + s + " seconds");
            setTimeout(() => {
                console.log("STOP finished");
                resolve();
            }, s * 1000);
        });
    },

    del: (x, y) => {
        console.log("Doing DELETE with", x, y);

        if (x === 'all') {
            for (let dy = 0; dy < 8; dy++) {
                for (let dx = 0; dx < 8; dx++) {
                    const ddiv = document.querySelector(`div[data-x="${dx}"][data-y="${dy}"]`);
                    ddiv.dataset.bpower = 0
                    ddiv.dataset.wpower = 0
                    ddiv.innerHTML = '';
                }
            }
        } else {
            const ddiv = document.querySelector(`div[data-x="${x}"][data-y="${y}"]`);
            if (ddiv) ddiv.innerHTML = '';
        }

        // 즉시 완료되므로 Promise 필요 없음
    },

    emp: (x, y) => {
        console.log("Doing EMP with", x, y);

        const newChild = document.createElement("div");
        newChild.setAttribute('class', 'emp');
        const parentDiv = document.querySelector(`div[data-x="${x}"][data-y="${y}"]`);
        parentDiv.appendChild(newChild);
    },

    longtakemove: (dx, dy) => {
        const cells = repeatRay(selectedX, selectedY, dx, dy);

        for (const c of cells) {

            // 1️⃣ 빈 칸 → 이동 가능
            if (!c.occupied) {
                handlers.takemove(c.x, c.y);
                continue;
            }

            // 2️⃣ 기물 있음
            if (c.enemy) {
                handlers.takemove(c.x, c.y);
            }

            // 3️⃣ 적이든 아군이든 여기서 중단
            break;
        }
    },

    longmove: (dx, dy) => {
        const cells = repeatRay(selectedX, selectedY, dx, dy);

        for (const c of cells) {

            // 1️⃣ 빈 칸 → 이동 가능
            if (!c.occupied) {
                handlers.move(c.x, c.y);
                continue;
            }

            // 2️⃣ 기물 있음
            if (c.enemy) {

            }

            // 3️⃣ 적이든 아군이든 여기서 중단
            break;
        }
    },

    longtake: (dx, dy) => {
        const cells = repeatRay(selectedX, selectedY, dx, dy);

        for (const c of cells) {

            // 1️⃣ 빈 칸 → 이동 가능
            if (!c.occupied) {
                continue;
            }

            // 2️⃣ 기물 있음
            if (c.enemy) {
                handlers.take(c.x, c.y);
            }

            // 3️⃣ 적이든 아군이든 여기서 중단
            break;
        }
    },

    longtakejump: (x, y) => {
        console.log(jnx, jny);

        jnx = jnx + x;
        jny = jny + y;

        console.log("eeee", x, y, jnx, jny);

        let cells = repeatRay(selectedX, selectedY, x, y);


        for (const c of cells) {

            // 1️⃣ 빈 칸 → 이동 가능
            if (!c.occupied) {
                continue;
            }

            // 2️⃣ 기물 있음
            if (c.enemy) {
                console.log("Doing TAKE with", c.x, c.y);
                // 1. 새로운 p 태그 생성
                newChild = document.createElement("div");
                newChild.setAttribute('class', 'move-node take-fake');
                // 2. 부모 div 찾기 (id가 parent인 경우)
                parentDiv = document.querySelector(`div[data-x="${c.x}"][data-y="${c.y}"]`);
                jcx = c.x
                jcy = c.y
                // 3. 자식 태그로 추가
                parentDiv.appendChild(newChild);

                let cells = repeatRay(jcx, jcy, x, y);

                for (const c of cells) {

                    // 1️⃣ 빈 칸 → 이동 가능
                    if (!c.occupied) {
                        console.log("Doing JMUP with", c.x, c.y);
                        // 1. 새로운 p 태그 생성
                        newChild = document.createElement("div");
                        newChild.setAttribute('class', 'move-node take-jump-long');
                        newChild.setAttribute('data-tx', jcx);
                        newChild.setAttribute('data-ty', jcy);
                        // 2. 부모 div 찾기 (id가 parent인 경우)
                        parentDiv = document.querySelector(`div[data-x="${c.x}"][data-y="${c.y}"]`);
                        // 3. 자식 태그로 추가
                        parentDiv.appendChild(newChild);
                        continue;
                    }

                    if (c.enemy) {
                        continue;
                    }

                    break;
                }
            }

            // 3️⃣ 적이든 아군이든 여기서 중단
            break;
        }



    },




    moveorigin: (dx, dy) => {
        if (selectedX == null || selectedY == null) {
            throw "__STOP_MOVEMENT__";
        }

        // 새 좌표 계산
        const tx = selectedX + dx;
        const ty = selectedY + dy;

        // 1) 체스판 범위를 벗어나는지 확인 (0 ~ 7)
        if (tx < 0 || tx > 7 || ty < 0 || ty > 7) {
            throw "__STOP_MOVEMENT__";
        }

        // 2) 이동하려는 칸에 기물이 있는지 확인 (멱 검사)
        const cell = document.querySelector(`div[data-x="${tx}"][data-y="${ty}"]`);
        if (!cell) {
            throw "__STOP_MOVEMENT__";
        }

        const piece = cell.querySelector(".piece");
        if (piece) {
            // 기물이 가로막고 있다면(멱) 이 경로의 행마 생성 중단
            throw "__STOP_MOVEMENT__";
        }

        origin = 1;
        selectedX = tx;
        selectedY = ty;

        console.log("ORIGIN moved to", selectedX, selectedY);
    },

    back: () => {
        if (selectedX == null || selectedY == null || pinx == null || piny == null) return;
        console.log(pinx, piny, "bbbbbbbbbbbbbbbbbbbbbbb")
        selectedX = pinx
        selectedY = piny
        origin = 0

        console.log("BACK to", selectedX, selectedY, pinx, piny);
    },

    make: (name, value) => {
        dslVars[name] = value;
        console.log("make" + name)
    },

    over: (name, value) => {
        dslVars[name] = value;
        console.log("over" + name + value + dslVars[name])
    },

    pp: (varName) => {
        let or = dslVars[varName]
        dslVars[varName] = dslVars[varName] + 1
        let re = dslVars[varName]
        console.log(or, re, "플플")
    },

    mm: (varName) => {
        let or = dslVars[varName]
        dslVars[varName] = dslVars[varName] - 1
        let re = dslVars[varName]
        console.log(or, re, "마마")
    },

    turn: (worb) => {
        turn = worb
    },


    if: async (what, varName, x, y, ant, el) => {
        if (what == 'pieceisthere' || what == 'pit') {
            x = x + selectedX;
            y = y + selectedY;
            if (x > 7 || x < 0 || y > 7 || y < 0) return;

            const cell = document.querySelector(`div[data-x="${x}"][data-y="${y}"]`);
            if (cell && cell.querySelector(".piece")) {
                dslVars[varName] = 1;
            }
        }

        if (what == 'lastmovepiece' || what == 'lmp') {
            if (lmplett === x && lmpletc === y) {
                dslVars[varName] = 1;
            }
        }

        if (what == 'run') {
            if (dslVars[varName] == x) {
                const calls = movementByType[y];
                if (!calls) return;

                for (const call of calls) {
                    let resolved = call.args ? call.args.map(resolveArg) : [];
                    let args;

                    if (["make", "over", "outvar", "pp", "mm"].includes(call.name) || call.name.startsWith("long") || call.name.startsWith("moveorigin") || call.name.startsWith("shiftall")) {
                        args = resolved;
                    } else {
                        args = resolved.map((v, i) => {
                            if (typeof v !== "number") return v;
                            if (i === 0) return selectedX + v;
                            if (i === 1) return selectedY + v;
                            return v;
                        });
                    }
                    if (handlers[call.name]) {
                        await handlers[call.name](...args);
                    }
                }
            }
        }

        if (what == 'thisisnotmoved' || what == 'tinm') {
            x = x + selectedX;
            y = y + selectedY;
            const parentDiv = document.querySelector(`div[data-x="${x}"][data-y="${y}"]`);
            if (!parentDiv) return;
            const piece = parentDiv.querySelector(".piece");
            if (piece && piece.dataset.un == 'unmove') {
                dslVars[varName] = 1;
            }
        }

        if (what == 'thisiswhatpiece' || what == 'tiwp') {
            x = x + selectedX;
            y = y + selectedY;
            const parentDiv = document.querySelector(`div[data-x="${x}"][data-y="${y}"]`);
            if (!parentDiv) return;
            const piece = parentDiv.querySelector(".piece");
            if (!piece) return;
            const wtp = piece.dataset.type;

            if (wtp == ant && !el) {
                dslVars[varName] = 1;
            }
            if (wtp == ant && el == '1') {
                if (piece.dataset.un == 'unmove') dslVars[varName] = 1;
            }
            if (wtp == ant && el == '0') {
                if (piece.dataset.un !== 'unmove') dslVars[varName] = 1;
            }
        }
    },


    outvar: (name) => {
        console.log("out" + ", " + name + ", " + dslVars[name])
    },


    fin: () => {
        throw "__STOP_MOVEMENT__";
    },


    set: (wb, wp, x, y, small) => {

        console.log(
            wb,
            wb.length,
            wb.split("").map(c => c.charCodeAt(0))
        );

        if (wb == 'txw') {
            // 1. 새로운 p 태그 생성
            const newChild = document.createElement("h1");
            newChild.innerText = wp
            console.log(wp)
            newChild.setAttribute('class', 'txw');
            if (small == 1) {
                newChild.setAttribute('class', 'smalltxw');
            }
            newChild.classList.add("piece");
            newChild.dataset.color = wb;
            newChild.dataset.type = wp;
            // 2. 부모 div 찾기 (id가 parent인 경우)
            const parentDiv = document.querySelector(`div[data-x="${x}"][data-y="${y}"]`);

            // 3. 자식 태그로 추가
            parentDiv.appendChild(newChild);
        }
        else if (wb == 'txb') {
            // 1. 새로운 p 태그 생성
            const newChild = document.createElement("h1");
            newChild.innerText = wp
            newChild.setAttribute('class', 'txb');
            if (small == 1) {
                newChild.setAttribute('class', 'smalltxb');
            }
            newChild.classList.add("piece");
            newChild.dataset.color = wb;
            newChild.dataset.type = wp;
            // 2. 부모 div 찾기 (id가 parent인 경우)
            const parentDiv = document.querySelector(`div[data-x="${x}"][data-y="${y}"]`);

            // 3. 자식 태그로 추가
            parentDiv.appendChild(newChild);
        }

        else {
            console.log("Doing place new piece with", x, y);
            // 1. 새로운 p 태그 생성
            const newChild = document.createElement("img");
            newChild.classList.add("piece");
            newChild.dataset.color = wb;
            newChild.dataset.type = wp;

            // 2. 부모 div 찾기 (id가 parent인 경우)
            const parentDiv = document.querySelector(`div[data-x="${x}"][data-y="${y}"]`);
            // 3. 자식 태그로 추가
            parentDiv.appendChild(newChild);

            console.log("셋", wb, wp)
            // set 함수 내부 (newChild 생성 후)
            newChild.src = pieceSrc[wb][wp];

            // 💡 이동하는 기물의 강화(부스트) 및 스타일 승계
            // set 및 uset 함수 내부 (newChild 생성 후)
            if (selectedPiece) {
                // 💡 selectedPiece에 존재하는 모든 dataset 속성(bonusAtk, bonusDef 등)을 동적으로 승계
                for (const key in selectedPiece.dataset) {
                    if (key.startsWith("bonus")) {
                        newChild.dataset[key] = selectedPiece.dataset[key];
                    }
                }
                newChild.style.filter = selectedPiece.style.filter;
                newChild.style.boxShadow = selectedPiece.style.boxShadow;
            }

            parentDiv.dataset.bpower = 0
            parentDiv.dataset.wpower = 0

        }
    },

    uset: (wb, wp, x, y) => {

        console.log(
            wb,
            wb.length,
            wb.split("").map(c => c.charCodeAt(0))
        );

        if (wb == 'txw') {
            console.log("Doing BLOCK with", x, y);
            // 1. 새로운 p 태그 생성
            const newChild = document.createElement("h1");
            newChild.innerText = wp
            newChild.setAttribute('class', 'txw');
            newChild.setAttribute('data-un', 'unmove');
            newChild.classList.add("piece");
            newChild.dataset.color = wb;
            newChild.dataset.type = wp;
            // 2. 부모 div 찾기 (id가 parent인 경우)
            const parentDiv = document.querySelector(`div[data-x="${x}"][data-y="${y}"]`);

            // 3. 자식 태그로 추가
            parentDiv.appendChild(newChild);
        }
        else if (wb == 'txb') {
            console.log("Doing BLOCK with", x, y);
            // 1. 새로운 p 태그 생성
            const newChild = document.createElement("h1");
            newChild.innerText = wp
            newChild.setAttribute('class', 'txb');
            newChild.setAttribute('data-un', 'unmove');
            newChild.classList.add("piece");
            newChild.dataset.color = wb;
            newChild.dataset.type = wp;
            // 2. 부모 div 찾기 (id가 parent인 경우)
            const parentDiv = document.querySelector(`div[data-x="${x}"][data-y="${y}"]`);

            // 3. 자식 태그로 추가
            parentDiv.appendChild(newChild);
        }

        else {
            console.log("Doing place new piece with", x, y);
            // 1. 새로운 p 태그 생성
            const newChild = document.createElement("img");
            newChild.setAttribute('data-un', 'unmove');
            newChild.classList.add("piece");
            newChild.dataset.color = wb;
            newChild.dataset.type = wp;

            // 2. 부모 div 찾기 (id가 parent인 경우)
            const parentDiv = document.querySelector(`div[data-x="${x}"][data-y="${y}"]`);
            // 3. 자식 태그로 추가
            parentDiv.appendChild(newChild);

            const pieceSrc = {
                w: {
                    k: 'https://lab.en-passant.org/pieces/w_king.svg',
                    q: 'https://lab.en-passant.org/pieces/w_queen.svg',
                    r: 'https://lab.en-passant.org/pieces/w_rook.svg',
                    b: 'https://lab.en-passant.org/pieces/w_bishop.svg',
                    n: 'https://lab.en-passant.org/pieces/w_knight.svg',
                    p: 'https://lab.en-passant.org/pieces/w_pawn.svg',
                    m: 'https://lab.en-passant.org/pieces/w_test2.svg'
                },
                b: {
                    k: 'https://lab.en-passant.org/pieces/b_king.svg',
                    q: 'https://lab.en-passant.org/pieces/b_queen.svg',
                    r: 'https://lab.en-passant.org/pieces/b_rook.svg',
                    b: 'https://lab.en-passant.org/pieces/b_bishop.svg',
                    n: 'https://lab.en-passant.org/pieces/b_knight.svg',
                    p: 'https://lab.en-passant.org/pieces/b_pawn.svg'
                }
            };

            console.log("셋", wb, wp)
            newChild.src = pieceSrc[wb][wp];

        }
    },
    // 여기처럼 추가만 하면 됨
    // jump: (h) => { ... }
    // attack: (target) => { ... }
};

// --- 3) 명령어 실행 ---
async function runCommands(input) {
    const commands = parseCalls(input);

    try {
        for (const { name, args } of commands) {
            if (!handlers[name]) continue;

            let finalArgs;

            if (NO_RESOLVE_COMMANDS.has(name)) {
                // 🔥 변수 치환 안 함
                finalArgs = args;
            } else {
                // 🔥 기존대로 변수 치환
                finalArgs = args.map(resolveArg);
            }

            await handlers[name](...finalArgs);
        }
    } catch (e) {
        if (e !== "__STOP_MOVEMENT__") {
            throw e; // 진짜 에러는 다시 던짐
        }
        // __STOP_MOVEMENT__인 경우 조용히 종료 (무시)
    }

    console.log("runCommands 끝");
}




const State = {
    IDLE: "idle",
    PROMOTION: "promotion"
};

let currentState = State.IDLE;

const shopPanel = document.getElementById("shopPanel");

shopPanel.onclick = (e) => {
    const button = e.target.closest(".shop-buy-button");

    if (!button || !shopPanel.contains(button)) return;
    if (placementMode || itemMode) return;

    const pieceType = button.dataset.piece;
    const price = Number(button.dataset.price);

    const catalogItem = SHOP_CATALOG.find(i => i.piece === pieceType);

    if (playerGold < price) {
        alert("자금이 부족합니다!");
        return;
    }

    // 💡 아이템인 경우
    if (catalogItem && catalogItem.isItem) {
        playerGold -= price; // 골드 차감
        document.getElementById("playerGold").innerText = playerGold;

        itemMode = true;
        selectedItemType = pieceType; // 💡 선택된 아이템 타입 저장

        const td = document.getElementById("turn");
        td.innerText = `${catalogItem.symbol} ${catalogItem.statName || "강화"}할 아군 기물 선택`;
        return;
    }

    // 기존 기물 구매 및 배치 모드 (startPiecePlacement 내부에서 골드 차감 처리됨)
    startPiecePlacement(pieceType, price);
};

chessboard.addEventListener("click", async (e) => {
    if (currentState === State.PROMOTION) return;

    const piece = e.target.closest(".piece");
    const moveNode = e.target.closest(".move-node");

    console.log("board click");

    // 공통 좌표 추출 함수
    function getXY(el) {
        const cell = el.closest("div[data-x][data-y]");
        return cell ? [+cell.dataset.x, +cell.dataset.y] : null;
    }

    // ⚔️ 아이템 사용 모드일 때 아군 기물 클릭 처리
    if (itemMode) {
        if (!piece) return;
        const color = piece.dataset.color.replace(/^tx/, '');

        if (color !== 'w') {
            alert("아군 기물에만 사용할 수 있습니다!");
            return;
        }

        const catalogItem = SHOP_CATALOG.find(i => i.piece === selectedItemType);

        if (catalogItem && catalogItem.statKey) {
            const statKey = catalogItem.statKey;
            const boostValue = catalogItem.value || 2;
            const currentBonus = Number(piece.dataset[statKey] || 0);

            piece.dataset[statKey] = currentBonus + boostValue;

            // 💡 여러 강화(공격력, 방어력 등)를 동시에 받았을 때 스타일이 덮어씌워지지 않도록 처리
            if (statKey === "bonusAtk") {
                piece.dataset.atkStyle = catalogItem.itemStyle;
            } else if (statKey === "bonusDef") {
                piece.dataset.defStyle = catalogItem.itemStyle;
            }

            // 공격력과 방어력 필터를 조합하여 적용
            let combinedFilter = "";
            if (piece.dataset.atkStyle) combinedFilter += piece.dataset.atkStyle + " ";
            if (piece.dataset.defStyle) combinedFilter += piece.dataset.defStyle;
            piece.style.filter = combinedFilter.trim();

            alert(`${catalogItem.symbol} 기물의 ${catalogItem.statName}이(가) 강화되었습니다! (${catalogItem.statName} +${boostValue})`);
        }

        itemMode = false;
        selectedItemType = null;
        document.getElementById("turn").innerText = "백턴";
        return;
    }

    if (placementMode) {
        const cell = e.target.closest("div[data-x][data-y]");

        if (!cell) return;

        const x = Number(cell.dataset.x);
        const y = Number(cell.dataset.y);

        if (y > 3) {
            alert("4랭크보다 위쪽에는 기물을 배치할 수 없습니다!");
            return;
        }

        if (cell.querySelector(".piece")) {
            console.log("이미 기물이 있는 칸입니다.");
            return;
        }

        await queueMove({
            kind: "place",
            color: turn,
            pieceType: selectedShopPiece,
            x,
            y,
            small: 0
        });

        placementMode = false;
        selectedShopPiece = null;

        const td = document.getElementById("turn");
        td.innerText = "백턴"

        return;
    }

    // 1️⃣ 기물 클릭
    if (piece) {
        const pos = getXY(piece);
        if (!pos) return;
        const [x, y] = pos;
        jnx = x
        jny = y
        handlePieceClick(piece, x, y);
        return;
    }

    // 2️⃣ 이동 / 잡기 이동 클릭
    if (moveNode) {

        const pos = getXY(moveNode);
        if (!pos) return;
        const [x, y] = pos;

        if (moveNode.classList.contains("take-move")) {
            await queueMove({
                piece: selectedPiece,
                x,
                y,
                exec: handleTakeMove
            });
            handleTxwPiece(0, 0, 0, 'end');
        }
        else if (moveNode.classList.contains("move")) {
            await queueMove({
                piece: selectedPiece,
                x,
                y,
                exec: handleTakeMove
            });
            handleTxwPiece(0, 0, 0, 'end');
        }
        else if (moveNode.classList.contains("take")) {
            await queueMove({
                piece: selectedPiece,
                x,
                y,
                exec: handleTakeMove
            });
            handleTxwPiece(0, 0, 0, 'end');
        }
        else if (moveNode.classList.contains("catch")) {
            handleCatch(x, y);
            handleTxwPiece(0, 0, 0, 'end');
        }
        else if (moveNode.classList.contains("shift")) {
            handleShift(x, y);
            handleTxwPiece(0, 0, 0, 'end');
        }
        else if (moveNode.classList.contains("take-jump")) {
            handleJump(x, y);
            handleTxwPiece(0, 0, 0, 'end');
        }
        else if (moveNode.classList.contains("take-jump-long")) {
            const jxx = moveNode.dataset.tx
            const jxy = moveNode.dataset.ty
            handleJumplong(x, y, jxx, jxy);
            handleTxwPiece(0, 0, 0, 'end');
        }
        else if (moveNode.classList.contains("shift-jump")) {
            const sjx1 = moveNode.dataset.x1
            const sjy1 = moveNode.dataset.y1
            const sjx2 = moveNode.dataset.x2
            const sjy2 = moveNode.dataset.y2
            const sjx3 = moveNode.dataset.x3
            const sjy3 = moveNode.dataset.y3

            handleShiftjump(sjx1, sjy1, sjx2, sjy2, sjx3, sjy3);
            handleTxwPiece(0, 0, 0, 'end');
        }
        else if (moveNode.classList.contains("take-fake")) {
            if (turn == 'w') {
                console.log("이제 흑턴");
                const td = document.getElementById("turn");
                td.innerText = "흑턴"
            }
            else if (turn == 'b') {
                console.log("이제 백턴");
                const td = document.getElementById("turn");
                td.innerText = "백턴"
            }
        }
        else if (moveNode.classList.contains("jump-fake")) {
            if (turn == 'w') {
                console.log("이제 흑턴"); leMove
                const td = document.getElementById("turn");
                td.innerText = "흑턴"
            }
            else if (turn == 'b') {
                console.log("이제 백턴");
                const td = document.getElementById("turn");
                td.innerText = "백턴"
            }
        }
    }

    else {
        delMoves()
    }
});

let whitep;

function killPiece(x, y) {

    // 기존 제거
    delpieces(x, y);

    // 예약기물이라면 예약 취소
    for (const queue of [whiteQueue, blackQueue]) {

        for (let i = queue.length - 1; i >= 0; i--) {

            const m = queue[i];

            if (m.toX == x && m.toY == y) {

                if (m.piece && document.body.contains(m.piece)) {
                    m.piece.style.visibility = "";
                    m.piece.classList.remove("reserved");
                }

                queue.splice(i, 1);
            }
        }
    }

    // 예약칸 갱신
    rebuildReservedCells();
}

async function handleTakeMove(x, y) {
    const type = selectedPiece.dataset.type;
    const color = selectedPiece.dataset.color;

    console.log(x, y, selectedX, selectedY, type, color);

    delMoves();

    const cell = document.querySelector(
        `div[data-x="${x}"][data-y="${y}"]`
    );

    const defender = cell?.querySelector(".piece");

    if (defender) {
        const result = await canCapture(selectedPiece, defender);

        if (!result) {
            delMoves();
            return;
        }
    }

    // 💡 플레이어가 이동/공격하려는 목적지(x, y)가 흑 AI의 예측 경로인지 검사
    checkAndTriggerInterception(x, y);

    killPiece(x, y);

    if (color === 'w' && type === 'p' && y === 7) {
        // ... (기존 승진 로직 유지)
        let e4 = Math.random() * 15;
        if (e4 > -1) force = `del(${selectedX}, ${selectedY})set(${color}, n,${x}, ${y})`;
        if (e4 > 3) force = `del(${selectedX}, ${selectedY})set(${color}, b,${x}, ${y})`;
        if (e4 > 5) force = `del(${selectedX}, ${selectedY})set(${color}, r,${x}, ${y})`;
        if (e4 > 9) force = `del(${selectedX}, ${selectedY})set(${color}, q,${x}, ${y})`;
        fmove();
        return;
    }

    if (color === 'b' && type === 'p' && y === 0) {
        // ... (기존 흑 폰 승진 로직 유지)
        let e4 = Math.random() * 15;
        if (e4 > -1) force = `del(${selectedX}, ${selectedY})set(${color}, n,${x}, ${y})`;
        if (e4 > 3) force = `del(${selectedX}, ${selectedY})set(${color}, b,${x}, ${y})`;
        if (e4 > 5) force = `del(${selectedX}, ${selectedY})set(${color}, r,${x}, ${y})`;
        if (e4 > 9) force = `del(${selectedX}, ${selectedY})set(${color}, q,${x}, ${y})`;
        fmove();
    } else {
        force = `del(${selectedX}, ${selectedY})set(${color}, ${type},${x}, ${y})`;
        fmove();
    }
}

async function handleMove(x, y) {
    console.log("handleMove 직접 호출");
    handleTakeMove(x, y);
}

async function handleTake(x, y) {
    handleTakeMove(x, y);
}

function handleJumplong(x, y, jxx, jxy) {
    const type = selectedPiece.dataset.type;
    const color = selectedPiece.dataset.color;
    console.log(x, y, selectedX, selectedY, type, color)
    delMoves()
    force = `del(${selectedX}, ${selectedY})del(${jxx}, ${jxy})`
    fmove()
    force = `set(${color}, ${type}, ${x}, ${y})`
    fmove()
}

function handleJump(x, y) {
    const type = selectedPiece.dataset.type;
    const color = selectedPiece.dataset.color;
    console.log(x, y, selectedX, selectedY, type, color, jnx, jny)
    delMoves()
    delpieces(x, y)
    force = `del(${selectedX}, ${selectedY})del(${jnx}, ${jny})set(${color}, ${type}, ${jx}, ${jy})`
    fmove()
}


function handleCatch(x, y) {
    const type = selectedPiece.dataset.type;
    const color = selectedPiece.dataset.color;
    console.log(x, y, selectedX, selectedY, type, color)
    delMoves()
    delpieces(x, y)
}

function handleShift(x, y) {
    const type = selectedPiece.dataset.type;
    const color = selectedPiece.dataset.color;
    const parentDiv = document.querySelector(
        `div[data-x="${x}"][data-y="${y}"]`
    );
    if (!parentDiv) return;

    const anpiece = parentDiv.querySelector(".piece");
    const antype = anpiece.dataset.type;
    const ancolor = anpiece.dataset.color;
    console.log(x, y, selectedX, selectedY, type, color, ancolor, antype + ' ㄷㄷㄷㄷㄷ')

    delMoves()
    delpieces(x, y)
    force = `del(${y}, ${x})set(${ancolor}, ${antype},${selectedX}, ${selectedY})`
    fmove()
    if (antype === "p" && ancolor === "w" && selectedY === 7) {
        startPromotion(selectedX, selectedY, ancolor);
    }
    // 검은색 폰이 0행(1번째 줄) 도달
    if (antype === "p" && ancolor === "b" && selectedY === 0) {
        startPromotion(selectedX, selectedY, ancolor);
    }
    force = `del(${selectedX}, ${selectedY})set(${color}, ${type}, ${x}, ${y})`
    fmove()
}

function handleShiftjump(sjx1, sjy1, sjx2, sjy2, sjx3, sjy3) {

    console.log("sj", sjx1, sjy1, sjx2, sjy2, sjx3, sjy3)

    const type = selectedPiece.dataset.type;
    const color = selectedPiece.dataset.color;



    let parentDiv = document.querySelector(
        `div[data-x="${sjx1}"][data-y="${sjy1}"]`
    );
    if (!parentDiv) return;
    let tagpiece = parentDiv.querySelector(".piece")
    let tagtype = tagpiece.dataset.type
    let tagcolor = tagpiece.dataset.color

    force = `del(${selectedX}, ${selectedY})`
    fmove()
    force = `del(${sjx1}, ${sjy1})set(${tagcolor}, ${tagtype}, ${sjx2}, ${sjy2})`
    fmove()
    force = `set(${color}, ${type}, ${sjx3}, ${sjy3})`
    fmove()
}

async function handlePieceClick(piece, x, y) {
    const color = piece.dataset.color;
    const type = piece.dataset.type;


    if (reservedPieces.has(piece)) {
        console.log("예약된 기물");
        return;
    }

    selectedPiece = piece;

    selectedX = x;
    selectedY = y;

    if (color == 'w' && turn == 'b' || color == 'txw' && turn == 'b') {
        console.log("백선 흑턴");
        return;
    }
    if (color == 'b' && turn == 'w' || color == 'txb' && turn == 'w') {
        console.log("흑선 백턴");
        return;
    }

    pinx = x;
    piny = y;

    console.log("기물:", color, type, "위치:", x, y);
    pinx = x
    piny = y

    if (type === "k") {
        console.log("킹");
        delMoves()
        selectedX = x
        selectedY = y
        force = `takemove(${x + 1}, ${y})takemove(${x - 1}, ${y})takemove(${x}, ${y + 1})takemove(${x}, ${y - 1})takemove(${x + 1}, ${y + 1})takemove(${x + 1}, ${y - 1})takemove(${x - 1}, ${y + 1})takemove(${x - 1}, ${y - 1})make(kingmove,0)if(tinm,kingmove,0,0)if(run,kingmove,1,ko)over(kingmove,0)`
        await fmove()
        removeReservedMoves();
    }
    else if (type === "q") {
        console.log("퀸")
        delMoves()
        selectedX = x
        selectedY = y
        force = `longtakemove(1, 0)longtakemove(-1, 0)longtakemove(0, 1)longtakemove(0, -1)longtakemove(1, 1)longtakemove(1, -1)longtakemove(-1, 1)longtakemove(-1, -1)`
        await fmove()
        removeReservedMoves();
    }
    else if (type === "r") {
        console.log("룩")
        delMoves()
        selectedX = x
        selectedY = y
        force = `longtakemove(1, 0)longtakemove(-1, 0)longtakemove(0, 1)longtakemove(0, -1)`
        await fmove()
        removeReservedMoves();
    }
    else if (type === "b") {
        console.log("비숍")
        delMoves()
        selectedX = x
        selectedY = y
        force = `longtakemove(1, 1)longtakemove(1, -1)longtakemove(-1, 1)longtakemove(-1, -1)`
        await fmove()
        removeReservedMoves();
    }
    else if (type === "n") {
        console.log("나이트")
        delMoves()
        selectedX = x
        selectedY = y
        // 불필요한 마지막 괄호 제거
        force = `takemove(${x + 2}, ${y + 1})takemove(${x - 2}, ${y + 1})takemove(${x + 1}, ${y + 2})takemove(${x + 1}, ${y - 2})takemove(${x + 2}, ${y - 1})takemove(${x - 2}, ${y - 1})takemove(${x - 1}, ${y + 2})takemove(${x - 1}, ${y - 2})`
        await fmove()
        removeReservedMoves();
    }
    else if (type === "p") {
        console.log("폰")
        delMoves()
        selectedX = x
        selectedY = y
        if (color === 'w') {
            force = `make(wp,0)move(${x}, ${y + 1})take(${x + 1}, ${y + 1})take(${x - 1}, ${y + 1})if(tinm,wp,0,0)if(run,wp,1,wpm)`
            await fmove()
            removeReservedMoves();
        }
        else {
            // wp -> bp 로 수정 및 불필요한 괄호 제거
            force = `make(bp,0)move(${x}, ${y - 1})take(${x + 1}, ${y - 1})take(${x - 1}, ${y - 1})if(tinm,bp,0,0)if(run,bp,1,bpm)`
            await fmove()
            removeReservedMoves();
        }
    }
    else {
        console.log("엘스에 걸림");
        handleTxwPiece(x, y, piece, type);
    }

    lmplett = type
    lmpletc = color.replace(/^tx/, '')

    console.log("handlePieceClick 끝");
}

async function fmove() {
    return await runCommands(force);
}

async function callrc(text) {

    text = stripMovementBlocks(text)

    try {
        await runCommands(text);
    } catch (e) {
        if (e !== "__STOP_MOVEMENT__") {
            throw e; // 진짜 에러는 다시 던짐
        }
        // stop()이면 조용히 종료
    }
}

function repeatRay(fromX, fromY, dx, dy) {

    if (origin == 0 || origin == 1) {
        if (!selectedPiece) return [];

        const cells = [];

        let x = fromX + (origin == 0 ? dx : 0);
        let y = fromY + (origin == 0 ? dy : 0);

        while (x >= 0 && x < 8 && y >= 0 && y < 8) {

            const cell = document.querySelector(
                `div[data-x="${x}"][data-y="${y}"]`
            );

            if (!cell) break;

            const piece = cell.querySelector(".piece");

            if (!piece) {
                cells.push({ x, y, occupied: false });
            }
            else {
                // 이동 예약된 기물인지 확인
                const isReserved = reservedPieces.has(piece);

                // 예약된 기물은 현재 위치에서 통과
                if (isReserved) {
                    x += dx;
                    y += dy;
                    continue;
                }

                const enemy =
                    piece.dataset.color &&
                    selectedPiece.dataset.color &&
                    piece.dataset.color !== selectedPiece.dataset.color;

                cells.push({
                    x,
                    y,
                    occupied: true,
                    enemy
                });

                break;
            }

            x += dx;
            y += dy;
        }

        return cells;
    }

}









function delMoves() {
    document.querySelectorAll(".move-node").forEach(n => n.remove());

    generatedMoves = [];

    document.querySelectorAll("[data-x][data-y]").forEach(cell => {
        delete cell._moves;
        delete cell._activeMove;
    });
}


function delpieces(x, y) {
    const cell = document.querySelector(
        `div[data-x="${x}"][data-y="${y}"]`
    );
    if (!cell) return;

    const piece = cell.querySelector(".piece");
    if (piece) {
        // 플레이어(백)가 흑 기물을 잡았을 때 상점 코스트 절반 지급
        if (selectedPiece && selectedPiece.dataset.color === 'w' && piece.dataset.color === 'b') {
            const defType = piece.dataset.type;
            const catalogItem = SHOP_CATALOG.find(item => item.piece === defType);
            const price = catalogItem ? catalogItem.price : 0;
            const reward = Math.floor(price / 2);

            if (reward > 0) {
                playerGold += reward;
                const goldElement = document.getElementById("playerGold");
                if (goldElement) {
                    goldElement.innerText = playerGold;
                }
                console.log(`상대 기물 격파 보상: +${reward} 골드 획득!`);
            }
        }

        piece.remove();

        // 💡 기물이 제거된 직후 게임 종료 조건 검사 실행
        checkGameEnd();
    }
}

function promotion(x, y) {

    console.log("승진중")

    const parentDiv = document.querySelector(`div[data-x="${x}"][data-y="${y}"]`);
    if (!parentDiv) return;

    const piece = parentDiv.querySelector(".piece");

    // 흰색 폰이 7행(8번째 줄) 도달
    if (piece.dataset.type === "p" && piece.dataset.color === "w" && y === 7) {
        startPromotion(piece, x, y);
    }
    // 검은색 폰이 0행(1번째 줄) 도달
    else if (piece.dataset.type === "p" && piece.dataset.color === "b" && y === 0) {
        startPromotion(piece, x, y);
    }
}

function startPromotion(x, y, color) {
    const pieces = ['q', 'r', 'b', 'n'];
    let index = 0;

    // 체스판 칸 기준으로 위치 계산
    const cell = document.querySelector(`div[data-x="${x}"][data-y="${y}"]`);
    if (!cell) return;

    const rect = cell.getBoundingClientRect();

    const container = document.createElement("div");
    container.classList.add("promotion-container");
    container.style.position = "absolute";
    container.style.top = `${rect.top}px`;
    container.style.left = `${rect.left}px`;
    container.style.display = "flex";
    container.style.gap = "2px"; // 버튼 간 간격
    document.body.appendChild(container);

    currentState = State.PROMOTION; // 선택 중 다른 클릭 차단

    // 버튼 생성 함수
    const createButton = (p) => {
        const btn = document.createElement("button");
        btn.style.width = "70px";
        btn.style.height = "70px";
        btn.style.fontSize = "20px";
        btn.style.fontWeight = "bold";
        btn.innerText = p;
        btn.onclick = () => {
            delpieces(x, y);
            force = `set(${color},${p},${x},${y})`;
            fmove();

            clearInterval(interval); // 반복 종료
            container.remove();      // UI 제거
            currentState = State.IDLE; // 상태 복귀
        }
        container.appendChild(btn);
    }

    // 1️⃣ 첫 버튼 즉시 생성
    createButton(pieces[index]);
    index = (index + 1) % pieces.length;

    // 2️⃣ 이후 3초마다 교체
    const interval = setInterval(() => {
        container.innerHTML = "";
        createButton(pieces[index]);
        index = (index + 1) % pieces.length;
    }, 1500);
}



function removePromotionUI() {
    document.querySelectorAll(".promotion-option").forEach(el => el.remove());
}

function handleTxwPiece(x, y, piece, type) {
    selectedPiece = piece;
    selectedX = x;
    selectedY = y;
    delMoves();

    console.log("현재 기물 타입:", type);
    console.log("전체 movementByType:", movementByType);

    const calls = movementByType[type];
    if (!calls) return;
    console.log("헨들 도착");

    // 명령어를 브랜치(방향)별로 안전하게 실행
    for (const call of calls) {
        if (!handlers[call.name]) continue;

        let args;

        if (call.name.startsWith("make") || call.name.startsWith("over") || call.name.startsWith("outvar") || call.name.startsWith("pp")) {
            args = call.args;
        }
        else if (call.name.startsWith("long") || call.name.startsWith("moveorigin") || call.name.startsWith("shiftall")) {
            args = call.args.map(resolveArg);
        }
        else {
            const resolved = call.args.map(resolveArg);
            args = resolved.map((v, i) => {
                if (typeof v !== "number") return v;
                if (i === 0) return selectedX + v;
                if (i === 1) return selectedY + v;
                return v;
            });
        }

        // 🔥 각 핸들러 실행 시 __STOP_MOVEMENT__ 예외를 개별 처리
        try {
            handlers[call.name](...args);
        } catch (e) {
            if (e === "__STOP_MOVEMENT__") {
                // moveorigin 등이 막혀서 멈춘 경우, 
                // 다음 back()이 나올 때까지 또는 다음 방향으로 넘어가기 위해 상태를 원복하거나 스킵
                // (만약 back 명령어가 아니라면 강제로 원점으로 돌리는 안전장치가 필요할 수 있습니다)
                console.log("해당 방향 행마 중단:", call.name);
            } else {
                throw e; // 진짜 에러는 다시 던짐
            }
        }
    }
}

function resolveArg(arg) {
    if (arg && typeof arg === "object" && arg.raw) {
        return arg.raw; // 🔥 무조건 문자열
    }
    if (arg && typeof arg === "string" && arg in dslVars) {
        return dslVars[arg];
    }
    return arg;
}

function yesturn() {
    turn = 'w'
    const td = document.getElementById("turn");
    td.innerText = "백턴"
    makeBlackPlan()
}

handlers.haspiece = (x, y) => {
    const cell = document.querySelector(
        `div[data-x="${x}"][data-y="${y}"]`
    );
    if (!cell) return false;

    return !!cell.querySelector(".piece");
};

function stripMovementBlocks(code) {
    return code.replace(
        /newmovementfor\([\s\S]*?\)\s*{[\s\S]*?}/g,
        ""
    );
}

function addMove(cell, { kind, exec, data }) {

    const x = Number(cell.dataset.x);
    const y = Number(cell.dataset.y);

    //------------------------------------
    // 예약된 칸이면 행마 생성 금지
    //------------------------------------

    if (reservedCells.has(`${x},${y}`))
        return null;

    //------------------------------------
    // 같은 종류 행마 중복 생성 금지
    //------------------------------------

    if (!cell._moves) {
        cell._moves = [];
        cell._activeMove = 0;
    }

    if (
        cell._moves.some(m =>
            m.node.classList.contains(kind)
        )
    ) {
        return null;
    }

    //------------------------------------

    const index = cell._moves.length;

    const node = document.createElement("div");
    node.className = `move-node ${kind}`;
    node.style.display = "none";

    if (data) {
        for (const [k, v] of Object.entries(data))
            node.dataset[k] = v;
    }

    cell.appendChild(node);

    const move = {
        piece: selectedPiece,
        node,
        exec
    };

    cell._moves.push(move);

    generatedMoves.push({
        piece: selectedPiece,
        cell,
        node,
        exec
    });

    if (index === 0)
        node.style.display = "block";

    node.addEventListener("contextmenu", e => {

        e.preventDefault();

        const moves = cell._moves;

        if (moves.length <= 1)
            return;

        moves[cell._activeMove].node.style.display = "none";

        cell._activeMove =
            (cell._activeMove + 1) % moves.length;

        moves[cell._activeMove].node.style.display = "block";

    });

    return node;
}


function rebuildReservedCells() {

    reservedCells.clear();

    const queue = (turn === "w") ? whiteQueue : blackQueue;

    for (const move of queue) {

        reservedCells.set(`${move.x},${move.y}`, move);

    }

}

async function showCombatResult(attacker, defender, atk, def, success) {
    const board = document.querySelector("#chessboard");
    if (!board) return Promise.resolve();

    // 1. 체스판 타격 흔들림 효과 및 기물 하이라이트
    board.classList.remove("board-shake");
    void board.offsetWidth; // 리플로우 강제 (애니메이션 재실행)
    board.classList.add("board-shake");

    attacker.style.outline = "4px solid #ff4444";
    defender.style.outline = "4px solid #4488ff";

    // 기물 이름 가져오기 (SHOP_CATALOG 연동)
    const getDisplayName = (piece) => {
        const type = piece.dataset.type;
        if (type === 'k') return "킹 ♚";
        const item = SHOP_CATALOG.find(i => i.piece === type);
        return item ? `${item.name} (${item.symbol})` : type;
    };

    const atkName = getDisplayName(attacker);
    const defName = getDisplayName(defender);
    const atkStat = pieceStat[attacker.dataset.type];
    const defStat = pieceStat[defender.dataset.type];

    // 상성 텍스트
    let matchupBadge = `<span style="color:#aaa; font-size:12px;">상성 보정 없음</span>`;
    if (atk.matchup > 0) {
        matchupBadge = `<span style="color:#66e39a; font-weight:bold; font-size:13px;">🔥 상성 우위 (+${atk.matchup})</span>`;
    } else if (atk.matchup < 0) {
        matchupBadge = `<span style="color:#ff7777; font-weight:bold; font-size:13px;">💧 상성 열위 (${atk.matchup})</span>`;
    }

    // 2. 배경 어둡게 처리 (전투 집중용 백드롭)
    const backdrop = document.createElement("div");
    backdrop.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
        background: rgba(0, 0, 0, 0.55); z-index: 29999;
    `;
    document.body.appendChild(backdrop);

    // 3. 중앙 전투 연출 모달 생성
    const modal = document.createElement("div");
    modal.className = "combat-arena-modal";
    modal.innerHTML = `
        <div style="font-size: 18px; font-weight: bold; color: #ffcc00; letter-spacing: 2px; margin-bottom: 8px;">
            ⚔️ BATTLE CLASH ⚔️
        </div>
        <div style="margin-bottom: 14px;">${matchupBadge}</div>

        <div style="display: flex; justify-content: space-around; align-items: center; background: rgba(255,255,255,0.06); padding: 14px 10px; border-radius: 12px;">
            <!-- 공격자 영역 -->
            <div style="flex: 1;">
                <div style="font-size: 12px; color: #ff7777; font-weight: bold;">공격 (ATK)</div>
                <div style="font-size: 16px; font-weight: bold; margin: 4px 0;">${atkName}</div>
                <div style="font-size: 12px; color: #ccc;">기본 ${atkStat.atk} ${atk.matchup !== 0 ? (atk.matchup > 0 ? `+${atk.matchup}` : atk.matchup) : ''}</div>
                <div id="combat-atk-score" style="font-size: 28px; font-weight: 900; color: #ff5555; margin-top: 6px;">
                    <span class="combat-dice-rolling">🎲</span>
                </div>
            </div>

            <div style="font-size: 22px; font-weight: 900; color: #888; padding: 0 10px;">VS</div>

            <!-- 방어자 영역 -->
            <div style="flex: 1;">
                <div style="font-size: 12px; color: #66b3ff; font-weight: bold;">방어 (DEF)</div>
                <div style="font-size: 16px; font-weight: bold; margin: 4px 0;">${defName}</div>
                <div style="font-size: 12px; color: #ccc;">기본 ${defStat.def}</div>
                <div id="combat-def-score" style="font-size: 28px; font-weight: 900; color: #55aaff; margin-top: 6px;">
                    <span class="combat-dice-rolling">🎲</span>
                </div>
            </div>
        </div>

        <div id="combat-result-banner" style="
            margin-top: 16px; padding: 10px; border-radius: 8px;
            font-size: 17px; font-weight: bold; background: rgba(255,255,255,0.1);
            color: #ddd;
        ">
            주사위를 굴리는 중...
        </div>
        <div id="combat-click-hint" style="font-size: 12px; color: #888; margin-top: 8px; opacity: 0;">
            화면을 클릭하면 계속 진행합니다
        </div>
    `;
    document.body.appendChild(modal);

    // 4. 0.45초 동안 주사위가 굴러가는 긴장감 연출 후 최종 수치 공개
    await new Promise(r => setTimeout(r, 1000));

    const atkScoreEl = document.getElementById("combat-atk-score");
    const defScoreEl = document.getElementById("combat-def-score");
    const bannerEl = document.getElementById("combat-result-banner");
    const hintEl = document.getElementById("combat-click-hint");

    if (atkScoreEl) atkScoreEl.innerHTML = `🎲 ${atk.value}`;
    if (defScoreEl) defScoreEl.innerHTML = `🎲 ${def.value}`;

    if (bannerEl) {
        if (success) {
            bannerEl.style.background = "linear-gradient(90deg, #1b5e20, #2e7d32)";
            bannerEl.style.color = "#a5d6a7";
            bannerEl.innerHTML = `💥 공격 성공! (${atk.value} > ${def.value})`;
            modal.style.borderColor = "#4caf50";
        } else {
            bannerEl.style.background = "linear-gradient(90deg, #b71c1c, #c62828)";
            bannerEl.style.color = "#ffcdd2";
            bannerEl.innerHTML = `🛡️ 방어 성공! 공격 실패 (${atk.value} ≤ ${def.value})`;
            modal.style.borderColor = "#f44336";
        }
    }

    if (hintEl) hintEl.style.opacity = "1";

    // 5. 플레이어가 모달이나 배경을 클릭할 때까지 대기 후 정리
    return new Promise(resolve => {
        const cleanup = () => {
            modal.remove();
            backdrop.remove();
            attacker.style.outline = "";
            defender.style.outline = "";
            resolve();
        };
        modal.addEventListener("click", cleanup, { once: true });
        backdrop.addEventListener("click", cleanup, { once: true });
    });
}

function showBattlePreview(attacker, defender, mouseX, mouseY) {
    if (!attacker || !defender) return;

    const atkStat = pieceStat[attacker.dataset.type];
    const defStat = pieceStat[defender.dataset.type];

    if (!atkStat || !defStat) return;

    const bonusAtk = Number(attacker.dataset.bonusAtk || 0); // 💡 추가 공격력 반영

    // 💡 상점 카탈로그(SHOP_CATALOG)에서 기물 이름을 동적으로 찾아오는 함수
    const getPieceDisplayName = (type) => {
        // 킹(k) 등 상점에 없는 기본 기물 예외 처리
        if (type === 'k') return "킹";

        const catalogItem = SHOP_CATALOG.find(item => item.piece === type);
        if (catalogItem) {
            return `${catalogItem.name}`;
        }
        return type; // 카탈로그에 없으면 타입 그대로 출력
    };

    const atkName = getPieceDisplayName(attacker.dataset.type);
    const defName = getPieceDisplayName(defender.dataset.type);

    const combatNames = {
        short: "단거리",
        long: "원거리",
        irre: "이레귤러",
        atk: "공격적",
        def: "수비적",
        spe: "재빠른",
        proed: "보호된"
    };

    // 공격자의 이동 유형
    const atkType = atkStat.moveType || "미지정";

    // 방어자의 방어 유형
    const defType = defStat.defendType || "미지정";

    const bonus = getMatchupBonus(attacker, defender);

    const atkValues = atkStat.atkDice.map(
        v => atkStat.atk + bonusAtk + v + bonus
    );
    const bonusDef = Number(defender.dataset.bonusDef || 0); // 💡 추가
    // ...
    const defValues = defStat.defDice.map(
        v => defStat.def + bonusDef + v
    );

    const atkMin = Math.min(...atkValues);
    const atkMax = Math.max(...atkValues);
    const defMin = Math.min(...defValues);
    const defMax = Math.max(...defValues);

    let wins = 0;
    let total = 0;

    for (const atk of atkValues) {
        for (const def of defValues) {
            total++;
            if (atk > def) wins++;
        }
    }

    const winRate = (wins / total * 100).toFixed(1);

    let matchupText = "상성 보정 없음";
    let matchupColor = "#aaa";

    if (bonus > 0) {
        matchupText = `상성 우위 +${bonus}`;
        matchupColor = "#66e39a";
    } else if (bonus < 0) {
        matchupText = `상성 열위 ${bonus}`;
        matchupColor = "#ff7777";
    }

    let preview = document.querySelector("#battle-preview");

    if (!preview) {
        preview = document.createElement("div");
        preview.id = "battle-preview";
        document.body.appendChild(preview);
    }

    preview.innerHTML = `
        <div class="battle-preview-title">
            ⚔ 전투 미리보기
        </div>

        <div class="battle-preview-stats">
            <div>
                <span>공격자</span>
                <strong>${atkName}</strong>
                <small>${combatNames[atkType] || atkType}</small>
                <strong>${atkMin} ~ ${atkMax}</strong>
            </div>

            <span class="battle-vs">VS</span>

            <div>
                <span>방어자</span>
                <strong>${defName}</strong>
                <small>${combatNames[defType] || defType}</small>
                <strong>${defMin} ~ ${defMax}</strong>
            </div>
        </div>

        <div style="
            text-align:center;
            margin-top:10px;
            color:${matchupColor};
            font-weight:bold;
        ">
            ${matchupText}
        </div>

        <div class="battle-preview-rate">
            승률
            <strong>${winRate}%</strong>
        </div>

        <div class="battle-preview-detail">
            승리 조합 ${wins} / ${total}
        </div>
    `;

    preview.style.display = "block";

    preview.style.left =
        `${Math.max(5, Math.min(mouseX + 15, window.innerWidth - preview.offsetWidth - 5))}px`;

    preview.style.top =
        `${Math.max(5, Math.min(mouseY + 15, window.innerHeight - preview.offsetHeight - 5))}px`;
}

document.addEventListener("mousemove", (e) => {
    if (!selectedPiece || !selectedPiece.isConnected) {
        hideBattlePreview();
        return;
    }

    const elements = document.elementsFromPoint(
        e.clientX,
        e.clientY
    );

    const target = elements.find(el =>
        el.classList?.contains("piece")
    );

    if (!target || target === selectedPiece) {
        hideBattlePreview();
        return;
    }

    // 💡 공격자와 방어자의 진영(색상) 추출 ("txw" -> "w", "b" -> "b" 등)
    const selColor = selectedPiece.dataset.color.replace(/^tx/, '');
    const targetColor = target.dataset.color.replace(/^tx/, '');

    // 색상이 같으면 전투 미리보기를 띄우지 않고 차단
    if (selColor === targetColor) {
        hideBattlePreview();
        return;
    }

    showBattlePreview(
        selectedPiece,
        target,
        e.clientX,
        e.clientY
    );
});

function hideBattlePreview() {
    const preview = document.querySelector("#battle-preview");

    if (preview) {
        preview.style.display = "none";
    }
}

function getMatchupBonus(attacker, defender) {
    const atkStat = pieceStat[attacker.dataset.type];
    const defStat = pieceStat[defender.dataset.type];

    if (!atkStat || !defStat) return 0;

    const moveType = atkStat.moveType;
    const defendType = defStat.defendType;

    if (!moveType || !defendType) return 0;

    return combatMatchup[moveType]?.[defendType] ?? 0;
}

function startPiecePlacement(pieceType, price) {

    // 자금 확인
    if (playerGold < price) {
        alert("자금이 부족합니다!");
        return;
    }

    // 자금 차감
    playerGold -= price;

    // 화면 갱신
    document.getElementById("playerGold").innerText = playerGold;

    // 배치 모드 진입
    placementMode = true;
    selectedShopPiece = pieceType;
    const td = document.getElementById("turn");
    td.innerText = pieceType + "배치할 칸 선택"

    console.log("구매 완료:", pieceType, price);
    console.log("남은 자금:", playerGold);

    delMoves();
}



setchess();

// 1. 버튼 클릭 시 호출될 백 턴 넘기기 함수
async function passWhiteTurn() {
    // 백턴이 아니거나 승진 선택 중이면 무시
    if (turn !== "w" || currentState === State.PROMOTION) return;

    // 배치 모드였다면 취소 처리
    if (placementMode) {
        placementMode = false;
        selectedShopPiece = null;
    }

    delMoves();
    await executeQueue();
}


// 3. 실제 예약된 행동을 실행하고 턴을 넘기는 핵심 함수
async function executeBlackPlan() {
    clearBlackPreview();

    for (const move of blackPlan) {
        if (!move.piece || !move.piece.isConnected) continue;
        if (!document.body.contains(move.piece)) continue;

        // 💡 move.targetX / move.targetY -> move.x / move.y 로 수정
        const intercepterMove = whiteQueue.find(m => m.x === move.x && m.y === move.y);

        if (intercepterMove) {
            console.log("⚡ 백의 예측 요격에 걸렸습니다!");
            const success = await canCapture(intercepterMove.piece, move.piece);
            if (!success) {
                await move.exec();
            } else {
                killPiece(move.x, move.y);
            }
        } else {
            selectedPiece = move.piece;
            const currentCell = move.piece.parentElement;
            if (currentCell) {
                selectedX = Number(currentCell.dataset.x);
                selectedY = Number(currentCell.dataset.y);
            }
            await move.exec();
        }

        await new Promise(r => setTimeout(r, 250));
    }

    blackPlan = [];
    turn = "w";
    document.getElementById("turn").innerText = "백턴";
    await makeBlackPlan();
}

async function executeQueue() {
    const queue = (turn === "w") ? whiteQueue : blackQueue;

    for (const m of [...queue]) {
        if (m.kind === "place") {
            const cell = document.querySelector(
                `div[data-x="${m.x}"][data-y="${m.y}"]`
            );

            try {
                if (cell && !cell.querySelector(".piece")) {
                    force = `set(@${m.color}, @${m.pieceType}, ${m.x}, ${m.y}, ${m.small})`;
                    await fmove();
                } else {
                    console.warn("배치 실패: 해당 칸이 비어 있지 않습니다.");
                }
            } catch (error) {
                console.error("예약 배치 실행 오류:", error);
            } finally {
                cell?.classList.remove("reserved-placement");
                reservedCells.delete(`${m.x},${m.y}`);
            }

            await new Promise(r => setTimeout(r, 250));
            continue;
        }

        const piece = m.piece;
        selectedPiece = piece;

        piece.classList.remove("reserved");
        piece.style.opacity = "";
        piece.style.outline = "";

        const cell = piece.parentElement;

        if (!cell) {
            reservedPieces.delete(piece);
            reservedCells.delete(`${m.x},${m.y}`);
            continue;
        }

        selectedX = Number(cell.dataset.x);
        selectedY = Number(cell.dataset.y);

        try {
            await m.exec(m.x, m.y);
        } catch (error) {
            console.error("예약 이동 실행 오류:", error);
        } finally {
            piece.classList.remove("reserved");
            piece.style.opacity = "";
            piece.style.outline = "";

            reservedPieces.delete(piece);
            reservedCells.delete(`${m.x},${m.y}`);
        }

        await new Promise(r => setTimeout(r, 250));
    }

    // 예약 초기화
    queue.length = 0;
    reservedPieces.clear();
    reservedCells.clear();

    document.querySelectorAll(".reserved-placement")
        .forEach(cell => cell.classList.remove("reserved-placement"));

    // 골드 보상
    playerGold += 2;
    document.getElementById("playerGold").innerText = playerGold;
    console.log(`턴 종료 보상: +2 골드 / 현재 자금: ${playerGold}`);

    // 흑 턴으로 전환 및 흑 AI 계획 실행
    if (turn === "w") {
        turn = "b";
        document.getElementById("turn").innerText = "흑턴(보스)";
        refreshShop();

        // 💡 보스전 중일 때는 일반 AI 대신 보스 턴 전용 함수 실행
        if (isBossBattle) {
            await executeBossTurn();
        } else {
            await executeBlackPlan();
        }
    } else {
        turn = "w";
        document.getElementById("turn").innerText = "백턴";

        await makeBlackPlan();
    }
}

// 상점 카탈로그(SHOP_CATALOG)를 참조하여 기물의 가치(가격)를 동적으로 반환
function getPieceValue(pieceType) {
    if (pieceType === 'k') return 10000; // 킹은 게임 승리 조건이므로 최우선 가치
    const catalogItem = SHOP_CATALOG.find(item => item.piece === pieceType);
    return catalogItem ? catalogItem.price : 50; // 상점에 없는 기물은 기본 가치 50 부여
}

// 두 기물 간의 전투 승률(0.0 ~ 1.0)을 미리 계산
function calculateWinRate(attacker, defender) {
    if (!attacker || !defender) return 1.0;

    const atkStat = pieceStat[attacker.dataset.type];
    const defStat = pieceStat[defender.dataset.type];

    if (!atkStat || !defStat) return 0.5;

    const bonus = getMatchupBonus(attacker, defender);
    const bonusAtk = Number(attacker.dataset.bonusAtk || 0);
    const bonusDef = Number(defender.dataset.bonusDef || 0);

    const atkValues = atkStat.atkDice.map(v => atkStat.atk + bonusAtk + v + bonus);
    const defValues = defStat.defDice.map(v => defStat.def + bonusDef + v);

    let wins = 0;
    let total = 0;

    for (const atk of atkValues) {
        for (const def of defValues) {
            total++;
            if (atk > def) wins++;
        }
    }

    return total > 0 ? (wins / total) : 0.5;
}

// 흑 AI가 빈 칸에 기물을 소환하는 함수
async function aiSummonPiece() {
    // 💡 보스전 중에는 일반 소환 로직이 절대 실행되지 않도록 차단
    if (isBossBattle) return;

    turnCount++;
    for (let i = 0; i < 4; i++) {
        const summonProbability = Math.max(0.1, 0.9 - (turnCount * 0.05));

        if (Math.random() > summonProbability) {
            return;
        }

        const emptyCells = [];
        for (let y = 5; y <= 7; y++) {
            for (let x = 0; x < 8; x++) {
                const cell = document.querySelector(`div[data-x="${x}"][data-y="${y}"]`);
                if (cell && !cell.querySelector(".piece")) {
                    emptyCells.push({ x, y });
                }
            }
        }

        if (emptyCells.length === 0) return;

        const targetCell = emptyCells[Math.floor(Math.random() * emptyCells.length)];
        const piecePool = SHOP_CATALOG.filter(item => !item.isItem);
        const catalogIndex = weightedRandomPick(piecePool);
        const chosenPiece = piecePool[catalogIndex];

        force = `set(b, ${chosenPiece.piece}, ${targetCell.x}, ${targetCell.y})`;
        await fmove();
    }
}

// 게임 종료 조건 검사 함수
function checkGameEnd() {
    // 1. 흑 킹 처치 시 (보스전 클리어 또는 일반 승리)
    const blackPieces = document.querySelectorAll('.piece[data-color="b"], .piece[data-color="txb"]');
    if (blackPieces.length === 0) {
        if (isBossBattle) {
            endBossBattle(); // 💡 보스전 클리어!
            return true;
        } else {
            // 일반 기물 전멸 시 보스전으로 진입!
            startBossBattle();
            return false;
        }
    }


    // 2. 백 킹이 사라지면 플레이어 패배
    const whiteKing = Array.from(document.querySelectorAll('.piece')).find(
        p => p.dataset.color === 'w' && p.dataset.type === 'k'
    );
    if (!whiteKing) {
        showGameOverOverlay("💀 패배... 백 킹이 사라졌습니다.");
        return true;
    }
    return false;
}

// 게임 종료 화면(오버레이) 표시 함수
function showGameOverOverlay(message) {
    const board = document.querySelector("#chessboard");
    if (!board) return;

    if (document.querySelector(".game-over-overlay")) return;

    const overlay = document.createElement("div");
    overlay.className = "game-over-overlay combat-pause-overlay";
    overlay.style.cssText = `
        position: absolute; top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(0, 0, 0, 0.8); display: flex; flex-direction: column;
        align-items: center; justify-content: center; z-index: 20000; color: #fff;
    `;
    overlay.innerHTML = `
        <div style="font-size: 24px; font-weight: bold; margin-bottom: 20px; text-align: center;">${message}</div>
        <button id="restartBtn" style="padding: 10px 20px; font-size: 16px; cursor: pointer; background: #ffcc00; border: none; border-radius: 5px; font-weight: bold;">다시 시작하기</button>
    `;

    board.appendChild(overlay);

    document.getElementById("restartBtn").addEventListener("click", () => {
        overlay.remove();
        delchess();
    }, { once: true });
}

// 🎯 예측 요격 검사 및 실행 함수
function checkAndTriggerInterception(targetX, targetY) {
    if (!blackPlan || blackPlan.length === 0) return;

    // 플레이어가 이동/공격한 위치가 흑 AI의 예정된 목적지(blackPlan의 x, y)와 일치하는지 확인
    const interceptedIndex = blackPlan.findIndex(m => m.x === targetX && m.y === targetY);

    if (interceptedIndex !== -1) {
        const interceptedMove = blackPlan[interceptedIndex];
        console.log(`🎯 예측 요격 성공! 좌표 (${targetX}, ${targetY})로 향하던 흑 기물의 행동을 차단했습니다.`);

        // 1. 흑의 해당 행동 계획을 플랜에서 제거
        blackPlan.splice(interceptedIndex, 1);

        playerGold += 1;
    }
}

// 전투 연출용 CSS 애니메이션 및 스타일 동적 추가
(function injectCombatStyles() {
    if (document.getElementById("combat-fx-styles")) return;
    const style = document.createElement("style");
    style.id = "combat-fx-styles";
    style.textContent = `
        @keyframes boardShake {
            0%, 100% { transform: translate(0, 0); }
            20% { transform: translate(-8px, 4px); }
            40% { transform: translate(8px, -4px); }
            60% { transform: translate(-6px, -3px); }
            80% { transform: translate(6px, 3px); }
        }
        @keyframes modalPopIn {
            0% { transform: translate(-50%, -50%) scale(0.6); opacity: 0; }
            70% { transform: translate(-50%, -50%) scale(1.05); opacity: 1; }
            100% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
        }
        @keyframes diceSpin {
            0% { transform: rotate(0deg) scale(1); }
            50% { transform: rotate(180deg) scale(1.2); }
            100% { transform: rotate(360deg) scale(1); }
        }
        .board-shake {
            animation: boardShake 0.4s ease-in-out;
        }
        .combat-arena-modal {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 360px;
            background: linear-gradient(145deg, #1e1e28, #14141c);
            border: 3px solid #ffaa00;
            border-radius: 16px;
            box-shadow: 0 15px 40px rgba(0, 0, 0, 0.85), 0 0 20px rgba(255, 170, 0, 0.4);
            color: #fff;
            padding: 20px;
            z-index: 30000;
            text-align: center;
            font-family: sans-serif;
            animation: modalPopIn 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
            cursor: pointer;
            user-select: none;
        }
        .combat-dice-rolling {
            display: inline-block;
            animation: diceSpin 0.3s linear infinite;
        }
    `;
    document.head.appendChild(style);
})();

// 🌟 보스전 시작 함수
async function startBossBattle() {
    isBossBattle = true;
    bossTurnCount = 0;
    console.log("🔥 보스전 시작!");

    // 1. 남은 백 기물 환불 계산
    let refundTotal = 0;
    document.querySelectorAll('.piece').forEach(piece => {
        const color = piece.dataset.color.replace(/^tx/, '');
        if (color === 'w') {
            const type = piece.dataset.type;
            const catalogItem = SHOP_CATALOG.find(i => i.piece === type);
            if (catalogItem) refundTotal += catalogItem.price;
            else if (type === 'k') refundTotal += 100;
        }
    });

    playerGold += refundTotal;
    const goldEl = document.getElementById("playerGold");
    if (goldEl) goldEl.innerText = playerGold;

    // 2. 체스판 확실하게 비우기
    for (let dy = 7; dy > -1; dy--) {
        for (let dx = 7; dx > -1; dx--) {
            const ddiv = document.querySelector(`div[data-x="${dx}"][data-y="${dy}"]`);
            if (ddiv) ddiv.innerHTML = '';
        }
    }

    // 3. 기물 배치 (await로 완전히 생성될 때까지 대기)
    force = `uset(w,k,4,0) uset(w,p,3,1) uset(w,p,4,1) set(b,k,4,7)`;
    await fmove();

    // 4. 생성 완료된 흑 킹에게 무적 방어력(9999) 및 보호막 오라 부여
    const blackKing = Array.from(document.querySelectorAll('.piece')).find(
        p => p.dataset.color === 'b' && p.dataset.type === 'k'
    );
    if (blackKing) {
        blackKing.dataset.bonusDef = 9999;
        blackKing.style.filter = "drop-shadow(0 0 10px #ffd700)";
    }

    const td = document.getElementById("turn");
    if (td) td.innerText = `⚔️ 보스전 돌입! (환불 +${refundTotal}G)`;
}

// 🎉 보스전 클리어 함수
function endBossBattle() {
    isBossBattle = false;
    console.log("🎉 보스전 클리어!");

    // 남은 백 기물 환불 및 초기화
    let refundTotal = 0;
    document.querySelectorAll('.piece').forEach(piece => {
        const color = piece.dataset.color.replace(/^tx/, '');
        if (color === 'w') {
            const type = piece.dataset.type;
            const catalogItem = SHOP_CATALOG.find(i => i.piece === type);
            if (catalogItem) refundTotal += catalogItem.price;
        }
    });

    playerGold += refundTotal;

    showGameOverOverlay(`🎉 클리어`);
}

async function executeBossTurn() {
    bossTurnCount++;
    const td = document.getElementById("turn");

    // 페이즈 1: 첫 6턴 동안은 'Bingpiece'를 3개씩 소환하며 흑 킹 무적 유지
    if (bossTurnCount <= 6) {
        for (let i = 0; i < 3; i++) {
            await summonBossMinion("Bingpiece");
        }
        if (td) td.innerText = `백턴 (아직 전술은 허용되지 않습니다. ${bossTurnCount}/6턴)`;
    }
    // 페이즈 2: 6턴 이후 (방어력 해제 + 패턴 실행)
    else {
        const blackKing = Array.from(document.querySelectorAll('.piece')).find(
            p => p.dataset.color === 'b' && p.dataset.type === 'k'
        );
        if (blackKing && Number(blackKing.dataset.bonusDef) >= 9999) {
            blackKing.dataset.bonusDef = 0;
            blackKing.style.filter = "";
            console.log("🛡️ 보스의 보호막이 해제되었습니다!");
        }

        // 1. 1소환 ('Bingpiece')
        await summonBossMinion("Bingpiece");

        // 2. 1움직임
        await makeBlackPlan();
        if (blackPlan.length > 0) {
            const move = blackPlan[0];
            selectedPiece = move.piece;
            const currentCell = move.piece.parentElement;
            if (currentCell) {
                selectedX = Number(currentCell.dataset.x);
                selectedY = Number(currentCell.dataset.y);
            }
            await move.exec();
            blackPlan = [];
            clearBlackPreview();
        }

        // 3. 랜덤 아군 기물 흑화 (킹 제외)
        const whitePieces = Array.from(document.querySelectorAll('.piece')).filter(
            p => p.dataset.color === 'w' && p.dataset.type !== 'k'
        );
        if (whitePieces.length > 0) {
            const randomPiece = whitePieces[Math.floor(Math.random() * whitePieces.length)];
            const pieceType = randomPiece.dataset.type;

            randomPiece.dataset.color = 'b';

            // 💡 이미지 스킨을 흑 기물로 즉시 변경
            if (pieceSrc[randomPiece.dataset.color][pieceType]) {
                randomPiece.src = pieceSrc[randomPiece.dataset.color][pieceType];
            }

            randomPiece.style.filter = "drop-shadow(0 0 10px #9400D3) brightness(0.7)";
        }

        if (td) td.innerText = `백턴 (양면 빙고의 3가지 전술\n착수,잡기,뒤집기. 다 아시죠?)`;
    }

    turn = "w";
    refreshShop();

    // 💡 [핵심] 보스 턴 종료 직후 다음 흑 기물들의 이동 계획과 화살표를 생성
    await makeBlackPlan();
}

// 보스 미니언 전용 소환 함수
async function summonBossMinion(pieceType) {
    const emptyCells = [];
    for (let y = 4; y <= 7; y++) {
        for (let x = 0; x < 8; x++) {
            const cell = document.querySelector(`div[data-x="${x}"][data-y="${y}"]`);
            if (cell && !cell.querySelector(".piece")) {
                emptyCells.push({ x, y });
            }
        }
    }
    if (emptyCells.length === 0) return;
    const target = emptyCells[Math.floor(Math.random() * emptyCells.length)];

    force = `set(b, ${pieceType}, ${target.x}, ${target.y})`;
    await fmove();
}