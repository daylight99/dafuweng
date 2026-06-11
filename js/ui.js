/* ============================================================
 * ui.js —— UI 交互层：玩家面板、弹窗、日志、骰子动画
 * ============================================================ */

class UI {
  constructor(game, renderer) {
    this.game = game;
    this.renderer = renderer;
    this.el = {
      players: document.getElementById('players-panel'),
      log: document.getElementById('log-panel'),
      centerMsg: document.getElementById('center-msg'),
      btnRoll: document.getElementById('btn-roll'),
      dice1: document.getElementById('dice1'),
      modalLayer: document.getElementById('modal-layer'),
      modalContent: document.getElementById('modal-content'),
      modalActions: document.getElementById('modal-actions'),
    };
    this.bindGame();
    this.btnRollHandler = () => this.game.rollDice();
    this.el.btnRoll.addEventListener('click', this.btnRollHandler);
    // 金额显示开关
    const mt = document.getElementById('money-toggle');
    if (mt) mt.addEventListener('click', () => this.toggleMoney());
  }

  bindGame() {
    const g = this.game;
    g.on('log', (m) => this.addLog(m));
    g.on('turnStart', (p) => this.onTurnStart(p));
    g.on('diceRolled', (d) => this.animateDice(d));
    g.on('move', (e) => this.animateMove(e));
    g.on('moneyChange', () => this.renderPlayers());
    g.on('canBuy', (e) => this.showBuy(e));
    g.on('bought', () => { this.renderPlayers(); this.renderer.draw(); });
    g.on('built', () => { this.renderPlayers(); this.renderer.draw(); });
    g.on('payRent', () => this.renderPlayers());
    g.on('card', (e) => this.showCard(e));
    g.on('bankrupt', () => { this.renderPlayers(); this.renderer.draw(); });
    g.on('turnEnd', () => this.onTurnEnd());
    g.on('gameOver', (w) => this.onGameOver(w));
  }

  start() {
    this.renderPlayers();
    this.onTurnStart(this.game.cur());
  }

  renderPlayers() {
    const g = this.game;
    this.el.players.innerHTML = g.players.map(p => {
      return `
      <div class="player-chip ${p.id === g.current ? 'active' : ''} ${p.bankrupt ? 'dead' : ''}"
           style="--c:${p.token.color}">
        <div class="pc-head" data-detail="${p.id}" title="点击查看详情">
          <span class="pc-token">${p.token.emoji}</span>
          <span class="pc-info">
            <b>${p.name}</b>
            <em>🏠${p.props.length}${p.inJail ? ' 🚔' : ''}${p.getOutCards ? ' 🎟️' + p.getOutCards : ''}</em>
          </span>
          <span class="pc-detail-hint">›</span>
        </div>
      </div>`;
    }).join('');

    // 点击头像 → 弹出玩家详情
    this.el.players.querySelectorAll('[data-detail]').forEach(head => {
      head.addEventListener('click', () => {
        this.showPlayerDetail(+head.dataset.detail);
      });
    });
  }

  // 玩家详情弹窗：金额 + 每块地产的完整信息（买价 / 过路费 / 升级费）
  showPlayerDetail(playerId) {
    const g = this.game;
    const p = g.players[playerId];
    // _detailMoney[id]：该玩家详情中是否展开金额（玩家自己控制，默认展开）
    if (!this._detailMoney) this._detailMoney = {};
    if (this._detailMoney[playerId] === undefined) this._detailMoney[playerId] = true;
    const showMoney = this._detailMoney[playerId];

    // 计算房产估值
    let propValue = 0;
    p.props.forEach(i => {
      const t = TILES[i];
      propValue += (t.price || 0);
      propValue += (g.owner(i)?.houses || 0) * (t.house || 0);
    });
    const total = p.money + propValue;

    // 金额区块
    const moneyBlock = showMoney
      ? `<div class="pd-money">
           <div class="pd-m-row"><span>💵 现金</span><b>¥${p.money}</b></div>
           <div class="pd-m-row"><span>🏠 房产估值</span><b>¥${propValue}</b></div>
           <div class="pd-m-row pd-total"><span>💰 总资产</span><b>¥${total}</b></div>
         </div>`
      : `<div class="pd-money hidden-money"><span class="pd-mask">🙈 金额已收起</span></div>`;

    // 地产明细
    let propsHtml;
    if (p.props.length === 0) {
      propsHtml = `<div class="pp-empty">暂无地产</div>`;
    } else {
      propsHtml = p.props.slice().sort((a, b) => a - b).map(i => {
        const t = TILES[i];
        const own = g.owner(i);
        const groupColor = t.group
          ? (GROUP_COLORS[t.group] || '#bbb')
          : '#bbb';

        // 当前房屋状态
        let houseTag = '';
        if (t.type === 'property') {
          houseTag = own.houses >= 5 ? '🏨 旅馆'
            : own.houses > 0 ? '🏠'.repeat(own.houses)
            : '空地';
        } else if (t.type === 'rail') {
          const cnt = p.props.filter(x => TILES[x].type === 'rail').length;
          houseTag = `${cnt}/4 车站`;
        } else if (t.type === 'utility') {
          const cnt = p.props.filter(x => TILES[x].type === 'utility').length;
          houseTag = `${cnt}/2 公司`;
        }

        // 当前过路费
        const curRent = g.calcRent(i);

        // 租金明细（展开时显示）
        let rentDetail = '';
        if (showMoney) {
          if (t.type === 'property') {
            const labels = ['空地', '1栋', '2栋', '3栋', '4栋', '旅馆'];
            const rentRows = t.rent.map((r, idx) => {
              const isCur = idx === own.houses;
              return `<span class="rr ${isCur ? 'cur' : ''}">${labels[idx]} ¥${r}</span>`;
            }).join('');
            rentDetail = `
              <div class="pp-detail">
                <div class="pp-d-line"><span class="pp-d-k">买价</span><span class="pp-d-v">¥${t.price}</span></div>
                <div class="pp-d-line"><span class="pp-d-k">升级费</span><span class="pp-d-v">¥${t.house}/栋</span></div>
                <div class="pp-d-line"><span class="pp-d-k">当前过路费</span><span class="pp-d-v hot">¥${curRent}</span></div>
                <div class="pp-rents">${rentRows}</div>
              </div>`;
          } else if (t.type === 'rail') {
            const rentRows = t.rent.map((r, idx) =>
              `<span class="rr">${idx + 1}站 ¥${r}</span>`).join('');
            rentDetail = `
              <div class="pp-detail">
                <div class="pp-d-line"><span class="pp-d-k">买价</span><span class="pp-d-v">¥${t.price}</span></div>
                <div class="pp-d-line"><span class="pp-d-k">当前过路费</span><span class="pp-d-v hot">¥${curRent}</span></div>
                <div class="pp-rents">${rentRows}</div>
              </div>`;
          } else if (t.type === 'utility') {
            rentDetail = `
              <div class="pp-detail">
                <div class="pp-d-line"><span class="pp-d-k">买价</span><span class="pp-d-v">¥${t.price}</span></div>
                <div class="pp-d-line"><span class="pp-d-k">过路费</span><span class="pp-d-v">骰子点数 ×4（集齐2家 ×10）</span></div>
              </div>`;
          }
        }

        return `
          <div class="pp-item">
            <div class="pp-row">
              <span class="pp-dot" style="background:${groupColor}"></span>
              <span class="pp-icon">${t.icon}</span>
              <span class="pp-name">${t.name}</span>
              <span class="pp-tag">${houseTag}</span>
            </div>
            ${rentDetail}
          </div>`;
      }).join('');
    }

    this.openModal(`
      <div class="pd-head" style="--c:${p.token.color}">
        <span class="pd-token">${p.token.emoji}</span>
        <div class="pd-title"><b>${p.name}</b><small>${p.bankrupt ? '已破产' : p.inJail ? '狱中' : '游戏中'}</small></div>
      </div>
      ${moneyBlock}
      <div class="pd-section-title">🏘️ 拥有地产（${p.props.length}）</div>
      <div class="pd-props">${propsHtml}</div>
    `, [
      { text: showMoney ? '🙈 收起金额' : '👁️ 展开金额', cls: 'btn-ghost', fn: () => { this._detailMoney[playerId] = !showMoney; this.showPlayerDetail(playerId); } },
      { text: '关闭', cls: 'btn-primary', fn: () => this.closeModal() },
    ]);
  }

  addLog(msg) {
    const div = document.createElement('div');
    div.className = 'log-item';
    div.textContent = msg;
    this.el.log.prepend(div);
    while (this.el.log.children.length > 30) this.el.log.lastChild.remove();
  }

  onTurnStart(p) {
    this.el.centerMsg.textContent = `轮到 ${p.token.emoji} ${p.name}`;
    this.el.btnRoll.disabled = false;
    this.el.btnRoll.textContent = p.inJail ? '掷骰子(出狱)' : '掷骰子';
    this.renderPlayers();
  }

  animateDice({ d }) {
    this.el.btnRoll.disabled = true;
    const faces = ['⚀','⚁','⚂','⚃','⚄','⚅'];
    let n = 0;
    const timer = setInterval(() => {
      this.el.dice1.textContent = faces[Math.floor(Math.random()*6)];
      if (++n > 8) {
        clearInterval(timer);
        this.el.dice1.textContent = faces[d-1];
        this.el.centerMsg.textContent = `掷出 ${d} 点`;
      }
    }, 70);
  }

  // 棋子一步步移动动画
  animateMove(e) {
    const g = this.game;
    if (e.teleport || e.steps === 0) {
      this.renderer.draw();
      setTimeout(() => { if (g.phase !== 'end') g.landOn(); }, 400);
      return;
    }
    let cur = e.from;
    const stepOnce = () => {
      cur = (cur + 1) % 40;
      e.player.pos = cur;
      this.renderer.draw();
      if (cur !== e.to) {
        setTimeout(stepOnce, 160);
      } else {
        setTimeout(() => g.landOn(), 350);
      }
    };
    setTimeout(stepOnce, 200);
  }

  showBuy({ player, tile }) {
    const canBuild = false;
    this.openModal(`
      <div class="card-prop" style="--g:${GROUP_COLORS[tile.group] || '#999'}">
        <div class="cp-bar"></div>
        <div class="cp-icon">${tile.icon}</div>
        <h3>${tile.name}</h3>
        <p class="cp-price">售价 ¥${tile.price}</p>
        ${tile.rent ? `<p class="cp-rent">基础租金 ¥${tile.rent[0]}</p>` : ''}
      </div>
      <p>是否购买这块地产？</p>
    `, [
      { text: `购买 ¥${tile.price}`, cls: 'btn-primary', fn: () => { this.closeModal(); this.game.buy(tile.i); } },
      { text: '放弃', cls: 'btn-ghost', fn: () => { this.closeModal(); this.game.endTurn(); } },
    ]);
  }

  showCard({ type, card, player }) {
    const isChance = type === 'chance';
    this.openModal(`
      <div class="card-fate ${isChance ? 'chance' : 'chest'}">
        <div class="cf-icon">${isChance ? '❓' : '📦'}</div>
        <h3>${isChance ? '机会' : '命运'}</h3>
        <p class="cf-text">${card.text}</p>
      </div>
    `, [
      { text: '确定', cls: 'btn-primary', fn: () => { this.closeModal(); this.game.applyCard(card); } },
    ]);
  }

  // 我的地产管理（盖房）
  showManage() {
    const g = this.game, p = g.cur();
    const buildable = p.props.filter(i => {
      const t = TILES[i];
      return t.type === 'property' && g.ownsFullGroup(p.id, t.group)
        && (g.owner(i).houses < CONFIG.maxHouses) && p.money >= t.house;
    });
    if (p.props.length === 0) { this.toast('你还没有地产'); return; }
    const list = p.props.map(i => {
      const t = TILES[i], own = g.owner(i);
      const can = buildable.includes(i);
      const houseTxt = own.houses >= 5 ? '🏨旅馆' : '🏠'.repeat(own.houses) || '无房';
      return `<div class="manage-row">
        <span>${t.icon} ${t.name} <small>${houseTxt}</small></span>
        ${can ? `<button class="btn-mini" data-build="${i}">盖房 ¥${t.house}</button>` : '<span class="dim">—</span>'}
      </div>`;
    }).join('');
    this.openModal(`<h3>🏗️ 我的地产</h3><div class="manage-list">${list}</div>`, [
      { text: '关闭', cls: 'btn-ghost', fn: () => this.closeModal() },
    ]);
    this.el.modalContent.querySelectorAll('[data-build]').forEach(btn => {
      btn.addEventListener('click', () => {
        const i = +btn.dataset.build;
        if (g.buildHouse(i)) { this.closeModal(); setTimeout(() => this.showManage(), 100); }
      });
    });
  }

  onTurnEnd() {
    this.el.btnRoll.disabled = true;
    setTimeout(() => {
      const alive = this.game.players.filter(p => !p.bankrupt);
      if (alive.length <= 1) return;
      this.game.nextPlayer();
    }, 800);
  }

  onGameOver(winner) {
    document.getElementById('screen-game').classList.remove('active');
    const ws = document.getElementById('screen-win');
    document.getElementById('win-text').textContent =
      winner ? `🎉 ${winner.token.emoji} ${winner.name} 赢得了游戏！` : '游戏结束';
    ws.classList.add('active');
  }

  openModal(html, actions) {
    this.el.modalContent.innerHTML = html;
    this.el.modalActions.innerHTML = '';
    actions.forEach(a => {
      const b = document.createElement('button');
      b.className = a.cls;
      b.textContent = a.text;
      b.addEventListener('click', a.fn);
      this.el.modalActions.appendChild(b);
    });
    this.el.modalLayer.classList.add('show');
  }
  closeModal() { this.el.modalLayer.classList.remove('show'); }

  toast(msg) {
    const t = document.createElement('div');
    t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.classList.add('show'), 10);
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 1500);
  }
}
