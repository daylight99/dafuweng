/* ============================================================
 * main.js —— 入口：开始界面、初始化游戏、装配各模块
 * ============================================================ */

let playerCount = 3;
let gameInstance = null;
let uiInstance = null;
let rendererInstance = null;

document.addEventListener('DOMContentLoaded', () => {
  setupStartScreen();
});

function setupStartScreen() {
  const countBtns = document.querySelectorAll('.count-btn');
  countBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      countBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      playerCount = +btn.dataset.count;
      renderNameInputs();
    });
  });
  renderNameInputs();

  document.getElementById('btn-start').addEventListener('click', startGame);
  document.getElementById('btn-restart').addEventListener('click', () => location.reload());
}

function renderNameInputs() {
  const wrap = document.getElementById('player-names');
  const defaults = ['玩家一', '玩家二', '玩家三', '玩家四'];
  wrap.innerHTML = '';
  for (let i = 0; i < playerCount; i++) {
    const row = document.createElement('div');
    row.className = 'name-row';
    row.innerHTML = `
      <span class="name-token" style="background:${TOKENS[i].color}">${TOKENS[i].emoji}</span>
      <input type="text" class="name-input" maxlength="6" value="${defaults[i]}" />
    `;
    wrap.appendChild(row);
  }
}

function startGame() {
  const inputs = document.querySelectorAll('.name-input');
  const players = Array.from(inputs).map((inp, i) => ({
    name: inp.value.trim() || `玩家${i + 1}`,
  }));

  // 切换界面
  document.getElementById('screen-start').classList.remove('active');
  document.getElementById('screen-game').classList.add('active');

  // 初始化
  gameInstance = new Game(players);
  const canvas = document.getElementById('board-canvas');
  rendererInstance = new BoardRenderer(canvas, gameInstance);
  uiInstance = new UI(gameInstance, rendererInstance);

  // 尝试加载 AI 素材（若存在）
  tryLoadAssets(rendererInstance);

  // 在中心区域加一个"管理地产"按钮
  injectManageButton();

  // 延迟以确保布局完成
  setTimeout(() => {
    rendererInstance.resize();
    uiInstance.start();
  }, 50);
}

function injectManageButton() {
  const center = document.getElementById('board-center');
  if (document.getElementById('btn-manage')) return;
  const btn = document.createElement('button');
  btn.id = 'btn-manage';
  btn.className = 'btn-manage';
  btn.textContent = '🏗️ 我的地产';
  btn.addEventListener('click', () => uiInstance.showManage());
  center.appendChild(btn);
}

function tryLoadAssets(renderer) {
  // 检测棋盘背景图是否存在，存在则加载
  const bg = 'assets/board-bg.png';
  fetch(bg, { method: 'HEAD' }).then(r => {
    if (r.ok) renderer.loadAssets({ boardBg: bg });
  }).catch(() => {});
}
