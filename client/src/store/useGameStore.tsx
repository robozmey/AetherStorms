import { create } from "zustand";
import { chooseMove } from "../core/ai";
import { getCard } from "../core/cards";
import { getLegalTargets, canPlayCard } from "../core/interpreter";
import { passTurn, takeAction } from "../core/moves";
import { createInitialGame } from "../core/setup";
import type { Action, CardId, GameState, Result, TargetSelection } from "../core/types";

type PendingPlay =
  | { kind: "skill"; cardId: CardId }
  | { kind: "base"; cardId: CardId; discardCardId: CardId };

const BOT_ACTION_DELAY_MS = 750;

interface GameStore {
  state: GameState;
  pendingPlay: PendingPlay | null;
  selectingTargetFor: number | null;
  pendingTargets: TargetSelection[];
  basePanelDiscard: CardId | null;
  message: string;
  startSkill: (cardId: CardId) => void;
  openBasePanel: (discardCardId: CardId) => void;
  chooseBase: (baseCardId: CardId) => void;
  selectTarget: (unitId: string) => void;
  cancelSelection: () => void;
  dispatch: (action: Action) => Result;
  reset: () => void;
}

function activeUnit(state: GameState) {
  return state.units[state.order[state.activeIndex]];
}

async function runBots(set: (partial: Partial<GameStore>) => void, get: () => GameStore) {
  for (let count = 0; count < get().state.order.length; count += 1) {
    const beforeDelay = get().state;
    if (beforeDelay.phase !== "battle" || activeUnit(beforeDelay).kind === "player") return;
    await new Promise<void>((resolve) => window.setTimeout(resolve, BOT_ACTION_DELAY_MS));
    const { state } = get();
    if (state.phase !== "battle" || activeUnit(state).kind === "player") return;
    const active = activeUnit(state);
    const action = chooseMove(state, active);
    if (action) takeAction(state, active.id, action);
    else passTurn(state);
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

  const firstEffectIndex = card.effects.findIndex((effect) => effect.target === "chosen");
  if (
    card.effects.some(
      (effect) => effect.target === "chosen" && getLegalTargets(state, active, effect).length === 0,
    )
  ) {
    set({ message: "Для этой карты сейчас нет доступных целей" });
    return;
  }
  if (firstEffectIndex < 0) {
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
    selectingTargetFor: firstEffectIndex,
    pendingTargets: [],
    basePanelDiscard: null,
    message: "",
  });
}

export const useGameStore = create<GameStore>((set, get) => ({
  state: createInitialGame(),
  pendingPlay: null,
  selectingTargetFor: null,
  pendingTargets: [],
  basePanelDiscard: null,
  message: "",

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
    const effect = card.effects[selectingTargetFor];
    if (!getLegalTargets(state, source, effect).includes(unitId)) return;

    const selections = [...pendingTargets, { effectIndex: selectingTargetFor, unitId }];
    const nextEffectIndex = card.effects.findIndex(
      (candidate, index) => candidate.target === "chosen" && index > selectingTargetFor,
    );
    if (nextEffectIndex >= 0) {
      set({ pendingTargets: selections, selectingTargetFor: nextEffectIndex });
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
    void runBots(set, get);
    return result;
  },

  reset: () => {
    const state = createInitialGame();
    set({
      state,
      pendingPlay: null,
      selectingTargetFor: null,
      pendingTargets: [],
      basePanelDiscard: null,
      message: "",
    });
  },
}));
