/**
 * 游戏 UI（DOM 层）
 *
 * 负责所有 Canvas 之外的信息展示与交互：
 * 阳光数、倒计时、植物卡片、开始/重开按钮、暂停、结束弹窗、提示消息。
 *
 * UI 只订阅游戏事件与读取查询接口，不直接操作游戏内部数据。
 * Canvas 元素由 main.ts 创建并插入到 `#stage-slot` 中，UI 不持有渲染引用。
 */

import type { Game } from '../game/Game';
import { PLANT_ORDER, PLANT_REGISTRY, type PlantKind } from '../entities/PlantRegistry';
import { GAME_DURATION } from '../utils/constants';

/** 创建元素的小工具 */
function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export class GameUI {
  private game: Game;
  private root: HTMLElement;

  /** 卡片元素引用 */
  private cardEls = new Map<PlantKind, HTMLButtonElement>();

  /** 顶部信息 */
  private sunValueEl!: HTMLElement;
  private timeValueEl!: HTMLElement;
  private timeBarEl!: HTMLElement;
  private killValueEl!: HTMLElement;

  /** 遮罩面板 */
  private overlayEl!: HTMLElement;
  private overlayTitleEl!: HTMLElement;
  private overlayDescEl!: HTMLElement;
  private overlayStatsEl!: HTMLElement;
  private overlayBtnEl!: HTMLButtonElement;

  /** 暂停按钮 */
  private pauseBtnEl!: HTMLButtonElement;

  /** 消息提示容器 */
  private toastEl!: HTMLElement;

  /** 画布挂载槽 */
  private stageSlotEl!: HTMLElement;

  /** 解绑集合 */
  private disposers: (() => void)[] = [];

  /** 上一帧的阳光值，用于数字跳动动画 */
  private lastSun = -1;

  /** 是否已初始化 */
  private mounted = false;

  constructor(root: HTMLElement, game: Game) {
    this.root = root;
    this.game = game;
  }

  /** 构建 DOM 并绑定事件 */
  mount(): void {
    if (this.mounted) return;
    this.mounted = true;

    this.root.innerHTML = '';

    const shell = el('div', 'game-shell');

    // ---------- 顶部 HUD ----------
    const hud = el('header', 'hud');

    const titleBlock = el('div', 'hud-title');
    titleBlock.append(
      el('span', 'hud-title-main', '植物大战僵尸'),
      el('span', 'hud-title-sub', 'DEMO · Day 1'),
    );

    const sunBadge = el('div', 'sun-badge');
    sunBadge.id = 'sun-badge';
    const sunIcon = el('span', 'sun-badge-icon');
    sunIcon.innerHTML = sunSvg();
    this.sunValueEl = el('span', 'sun-badge-value', '150');
    this.sunValueEl.id = 'sun-value';
    sunBadge.append(sunIcon, this.sunValueEl);

    const stats = el('div', 'hud-stats');
    const timeBlock = el('div', 'stat-block');
    timeBlock.append(el('span', 'stat-label', '剩余时间'));
    this.timeValueEl = el('span', 'stat-value', '02:00');
    this.timeValueEl.id = 'time-value';
    timeBlock.append(this.timeValueEl);

    const killBlock = el('div', 'stat-block');
    killBlock.append(el('span', 'stat-label', '已消灭'));
    this.killValueEl = el('span', 'stat-value', '0');
    this.killValueEl.id = 'kill-value';
    killBlock.append(this.killValueEl);
    stats.append(timeBlock, killBlock);

    hud.append(titleBlock, sunBadge, stats);

    // 时间进度条
    const timeBarWrap = el('div', 'time-bar-wrap');
    this.timeBarEl = el('div', 'time-bar-fill');
    this.timeBarEl.style.width = '100%';
    timeBarWrap.append(this.timeBarEl);

    // ---------- 卡片栏 ----------
    const cardBar = el('div', 'card-bar');
    const cardList = el('div', 'card-list');

    for (const kind of PLANT_ORDER) {
      const def = PLANT_REGISTRY[kind];
      const card = el('button', 'plant-card');
      card.type = 'button';
      card.dataset['kind'] = kind;
      card.id = `card-${kind}`;
      card.setAttribute('aria-label', `选择${def.name}，消耗 ${def.cost} 阳光`);

      const art = el('div', 'card-art');
      art.innerHTML = plantSvg(kind);

      const cost = el('div', 'card-cost');
      cost.innerHTML = `${sunSvg()}<span>${def.cost}</span>`;

      const name = el('div', 'card-name', def.name);

      card.append(art, name, cost);

      const onClick = () => {
        this.game.selectCard(kind);
      };
      card.addEventListener('click', onClick);
      this.disposers.push(() => card.removeEventListener('click', onClick));

      cardList.append(card);
      this.cardEls.set(kind, card);
    }

    const cardHint = el('div', 'card-hint');
    cardHint.innerHTML =
      '<kbd>1</kbd> 向日葵 <kbd>2</kbd> 豌豆射手 <kbd>Esc</kbd> 取消 <kbd>右键</kbd> 取消';

    cardBar.append(cardList, cardHint);

    // ---------- 舞台 ----------
    const stageRow = el('div', 'stage-row');
    const stage = el('div', 'stage');
    this.stageSlotEl = el('div', 'stage-slot');
    this.stageSlotEl.id = 'stage-slot';
    stage.append(this.stageSlotEl);

    const sidePanel = el('aside', 'side-panel');
    sidePanel.append(el('h3', 'panel-title', '操作说明'), this.buildTipList());

    stageRow.append(stage, sidePanel);

    // ---------- 控制按钮 ----------
    const controls = el('div', 'controls');
    const startBtn = el('button', 'btn btn-primary', '开始游戏');
    startBtn.type = 'button';
    startBtn.id = 'btn-start';

    this.pauseBtnEl = el('button', 'btn btn-ghost', '暂停');
    this.pauseBtnEl.type = 'button';
    this.pauseBtnEl.id = 'btn-pause';
    this.pauseBtnEl.disabled = true;

    const restartBtn = el('button', 'btn btn-ghost', '重新开始');
    restartBtn.type = 'button';
    restartBtn.id = 'btn-restart';

    controls.append(startBtn, this.pauseBtnEl, restartBtn);

    // ---------- 遮罩 ----------
    this.overlayEl = el('div', 'overlay');
    this.overlayEl.id = 'overlay';
    const panel = el('div', 'overlay-panel');
    this.overlayTitleEl = el('h2', 'overlay-title', '');
    this.overlayTitleEl.id = 'overlay-title';
    this.overlayDescEl = el('p', 'overlay-desc', '');
    this.overlayStatsEl = el('div', 'overlay-stats', '');
    this.overlayBtnEl = el('button', 'btn btn-primary overlay-btn', '开始游戏');
    this.overlayBtnEl.type = 'button';
    this.overlayBtnEl.id = 'btn-overlay';
    panel.append(
      this.overlayTitleEl,
      this.overlayDescEl,
      this.overlayStatsEl,
      this.overlayBtnEl,
    );
    this.overlayEl.append(panel);

    // ---------- 提示 ----------
    this.toastEl = el('div', 'toast-container');
    this.toastEl.id = 'toast-container';

    // 组装
    shell.append(
      hud,
      timeBarWrap,
      cardBar,
      stageRow,
      controls,
      this.overlayEl,
      this.toastEl,
    );
    this.root.append(shell);

    this.bindButtons(startBtn, restartBtn);
    this.bindGameEvents();

    this.showReadyOverlay();
    this.syncSun(this.game.getSun());
  }

  /** 供 main.ts 把 Canvas 插入舞台 */
  getStageSlot(): HTMLElement {
    return this.stageSlotEl;
  }

  /** 操作说明列表 */
  private buildTipList(): HTMLElement {
    const list = el('ul', 'tip-list');
    const tips = [
      '点击卡片选中植物，再点击草坪种植',
      '点击阳光收集资源',
      '向日葵产出阳光，豌豆射手攻击同排僵尸',
      '存活 120 秒即可获胜',
      '僵尸走到最左侧即失败',
    ];
    for (const tip of tips) {
      list.append(el('li', '', tip));
    }

    const legend = el('div', 'legend');
    legend.innerHTML = `
      <div class="legend-row"><span class="legend-dot" style="background:#f7c948"></span>向日葵 · 50 阳光</div>
      <div class="legend-row"><span class="legend-dot" style="background:#4c9c39"></span>豌豆射手 · 100 阳光</div>
      <div class="legend-row"><span class="legend-dot" style="background:#9ac16b"></span>普通僵尸 · 200 HP</div>
    `;
    list.append(legend);
    return list;
  }

  /** 顶部控制按钮 */
  private bindButtons(startBtn: HTMLButtonElement, restartBtn: HTMLButtonElement): void {
    const onStart = () => {
      if (this.game.getPhase() === 'ready') {
        this.game.start();
      } else {
        this.game.restart();
      }
      this.hideOverlay();
    };
    const onRestart = () => {
      this.game.restart();
      this.hideOverlay();
      this.showToast('游戏已重新开始');
    };
    const onPause = () => {
      this.game.togglePause();
    };
    const onOverlay = () => {
      if (this.game.getPhase() === 'ready') {
        this.game.start();
      } else {
        this.game.restart();
      }
      this.hideOverlay();
    };

    startBtn.addEventListener('click', onStart);
    restartBtn.addEventListener('click', onRestart);
    this.pauseBtnEl.addEventListener('click', onPause);
    this.overlayBtnEl.addEventListener('click', onOverlay);

    // 点击遮罩背景同样可以开始/重开（弹窗本体不触发）
    const onOverlayBackdrop = (e: MouseEvent) => {
      if (e.target !== this.overlayEl) return;
      onOverlay();
    };
    this.overlayEl.addEventListener('click', onOverlayBackdrop);

    this.disposers.push(
      () => startBtn.removeEventListener('click', onStart),
      () => restartBtn.removeEventListener('click', onRestart),
      () => this.pauseBtnEl.removeEventListener('click', onPause),
      () => this.overlayBtnEl.removeEventListener('click', onOverlay),
      () => this.overlayEl.removeEventListener('click', onOverlayBackdrop),
    );
  }

  /** 订阅游戏事件 */
  private bindGameEvents(): void {
    const bus = this.game.bus;

    this.disposers.push(
      bus.on('sunChanged', ({ sun }) => this.syncSun(sun)),
      bus.on('selectionChanged', ({ kind }) => this.syncSelection(kind)),
      bus.on('phaseChanged', ({ phase }) => this.syncPhase(phase)),
      bus.on('plantPlaced', ({ kind }) => {
        this.showToast(`已种植 ${PLANT_REGISTRY[kind].name}`);
      }),
      bus.on('plantRejected', ({ reason }) => {
        if (reason === 'not-enough-sun') this.showToast('阳光不足', 'warn');
        else if (reason === 'occupied') this.showToast('这里已经有植物了', 'warn');
      }),
      bus.on('zombieKilled', () => this.syncKills()),
      bus.on('restarted', () => this.resetHud()),
    );
  }

  /** 重置 HUD */
  private resetHud(): void {
    if (this.killValueEl) this.killValueEl.textContent = '0';
    this.lastSun = -1;
    this.syncSun(this.game.getSun());
    this.syncSelection(null);
    this.hideOverlay();
  }

  /** 更新阳光显示 */
  private syncSun(sun: number): void {
    if (!this.sunValueEl) return;
    this.sunValueEl.textContent = String(Math.floor(sun));

    if (this.lastSun !== -1 && sun !== this.lastSun) {
      this.sunValueEl.classList.remove('bump');
      void this.sunValueEl.offsetWidth;
      this.sunValueEl.classList.add('bump');
    }
    this.lastSun = sun;

    for (const [kind, card] of this.cardEls) {
      card.classList.toggle('unaffordable', sun < PLANT_REGISTRY[kind].cost);
    }
  }

  /** 更新卡片选中样式 */
  private syncSelection(kind: PlantKind | null): void {
    for (const [cardKind, card] of this.cardEls) {
      card.classList.toggle('selected', cardKind === kind);
    }
    this.root.classList.toggle('has-selection', kind !== null);
  }

  /** 更新已消灭数量 */
  private syncKills(): void {
    if (!this.killValueEl) return;
    this.killValueEl.textContent = String(this.game.state.stats.zombiesKilled);
  }

  /** 阶段变化 */
  private syncPhase(phase: string): void {
    if (this.pauseBtnEl) {
      this.pauseBtnEl.disabled = phase !== 'playing' && phase !== 'paused';
      this.pauseBtnEl.textContent = phase === 'paused' ? '继续' : '暂停';
    }

    if (phase === 'won') {
      this.showEndOverlay(true);
    } else if (phase === 'lost') {
      this.showEndOverlay(false);
    } else if (phase === 'paused') {
      this.showToast('已暂停');
    }
  }

  // -------------------------------------------------------------------------
  // 遮罩
  // -------------------------------------------------------------------------

  /** 显示开始界面 */
  showReadyOverlay(): void {
    this.overlayEl.classList.add('visible');
    this.overlayEl.dataset['mode'] = 'ready';
    this.overlayTitleEl.textContent = '植物大战僵尸';
    this.overlayDescEl.textContent =
      '种植向日葵积累阳光，布置豌豆射手抵御僵尸。存活 120 秒即可获胜！';
    this.overlayStatsEl.innerHTML = '';
    this.overlayBtnEl.textContent = '开始游戏';
  }

  /** 显示结束界面 */
  private showEndOverlay(won: boolean): void {
    const stats = this.game.state.stats;
    this.overlayEl.classList.add('visible');
    this.overlayEl.dataset['mode'] = won ? 'won' : 'lost';
    this.overlayTitleEl.textContent = won ? '🎉 胜利！' : '💀 防线被突破';
    this.overlayDescEl.textContent = won
      ? '你成功守住了草坪，僵尸全军覆没！'
      : '僵尸闯进了房子，再来一次吧。';

    this.overlayStatsEl.innerHTML = `
      <div class="overlay-stat"><span>消灭僵尸</span><strong>${stats.zombiesKilled}</strong></div>
      <div class="overlay-stat"><span>种植植物</span><strong>${stats.plantsPlaced}</strong></div>
      <div class="overlay-stat"><span>收集阳光</span><strong>${stats.sunCollected}</strong></div>
      <div class="overlay-stat"><span>存活时间</span><strong>${Math.floor(
        this.game.state.elapsed / 1000,
      )}s</strong></div>
    `;
    this.overlayBtnEl.textContent = '再来一局';
  }

  /** 隐藏遮罩 */
  hideOverlay(): void {
    this.overlayEl?.classList.remove('visible');
  }

  // -------------------------------------------------------------------------
  // 提示
  // -------------------------------------------------------------------------

  /** 显示浮动提示 */
  showToast(message: string, type: 'info' | 'warn' = 'info'): void {
    if (!this.toastEl) return;

    // 同类提示合并，避免刷屏
    const existing = Array.from(this.toastEl.children).find(
      (node) => (node as HTMLElement).dataset['msg'] === message,
    );
    if (existing) {
      const node = existing as HTMLElement;
      node.classList.remove('show');
      void node.offsetWidth;
      node.classList.add('show');
      return;
    }

    const toast = el('div', `toast toast-${type}`, message);
    toast.dataset['msg'] = message;
    this.toastEl.append(toast);
    requestAnimationFrame(() => toast.classList.add('show'));

    window.setTimeout(() => {
      toast.classList.remove('show');
      window.setTimeout(() => toast.remove(), 320);
    }, 1500);

    while (this.toastEl.children.length > 3) {
      this.toastEl.firstElementChild?.remove();
    }
  }

  // -------------------------------------------------------------------------
  // 每帧刷新（由外部驱动）
  // -------------------------------------------------------------------------

  /** 刷新倒计时与进度条 */
  tick(): void {
    const remaining = this.game.getRemainingMs();
    const seconds = Math.ceil(remaining / 1000);
    const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
    const ss = String(seconds % 60).padStart(2, '0');

    if (this.timeValueEl) this.timeValueEl.textContent = `${mm}:${ss}`;
    if (this.timeBarEl) {
      const ratio = Math.max(0, Math.min(1, remaining / GAME_DURATION));
      this.timeBarEl.style.width = `${ratio * 100}%`;
      this.timeBarEl.classList.toggle('urgent', ratio < 0.25);
    }

    const sun = this.game.getSun();
    if (sun !== this.lastSun) this.syncSun(sun);
  }

  /** 销毁 UI */
  destroy(): void {
    for (const dispose of this.disposers) dispose();
    this.disposers = [];
    this.root.innerHTML = '';
    this.mounted = false;
  }
}

// ---------------------------------------------------------------------------
// 内联 SVG 图标
// ---------------------------------------------------------------------------

/** 阳光图标 */
function sunSvg(): string {
  return `<svg viewBox="0 0 24 24" aria-hidden="true" class="icon-sun">
    <circle cx="12" cy="12" r="6" fill="#ffd93d"/>
    <circle cx="12" cy="12" r="6" fill="none" stroke="#f2a900" stroke-width="1.2"/>
    <g stroke="#ffd93d" stroke-width="1.8" stroke-linecap="round">
      <line x1="12" y1="1" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="23"/>
      <line x1="1" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="23" y2="12"/>
      <line x1="4.2" y1="4.2" x2="6.4" y2="6.4"/><line x1="17.6" y1="17.6" x2="19.8" y2="19.8"/>
      <line x1="19.8" y1="4.2" x2="17.6" y2="6.4"/><line x1="6.4" y1="17.6" x2="4.2" y2="19.8"/>
    </g>
  </svg>`;
}

/** 植物卡片插图 */
function plantSvg(kind: PlantKind): string {
  if (kind === 'sunflower') {
    const petals = Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2;
      const cx = (32 + Math.cos(a) * 15).toFixed(1);
      const cy = (26 + Math.sin(a) * 15).toFixed(1);
      const deg = ((a * 180) / Math.PI).toFixed(1);
      return `<ellipse cx="${cx}" cy="${cy}" rx="7.5" ry="5" fill="#f7c948" transform="rotate(${deg} ${cx} ${cy})"/>`;
    }).join('');

    return `<svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 40 L32 56" stroke="#4e8c3a" stroke-width="5" stroke-linecap="round"/>
      <path d="M32 48 C24 48 20 44 18 40 C24 38 30 40 32 48Z" fill="#5aa63f"/>
      <path d="M32 52 C40 52 44 48 46 44 C40 42 34 44 32 52Z" fill="#5aa63f"/>
      ${petals}
      <circle cx="32" cy="26" r="11" fill="#8d5b2d"/>
      <circle cx="28" cy="22" r="1.6" fill="#3a2410"/>
      <circle cx="36" cy="22" r="1.6" fill="#3a2410"/>
      <path d="M28 30 Q32 33 36 30" stroke="#3a2410" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    </svg>`;
  }

  return `<svg viewBox="0 0 64 64" aria-hidden="true">
    <path d="M28 42 L26 58" stroke="#3e7d2e" stroke-width="5" stroke-linecap="round"/>
    <path d="M26 50 C18 50 15 46 14 42 C20 40 25 42 26 50Z" fill="#5aa63f"/>
    <path d="M27 54 C34 54 38 51 40 47 C34 45 29 47 27 54Z" fill="#5aa63f"/>
    <ellipse cx="40" cy="24" rx="13" ry="10" fill="#4c9c39"/>
    <circle cx="22" cy="22" r="14" fill="#5cb045"/>
    <ellipse cx="18" cy="16" rx="5" ry="3.4" fill="#8ed86a" opacity="0.7"/>
    <circle cx="17" cy="21" r="3.6" fill="#fff"/>
    <circle cx="27" cy="21" r="3.6" fill="#fff"/>
    <circle cx="18" cy="21.5" r="1.7" fill="#22201d"/>
    <circle cx="28" cy="21.5" r="1.7" fill="#22201d"/>
    <ellipse cx="50" cy="24" rx="5.5" ry="6.6" fill="#2f6b23"/>
  </svg>`;
}
