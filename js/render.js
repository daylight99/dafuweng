/* ============================================================
 * render.js —— 棋盘 Canvas 渲染
 * 40 格沿正方形外圈排布，自适应尺寸
 * ============================================================ */

class BoardRenderer {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.game = game;
    this.size = 0;
    this.cell = 0;       // 角格边长
    this.side = 0;       // 边格短边
    this.tileRects = []; // 每格的 {x,y,w,h,rot}
    this.tokenIcons = {}; // 预加载的棋子图（可选）
    this.boardBg = null;  // 棋盘中心背景图（可选）
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));
  }

  // 加载可选的 AI 素材
  loadAssets(assets) {
    if (assets.boardBg) {
      const img = new Image();
      img.onload = () => this.draw();
      img.src = assets.boardBg;
      this.boardBg = img;
    }
  }

  resize() {
    const area = this.canvas.parentElement;
    const s = Math.min(area.clientWidth, area.clientHeight);
    const dpr = window.devicePixelRatio || 1;
    this.size = s;
    this.canvas.width = s * dpr;
    this.canvas.height = s * dpr;
    this.canvas.style.width = s + 'px';
    this.canvas.style.height = s + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // 11 等分：4 角 + 每边 9 个普通格
    this.cell = s * 0.14;             // 角格
    this.side = (s - 2 * this.cell) / 9; // 边格
    this.computeRects();
    this.draw();
  }

  // 计算 40 格位置。0=左下角(GO)，逆时针：底边→右边→顶边→左边
  computeRects() {
    const s = this.size, c = this.cell, sd = this.side;
    const rects = [];
    // 角 0：右下（起点） —— 采用经典布局：0右下,10左下(监狱),20左上,30右上
    // 底边 从右到左：0..10
    // 角格中心：右下
    rects[0] = { x: s - c, y: s - c, w: c, h: c, rot: 0, corner: true };
    for (let k = 1; k <= 9; k++) rects[k] = { x: s - c - k * sd, y: s - c, w: sd, h: c, rot: 0 };
    rects[10] = { x: 0, y: s - c, w: c, h: c, rot: 0, corner: true }; // 左下 监狱
    // 左边 从下到上：11..19
    for (let k = 1; k <= 9; k++) rects[10 + k] = { x: 0, y: s - c - k * sd, w: c, h: sd, rot: 90 };
    rects[20] = { x: 0, y: 0, w: c, h: c, rot: 0, corner: true }; // 左上 免费停车
    // 顶边 从左到右：21..29
    for (let k = 1; k <= 9; k++) rects[20 + k] = { x: c + (k - 1) * sd, y: 0, w: sd, h: c, rot: 180 };
    rects[30] = { x: s - c, y: 0, w: c, h: c, rot: 0, corner: true }; // 右上 入狱
    // 右边 从上到下：31..39
    for (let k = 1; k <= 9; k++) rects[30 + k] = { x: s - c, y: c + (k - 1) * sd, w: c, h: sd, rot: 270 };
    this.tileRects = rects;
  }

  draw() {
    const ctx = this.ctx, s = this.size;
    ctx.clearRect(0, 0, s, s);
    // 棋盘底
    ctx.fillStyle = '#eaf6f0';
    roundRect(ctx, 0, 0, s, s, 12); ctx.fill();

    // 中心区域背景
    const c = this.cell;
    const inner = { x: c, y: c, w: s - 2 * c, h: s - 2 * c };
    if (this.boardBg && this.boardBg.complete) {
      ctx.save();
      roundRect(ctx, inner.x, inner.y, inner.w, inner.h, 10); ctx.clip();
      ctx.drawImage(this.boardBg, inner.x, inner.y, inner.w, inner.h);
      ctx.restore();
    } else {
      ctx.fillStyle = '#dff0ea';
      roundRect(ctx, inner.x, inner.y, inner.w, inner.h, 10); ctx.fill();
      ctx.save();
      ctx.translate(s / 2, s / 2);
      ctx.rotate(-Math.PI / 4);
      ctx.fillStyle = 'rgba(45,108,223,0.12)';
      ctx.font = `bold ${s * 0.09}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('大富翁', 0, 0);
      ctx.restore();
    }

    // 画每格
    for (let i = 0; i < 40; i++) this.drawTile(i);
    // 画棋子
    this.drawTokens();
  }

  drawTile(i) {
    const ctx = this.ctx;
    const r = this.tileRects[i];
    const t = TILES[i];
    const own = this.game.ownership[i];

    // 底色
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#cbd6cf';
    ctx.lineWidth = 1;
    roundRect(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 4);
    ctx.fill(); ctx.stroke();

    // 色组条（地产）
    if (t.type === 'property' && t.group) {
      ctx.fillStyle = GROUP_COLORS[t.group];
      const bar = Math.min(r.w, r.h) * 0.20;
      if (r.rot === 0) roundRect(ctx, r.x + 1, r.y + 1, r.w - 2, bar, 3);
      else if (r.rot === 180) roundRect(ctx, r.x + 1, r.y + r.h - bar - 1, r.w - 2, bar, 3);
      else if (r.rot === 90) roundRect(ctx, r.x + r.w - bar - 1, r.y + 1, bar, r.h - 2, 3);
      else roundRect(ctx, r.x + 1, r.y + 1, bar, r.h - 2, 3);
      ctx.fill();
    }

    // 拥有者标记（边框）
    if (own) {
      ctx.strokeStyle = this.game.players[own.owner].token.color;
      ctx.lineWidth = 3;
      roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 4);
      ctx.stroke();
    }

    // 旋转坐标系，使每格内容朝向中心
    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.rotate(r.rot * Math.PI / 180);
    const lw = (r.rot === 90 || r.rot === 270) ? r.h : r.w;
    const lh = (r.rot === 90 || r.rot === 270) ? r.w : r.h;
    this.drawTileContent(t, own, lw, lh, r.corner, r.rot);
    ctx.restore();
  }

  // 在已旋转/居中的本地坐标系内绘制：圆形徽章图标 + 名字 + 价格
  // 本地坐标：y<0 朝棋盘内侧（色条侧），y>0 朝棋盘外缘
  drawTileContent(t, own, w, h, corner, rot) {
    const ctx = this.ctx;
    const cssColor = t.group ? GROUP_COLORS[t.group]
      : (t.type === 'rail' ? GROUP_COLORS.rail
      : t.type === 'utility' ? GROUP_COLORS.utility : '#9aa7bb');
    const colorBarH = (t.type === 'property' && t.group) ? h * 0.20 : 0;
    const top = -h / 2;   // 内侧边界
    const bottom = h / 2; // 外缘边界

    // —— 圆形徽章图标 ——（位于色条下方、格子上半部）
    const badgeR = corner ? Math.min(w, h) * 0.28 : Math.min(w, h) * 0.32;
    const bx = 0;
    const by = corner ? -h * 0.04 : top + colorBarH + badgeR + h * 0.04;
    // 阴影 + 渐变底盘
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.18)';
    ctx.shadowBlur = badgeR * 0.4;
    ctx.shadowOffsetY = badgeR * 0.12;
    const grad = ctx.createLinearGradient(bx, by - badgeR, bx, by + badgeR);
    grad.addColorStop(0, lighten(cssColor, 0.35));
    grad.addColorStop(1, cssColor);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // 内圈白边
    ctx.lineWidth = Math.max(1.2, badgeR * 0.08);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
    ctx.stroke();
    // 高光
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(bx, by - badgeR * 0.4, badgeR * 0.6, badgeR * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    // emoji 图标
    ctx.font = `${badgeR * 1.25}px "Segoe UI Emoji","Apple Color Emoji",sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(t.icon, bx, by + badgeR * 0.05);

    // —— 地标名字 ——（徽章与外缘之间）。顶边(rot180)需翻转文字使其正立
    const hasPrice = !corner && t.price;
    const nameY = corner ? by + badgeR + h * 0.18 : bottom - (hasPrice ? h * 0.20 : h * 0.10);
    let fontSize = corner ? h * 0.15 : h * 0.14;
    const maxW = w * 0.94;
    ctx.font = `bold ${fontSize}px sans-serif`;
    while (ctx.measureText(t.name).width > maxW && fontSize > 6) {
      fontSize -= 0.5;
      ctx.font = `bold ${fontSize}px sans-serif`;
    }
    this.drawFixedText(t.name, 0, nameY, rot, `bold ${fontSize}px sans-serif`, '#2c3e50');

    // —— 价格 ——
    if (hasPrice) {
      this.drawFixedText('¥' + t.price, 0, bottom - h * 0.07, rot, `${h * 0.115}px sans-serif`, '#8a97aa');
    }

    // —— 房屋标记（顶部色条处）——
    if (own && own.houses > 0) {
      const mark = own.houses >= 5 ? '🏨' : '🏠'.repeat(own.houses);
      ctx.font = `${h * 0.15}px "Segoe UI Emoji","Apple Color Emoji",sans-serif`;
      ctx.fillText(mark, 0, top + colorBarH * 0.5 + h * 0.02);
    }
  }

  // 在当前(已旋转)坐标系的 (x,y) 处绘制文字；若 rot===180 则就地翻转 180° 使文字正立
  drawFixedText(text, x, y, rot, font, color) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    if (rot === 180) ctx.rotate(Math.PI);
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  drawTokens() {
    const ctx = this.ctx;
    // 按格分组，避免重叠
    const byPos = {};
    this.game.players.forEach(p => {
      if (p.bankrupt) return;
      (byPos[p.pos] ||= []).push(p);
    });
    Object.entries(byPos).forEach(([pos, ps]) => {
      const r = this.tileRects[pos];
      ps.forEach((p, k) => {
        const off = (k - (ps.length - 1) / 2) * (Math.min(r.w, r.h) * 0.28);
        const cx = r.x + r.w / 2 + off;
        const cy = r.y + r.h * 0.66;
        const rad = Math.min(r.w, r.h) * 0.16;
        // 底圈
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fillStyle = p.token.color;
        ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
        // emoji
        ctx.font = `${rad * 1.4}px sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(p.token.emoji, cx, cy);
      });
    });
  }
}

function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// 将十六进制颜色按比例向白色混合，用于徽章高光渐变
function lighten(hex, amount) {
  const h = hex.replace('#', '');
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  const mix = (c) => Math.round(c + (255 - c) * amount);
  return `rgb(${mix(r)},${mix(g)},${mix(b)})`;
}
