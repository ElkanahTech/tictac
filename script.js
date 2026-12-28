/* ============================================================
   Tic Tac Toe — Glass Edition
   State persisted in localStorage (no backend / no database)
   ============================================================ */

const STORAGE_KEY = 'ttt_glass_state_v1';

const WIN_PATTERNS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // cols
  [0, 4, 8], [2, 4, 6],            // diagonals
];

// ---------- State ----------
let state = loadState() || defaultState();

function defaultState() {
  return {
    board: Array(9).fill(null),   // null | 'X' | 'O'
    currentPlayer: 'X',
    scores: { X: 0, O: 0, draw: 0 },
    gameOver: false,
    winner: null,                 // 'X' | 'O' | 'draw' | null
    winLine: [],                  // indices of winning cells
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // Basic validation
    if (!Array.isArray(parsed.board) || parsed.board.length !== 9) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage might be full or disabled — fail silently
  }
}

// ---------- DOM refs ----------
const boardEl     = document.getElementById('board');
const statusEl    = document.getElementById('status');
const scoreXEl    = document.getElementById('scoreX');
const scoreOEl    = document.getElementById('scoreO');
const scoreDrawEl = document.getElementById('scoreDraw');
const newRoundBtn = document.getElementById('newRound');
const resetAllBtn = document.getElementById('resetAll');
const winOverlay  = document.getElementById('winOverlay');
const winTitle    = document.getElementById('winTitle');
const winSub      = document.getElementById('winSub');
const winIcon     = document.getElementById('winIcon');
const playAgainBtn = document.getElementById('playAgain');

// ---------- Build board ----------
function buildBoard() {
  boardEl.innerHTML = '';
  for (let i = 0; i < 9; i++) {
    const cell = document.createElement('button');
    cell.className = 'cell';
    cell.dataset.index = i;
    cell.setAttribute('aria-label', `Cell ${i + 1}`);
    cell.addEventListener('click', () => handleCellClick(i));
    boardEl.appendChild(cell);
  }
}

// ---------- Render ----------
function render() {
  // Cells
  const cells = boardEl.querySelectorAll('.cell');
  cells.forEach((cell, i) => {
    const val = state.board[i];
    cell.className = 'cell';
    cell.innerHTML = '';

    if (val) {
      cell.classList.add('filled', val.toLowerCase());
      const span = document.createElement('span');
      span.className = 'mark';
      span.textContent = val;
      cell.appendChild(span);
    }

    // Disable cells when game over or already filled
    if (state.gameOver || val) {
      cell.classList.add('disabled');
    }

    // Highlight winning line
    if (state.winLine.includes(i)) {
      cell.classList.add('win');
    }
  });

  // Scores
  scoreXEl.textContent    = state.scores.X;
  scoreOEl.textContent    = state.scores.O;
  scoreDrawEl.textContent = state.scores.draw;

  // Status text
  if (state.gameOver) {
    if (state.winner === 'draw') {
      statusEl.textContent = "It's a draw!";
      statusEl.style.color = 'var(--draw-color)';
    } else {
      statusEl.textContent = `${state.winner} wins!`;
      statusEl.style.color = state.winner === 'X' ? 'var(--x-color)' : 'var(--o-color)';
    }
  } else {
    statusEl.textContent = `${state.currentPlayer}'s turn`;
    statusEl.style.color = state.currentPlayer === 'X' ? 'var(--x-color)' : 'var(--o-color)';
  }

  // Pulse the active score box
  document.querySelectorAll('.score').forEach(s => s.classList.remove('pulse'));
  if (!state.gameOver) {
    const active = state.currentPlayer === 'X'
      ? document.querySelector('.score-x')
      : document.querySelector('.score-o');
    active?.classList.add('pulse');
  }
}

// ---------- Game logic ----------
function handleCellClick(index) {
  if (state.gameOver) return;
  if (state.board[index]) return;

  state.board[index] = state.currentPlayer;

  const result = checkResult();
  if (result) {
    state.gameOver = true;
    state.winner = result.winner;
    state.winLine = result.line || [];

    if (result.winner === 'draw') {
      state.scores.draw++;
    } else {
      state.scores[result.winner]++;
    }

    saveState();
    render();
    setTimeout(showWinOverlay, 350);
    return;
  }

  // Switch player
  state.currentPlayer = state.currentPlayer === 'X' ? 'O' : 'X';
  saveState();
  render();
}

function checkResult() {
  for (const pattern of WIN_PATTERNS) {
    const [a, b, c] = pattern;
    const v = state.board[a];
    if (v && v === state.board[b] && v === state.board[c]) {
      return { winner: v, line: pattern };
    }
  }
  if (state.board.every(cell => cell !== null)) {
    return { winner: 'draw', line: [] };
  }
  return null;
}

// ---------- Overlay ----------
function showWinOverlay() {
  if (state.winner === 'draw') {
    winIcon.textContent = '🤝';
    winTitle.textContent = "It's a Draw!";
    winSub.textContent = 'Well played by both sides.';
  } else {
    winIcon.textContent = '🏆';
    winTitle.textContent = `${state.winner} Wins!`;
    winSub.textContent = state.winner === 'X'
      ? 'Teal takes the crown.'
      : 'Pink takes the crown.';
  }
  winOverlay.classList.add('show');
  winOverlay.setAttribute('aria-hidden', 'false');
}

function hideWinOverlay() {
  winOverlay.classList.remove('show');
  winOverlay.setAttribute('aria-hidden', 'true');
}

// ---------- Actions ----------
function newRound() {
  // Keep scores, reset board
  state.board = Array(9).fill(null);
  state.currentPlayer = 'X';
  state.gameOver = false;
  state.winner = null;
  state.winLine = [];
  saveState();
  hideWinOverlay();
  render();
}

function resetAll() {
  state = defaultState();
  saveState();
  hideWinOverlay();
  render();
}

// ---------- Events ----------
newRoundBtn.addEventListener('click', newRound);
playAgainBtn.addEventListener('click', newRound);
resetAllBtn.addEventListener('click', () => {
  if (confirm('Reset all scores and clear the board?')) resetAll();
});

// Keyboard support: press R for new round
document.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey) {
    newRound();
  }
});

// ---------- Init ----------
buildBoard();
render();
