import { create } from "zustand";
import { chooseMove } from "../core/ai";
import { getCard } from "../core/cards";
import {
  canPlayCard,
  getLegalTargetsForSlot,
  getTargetSlots,
} from "../core/interpreter";
import { passTurn, takeAction } from "../core/moves";
import { levels } from "../core/levels";
import { createInitialGame } from "../core/setup";
import type { Action, CardId, GameState, Result, TargetSelection } from "../core/types";
import type { TargetSlot } from "../core/cards";

type PendingPlay =
  | { kind: "skill"; cardId: CardId }
  | { kind: "base"; cardId: CardId; discardCardId: CardId };

export type ControlMode = "buttons" | "gestures";
export type BoardView = "standard" | "sprites";
export const SPRITE_HEIGHT_MIN = 60;
export const SPRITE_HEIGHT_MAX = 240;
export const DEFAULT_SPRITE_HEIGHT = 126;
export const ENEMY_SPRITE_SCALE_MIN = 1;
export const ENEMY_SPRITE_SCALE_MAX = 2;
export const DEFAULT_ENEMY_SPRITE_SCALE = 1.3;

const BOT_ACTION_DELAY_MS = 750;
let botGeneration = 0;
const storedControlMode = typeof window === "undefined"
  ? null
  : window.localStorage.getItem("aether-storms-control-mode");
const storedBoardView = typeof window === "undefined"
  ? null
  : window.localStorage.getItem("aether-storms-board-view");
const storedSpriteHeight = typeof window === "undefined"
  ? null
  : Number(window.localStorage.getItem("aether-storms-sprite-height"));
const storedEnemySpriteScale = typeof window === "undefined"
  ? null
  : Number(window.localStorage.getItem("aether-storms-enemy-sprite-scale"));
const initialSpriteHeight = storedSpriteHeight !== null
  && Number.isInteger(storedSpriteHeight)
  && storedSpriteHeight >= SPRITE_HEIGHT_MIN
  && storedSpriteHeight <= SPRITE_HEIGHT_MAX
  ? storedSpriteHeight
  : DEFAULT_SPRITE_HEIGHT;
const initialEnemySpriteScale = storedEnemySpriteScale !== null
  && Number.isFinite(storedEnemySpriteScale)
  && storedEnemySpriteScale >= ENEMY_SPRITE_SCALE_MIN
  && storedEnemySpriteScale <= ENEMY_SPRITE_SCALE_MAX
  ? storedEnemySpriteScale
  : DEFAULT_ENEMY_SPRITE_SCALE;

interface GameStore {
  screen: "level-select" | "gallery" | "battle";
  controlMode: ControlMode;
  boardView: BoardView;
  spriteHeight: number;
  enemySpriteScale: number;
  state: GameState;
  pendingPlay: PendingPlay | null;
  selectingTargetFor: TargetSlot | null;
  pendingTargets: TargetSelection[];
  basePanelDiscard: CardId | null;
  message: string;
  clearMessage: () => void;
  startSkill: (cardId: CardId) => void;
  openBasePanel: (discardCardId: CardId) => void;
  chooseBase: (baseCardId: CardId) => void;
  selectTarget: (unitId: string) => void;
  cancelSelection: () => void;
  dispatch: (action: Action) => Result;
  startLevel: (levelId: string) => void;
  restartLevel: () => void;
  showLevelSelect: () => void;
  showGallery: () => void;
  setControlMode: (mode: ControlMode) => void;
  setBoardView: (view: BoardView) => void;
  setSpriteHeight: (height: number) => void;
  setEnemySpriteScale: (scale: number) => void;
}

function activeUnit(state: GameState) {
  return state.units[state.order[state.activeIndex]];
}

async function runBots(
  set: (partial: Partial<GameStore>) => void,
  get: () => GameStore,
  generation: number,
) {
  while (true) {
    const current = get();
    if (generation !== botGeneration || current.screen !== "battle") return;
    const beforeDelay = current.state;
    if (beforeDelay.phase !== "battle") return;
    const waiting = activeUnit(beforeDelay);
    if (waiting.statuses.some((status) => status.id === "stun")) {
      passTurn(beforeDelay);
      set({ state: { ...beforeDelay, units: { ...beforeDelay.units }, log: [...beforeDelay.log] } });
      continue;
    }
    if (waiting.kind === "player") return;

    await new Promise<void>((resolve) => window.setTimeout(resolve, BOT_ACTION_DELAY_MS));
    const afterDelay = get();
    if (generation !== botGeneration || afterDelay.screen !== "battle") return;
    const { state } = afterDelay;
    if (state.phase !== "battle") return;
    const active = activeUnit(state);
    if (active.statuses.some((status) => status.id === "stun")) {
      passTurn(state);
      set({ state: { ...state, units: { ...state.units }, log: [...state.log] } });
      continue;
    }
    if (active.kind === "player") return;

    const action = chooseMove(state, active);
    if (action) {
      const result = takeAction(state, active.id, action);
      if (!result.ok) {
        set({ message: `Ход бота не выполнен: ${result.error}` });
        return;
      }
    } else {
      passTurn(state);
    }
    set({ state: { ...state, units: { ...state.units }, log: [...state.log] } });
  }
}

function prepareTargets(
  set: (partial: Partial<GameStore>) => void,
  get: () => GameStore,
  pendingPlay: PendingPlay,
) {
  const { state } = get();
  const active = activeUnit(state);
  const card = getCard(pendingPlay.cardId);
  const playability = canPlayCard(state, active, card);
  if (!playability.ok) {
    set({ message: playability.reason });
    return;
  }

  const targetSlots = getTargetSlots(card.effects);
  if (targetSlots.some((slot) => getLegalTargetsForSlot(state, active, card.effects, slot).length === 0)) {
    set({ message: "Для этой карты сейчас нет доступных целей" });
    return;
  }
  const firstSlot = targetSlots[0];
  if (!firstSlot) {
    const action: Action = pendingPlay.kind === "skill"
      ? { kind: "skill", cardId: pendingPlay.cardId, targets: [] }
      : {
          kind: "base",
          baseCardId: pendingPlay.cardId,
          discardCardId: pendingPlay.discardCardId,
          targets: [],
        };
    get().dispatch(action);
    return;
  }

  set({
    pendingPlay,
    selectingTargetFor: firstSlot,
    pendingTargets: [],
    basePanelDiscard: null,
    message: "",
  });
}

export const useGameStore = create<GameStore>((set, get) => ({
  screen: "level-select",
  controlMode: storedControlMode === "buttons" ? "buttons" : "gestures",
  boardView: storedBoardView === "standard" ? "standard" : "sprites",
  spriteHeight: initialSpriteHeight,
  enemySpriteScale: initialEnemySpriteScale,
  state: createInitialGame(levels[0].id),
  pendingPlay: null,
  selectingTargetFor: null,
  pendingTargets: [],
  basePanelDiscard: null,
  message: "",
  clearMessage: () => set({ message: "" }),

  startSkill: (cardId) => prepareTargets(set, get, { kind: "skill", cardId }),

  openBasePanel: (discardCardId) => {
    if (!activeUnit(get().state).hand.includes(discardCardId)) return;
    set({ basePanelDiscard: discardCardId, message: "" });
  },

  chooseBase: (baseCardId) => {
    const discardCardId = get().basePanelDiscard;
    if (!discardCardId) return;
    prepareTargets(set, get, { kind: "base", cardId: baseCardId, discardCardId });
  },

  selectTarget: (unitId) => {
    const { state, pendingPlay, selectingTargetFor, pendingTargets } = get();
    if (!pendingPlay || selectingTargetFor === null) return;
    const source = activeUnit(state);
    const card = getCard(pendingPlay.cardId);
    if (!getLegalTargetsForSlot(state, source, card.effects, selectingTargetFor).includes(unitId)) return;

    const selections = [...pendingTargets, { slot: selectingTargetFor, unitId }];
    const nextSlot = getTargetSlots(card.effects).find(
      (slot) => !selections.some((selection) => selection.slot === slot),
    );
    if (nextSlot) {
      set({ pendingTargets: selections, selectingTargetFor: nextSlot });
      return;
    }

    const action: Action = pendingPlay.kind === "skill"
      ? { kind: "skill", cardId: pendingPlay.cardId, targets: selections }
      : {
          kind: "base",
          baseCardId: pendingPlay.cardId,
          discardCardId: pendingPlay.discardCardId,
          targets: selections,
        };
    get().dispatch(action);
  },

  cancelSelection: () => set({
    pendingPlay: null,
    selectingTargetFor: null,
    pendingTargets: [],
    basePanelDiscard: null,
  }),

  dispatch: (action) => {
    const { state } = get();
    const active = activeUnit(state);
    const result = takeAction(state, active.id, action);
    if (!result.ok) {
      set({ message: result.error });
      return result;
    }
    set({
      state: { ...state, units: { ...state.units } },
      pendingPlay: null,
      selectingTargetFor: null,
      pendingTargets: [],
      basePanelDiscard: null,
      message: "",
    });
    const generation = ++botGeneration;
    void runBots(set, get, generation);
    return result;
  },

  startLevel: (levelId) => {
    const state = createInitialGame(levelId);
    botGeneration += 1;
    set({
      screen: "battle",
      state,
      pendingPlay: null,
      selectingTargetFor: null,
      pendingTargets: [],
      basePanelDiscard: null,
      message: "",
    });
  },

  restartLevel: () => {
    const state = createInitialGame(get().state.levelId);
    botGeneration += 1;
    set({
      screen: "battle",
      state,
      pendingPlay: null,
      selectingTargetFor: null,
      pendingTargets: [],
      basePanelDiscard: null,
      message: "",
    });
  },

  showLevelSelect: () => {
    botGeneration += 1;
    set({
      screen: "level-select",
      pendingPlay: null,
      selectingTargetFor: null,
      pendingTargets: [],
      basePanelDiscard: null,
      message: "",
    });
  },

  showGallery: () => {
    botGeneration += 1;
    set({
      screen: "gallery",
      pendingPlay: null,
      selectingTargetFor: null,
      pendingTargets: [],
      basePanelDiscard: null,
      message: "",
    });
  },

  setControlMode: (mode) => {
    window.localStorage.setItem("aether-storms-control-mode", mode);
    set({ controlMode: mode });
  },

  setBoardView: (view) => {
    window.localStorage.setItem("aether-storms-board-view", view);
    set({ boardView: view });
  },

  setSpriteHeight: (height) => {
    if (
      !Number.isInteger(height)
      || height < SPRITE_HEIGHT_MIN
      || height > SPRITE_HEIGHT_MAX
    ) {
      throw new RangeError(`Sprite height must be between ${SPRITE_HEIGHT_MIN} and ${SPRITE_HEIGHT_MAX}px`);
    }
    window.localStorage.setItem("aether-storms-sprite-height", String(height));
    set({ spriteHeight: height });
  },

  setEnemySpriteScale: (scale) => {
    if (
      !Number.isFinite(scale)
      || scale < ENEMY_SPRITE_SCALE_MIN
      || scale > ENEMY_SPRITE_SCALE_MAX
    ) {
      throw new RangeError(
        `Enemy sprite scale must be between ${ENEMY_SPRITE_SCALE_MIN} and ${ENEMY_SPRITE_SCALE_MAX}`,
      );
    }
    window.localStorage.setItem("aether-storms-enemy-sprite-scale", String(scale));
    set({ enemySpriteScale: scale });
  },
}));
