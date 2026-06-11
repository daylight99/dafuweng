/* ============================================================
 * game.js —— 核心游戏逻辑（状态机）
 * 不直接操作 DOM，通过事件回调通知 UI 层
 * ============================================================ */

class Game {
  constructor(players) {
    this.players = players.map((p, idx) => ({
      id: idx,
      name: p.name,
      token: TOKENS[idx],
      money: CONFIG.startMoney,
      pos: 0,
      props: [],          // 拥有的地块索引
      inJail: false,
      jailTurns: 0,
      getOutCards: 0,     // 免狱卡数量
      bankrupt: false,
    }));
    this.ownership = {};   // tileIndex -> {owner, houses}
    this.current = 0;      // 当前玩家索引
    this.dice = [1];
    this.phase = 'roll';   // roll | action | end
    this.chanceDeck = shuffle([...CHANCE_CARDS]);
    this.chestDeck = shuffle([...CHEST_CARDS]);
    this.listeners = {};
  }

  on(evt, fn) { (this.listeners[evt] ||= []).push(fn); }
  emit(evt, data) { (this.listeners[evt] || []).forEach(fn => fn(data)); }
  log(msg) { this.emit('log', msg); }

  cur() { return this.players[this.current]; }
  tile(i) { return TILES[i]; }
  owner(i) { return this.ownership[i]; }

  // 掷骰子（单骰子）
  rollDice() {
    if (this.phase !== 'roll') return;
    const d = 1 + Math.floor(Math.random() * 6);
    this.dice = [d];
    const p = this.cur();
    this.emit('diceRolled', { d, player: p });

    // 监狱处理：停一回合后自动出狱，本回合正常移动
    if (p.inJail) {
      p.inJail = false;
      p.jailTurns = 0;
      this.log(`${p.name} 服刑期满，自动出狱！`);
    }
    this.movePlayer(d);
  }

  movePlayer(steps) {
    const p = this.cur();
    const from = p.pos;
    let to = (p.pos + steps) % 40;
    // 经过起点
    if (to < from && steps > 0) {
      p.money += CONFIG.goReward;
      this.log(`${p.name} 经过起点，领取 ¥${CONFIG.goReward}`);
    }
    p.pos = to;
    this.emit('move', { player: p, from, to, steps });
  }

  // 落地后结算（由 UI 在移动动画结束后调用）
  landOn() {
    const p = this.cur();
    const t = this.tile(p.pos);
    this.phase = 'action';

    switch (t.type) {
      case 'property':
      case 'rail':
      case 'utility':
        this.handleBuyable(p, t); break;
      case 'tax':
        this.log(`${p.name} 缴纳${t.name} ¥${t.amount}`);
        this.pay(p, t.amount); this.endTurn(); break;
      case 'chance':
        this.drawCard('chance'); break;
      case 'chest':
        this.drawCard('chest'); break;
      case 'gotojail':
        this.sendToJail(p); this.endTurn(); break;
      case 'go':
        this.log(`${p.name} 停在起点`); this.endTurn(); break;
      case 'jail':
        this.log(`${p.name} 只是探监`); this.endTurn(); break;
      case 'parking':
        this.log(`${p.name} 免费停车，休息一回合`); this.endTurn(); break;
      default:
        this.endTurn();
    }
  }

  handleBuyable(p, t) {
    const own = this.owner(t.i);
    if (!own) {
      // 无主，可购买
      if (p.money >= t.price) {
        this.emit('canBuy', { player: p, tile: t });
      } else {
        this.log(`${p.name} 资金不足，无法购买${t.name}`);
        this.endTurn();
      }
    } else if (own.owner === p.id) {
      this.log(`${p.name} 回到自己的${t.name}`);
      this.endTurn();
    } else {
      // 付租金
      const rent = this.calcRent(t.i);
      const ownerP = this.players[own.owner];
      this.log(`${p.name} 支付租金 ¥${rent} 给 ${ownerP.name}`);
      this.transfer(p, ownerP, rent);
      this.emit('payRent', { from: p, to: ownerP, rent, tile: t });
      this.endTurn();
    }
  }

  calcRent(i) {
    const t = this.tile(i);
    const own = this.owner(i);
    if (!own) return 0;
    const ownerP = this.players[own.owner];

    if (t.type === 'rail') {
      const cnt = ownerP.props.filter(x => this.tile(x).type === 'rail').length;
      return t.rent[Math.min(cnt - 1, 3)];
    }
    if (t.type === 'utility') {
      const cnt = ownerP.props.filter(x => this.tile(x).type === 'utility').length;
      const mult = cnt === 2 ? 10 : 4;
      return this.dice[0] * mult;
    }
    // property
    let rent = t.rent[own.houses];
    // 整组无房时租金翻倍
    if (own.houses === 0 && this.ownsFullGroup(own.owner, t.group)) rent *= 2;
    return rent;
  }

  ownsFullGroup(playerId, group) {
    const groupTiles = TILES.filter(t => t.group === group && t.type === 'property');
    return groupTiles.every(t => this.owner(t.i)?.owner === playerId);
  }

  buy(tileIndex) {
    const p = this.cur();
    const t = this.tile(tileIndex);
    this.pay(p, t.price);
    p.props.push(tileIndex);
    this.ownership[tileIndex] = { owner: p.id, houses: 0 };
    this.log(`${p.name} 购买了${t.name}（¥${t.price}）`);
    this.emit('bought', { player: p, tile: t });
    this.endTurn();
  }

  // 盖房
  buildHouse(tileIndex) {
    const p = this.cur();
    const t = this.tile(tileIndex);
    const own = this.owner(tileIndex);
    if (!own || own.owner !== p.id) return false;
    if (t.type !== 'property') return false;
    if (!this.ownsFullGroup(p.id, t.group)) return false;
    if (own.houses >= CONFIG.maxHouses) return false;
    if (p.money < t.house) return false;
    this.pay(p, t.house);
    own.houses++;
    this.log(`${p.name} 在${t.name}盖了${own.houses >= 5 ? '旅馆' : '第' + own.houses + '栋房'}`);
    this.emit('built', { player: p, tile: t });
    return true;
  }

  drawCard(type) {
    const deck = type === 'chance' ? this.chanceDeck : this.chestDeck;
    const card = deck.shift();
    deck.push(card); // 放回牌堆底
    this.emit('card', { type, card, player: this.cur() });
  }

  applyCard(card) {
    const p = this.cur();
    switch (card.action) {
      case 'money':
        if (card.amount >= 0) { p.money += card.amount; this.log(`${p.name} ${card.text}`); }
        else { this.pay(p, -card.amount); this.log(`${p.name} ${card.text}`); }
        this.endTurn(); break;
      case 'move': {
        const from = p.pos;
        if (card.to < from) { p.money += CONFIG.goReward; this.log(`${p.name} 经过起点+¥${CONFIG.goReward}`); }
        p.pos = card.to;
        this.emit('move', { player: p, from, to: card.to, steps: 0, teleport: true });
        break;
      }
      case 'moverel':
        this.movePlayer(card.step); break;
      case 'gotojail':
        this.sendToJail(p); this.endTurn(); break;
      case 'getoutjail':
        p.getOutCards++; this.log(`${p.name} 获得免狱卡`); this.endTurn(); break;
      case 'collect':
        this.players.forEach(o => {
          if (o.id !== p.id && !o.bankrupt) { this.transfer(o, p, card.amount); }
        });
        this.log(`${p.name} ${card.text}`); this.endTurn(); break;
      case 'repair': {
        let total = 0;
        p.props.forEach(i => { total += (this.owner(i)?.houses || 0) * card.perHouse; });
        this.pay(p, total); this.log(`${p.name} 维修支出 ¥${total}`); this.endTurn(); break;
      }
      default: this.endTurn();
    }
  }

  sendToJail(p) {
    p.pos = CONFIG.jailIndex;
    p.inJail = true;
    p.jailTurns = 0;
    this.log(`${p.name} 被送进监狱！`);
    this.emit('move', { player: p, from: p.pos, to: CONFIG.jailIndex, steps: 0, teleport: true });
  }

  pay(p, amount) {
    p.money -= amount;
    if (p.money < 0) this.checkBankrupt(p, null);
    this.emit('moneyChange', p);
  }

  transfer(from, to, amount) {
    const actual = Math.min(from.money + this.assetValue(from), amount);
    from.money -= amount;
    to.money += amount;
    if (from.money < 0) this.checkBankrupt(from, to);
    this.emit('moneyChange', from);
    this.emit('moneyChange', to);
  }

  assetValue(p) {
    let v = 0;
    p.props.forEach(i => {
      const t = this.tile(i);
      v += (t.price || 0) / 2;
      v += (this.owner(i)?.houses || 0) * ((t.house || 0) / 2);
    });
    return v;
  }

  checkBankrupt(p, creditor) {
    // 尝试变卖房产（简化：自动抵押全部资产）
    if (p.money < 0) {
      const total = this.assetValue(p);
      if (total >= -p.money) {
        // 抵押够还债：简化处理，直接把地产收归并补足
        p.money += total;
        this.log(`${p.name} 变卖资产 ¥${Math.round(total)} 还债`);
        p.props.forEach(i => { delete this.ownership[i]; });
        p.props = [];
        if (creditor) { creditor.money += 0; }
      }
      if (p.money < 0) {
        p.bankrupt = true;
        p.props.forEach(i => {
          if (creditor) { this.ownership[i].owner = creditor.id; creditor.props.push(i); }
          else delete this.ownership[i];
        });
        p.props = [];
        this.log(`💥 ${p.name} 破产出局！`);
        this.emit('bankrupt', p);
      }
    }
  }

  endTurn() {
    this.phase = 'end';
    this.emit('turnEnd');
    // 胜利判定
    const alive = this.players.filter(p => !p.bankrupt);
    if (alive.length <= 1) {
      this.emit('gameOver', alive[0]);
      return;
    }
  }

  nextPlayer() {
    do {
      this.current = (this.current + 1) % this.players.length;
    } while (this.players[this.current].bankrupt);
    this.phase = 'roll';
    this.emit('turnStart', this.cur());
  }
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
