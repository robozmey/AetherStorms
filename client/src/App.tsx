import { useLayoutEffect } from "react";
import { useGameStore } from "@/store/useGameStore";
import { Board } from "@/ui/Board";
import { Hand } from "@/ui/Hand";
import { BasePanel } from "@/ui/BasePanel";
import { TargetPicker } from "@/ui/TargetPicker";
import { Result } from "@/ui/Result";
import { Header } from "@/ui/Header";
import { CombatLog } from "@/ui/CombatLog";
import { LevelSelect } from "@/ui/LevelSelect";
import { Gallery } from "@/ui/Gallery";
import { getLevel } from "@/core/levels";

export default function App() {
  const screen = useGameStore((store) => store.screen);
  const state = useGameStore((store) => store.state);
  const winner = state.winner;
  const basePanelDiscard = useGameStore((store) => store.basePanelDiscard);
  const level = getLevel(state.levelId);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [screen, winner]);

  return (
    <div className="app">
      <Header />
      {screen === "level-select" ? (
        <LevelSelect />
      ) : screen === "gallery" ? (
        <Gallery />
      ) : winner ? (
        <Result winner={winner} />
      ) : (
        <main className="game-layout">
          <section className="battle-heading">
            <div>
              <span className="eyebrow">
                ЗАДАНИЕ {String(level.number).padStart(2, "0")} · {level.region.toUpperCase()}
              </span>
              <h1>{level.name}</h1>
              <p>{level.description}</p>
            </div>
            <div className="objective">
              <span>ЦЕЛЬ · СТАДИЯ {state.stageIndex}/{level.stages.length}</span>
              <strong>{level.objective}</strong>
            </div>
          </section>
          <TargetPicker />
          <section className="combat-area">
            <Board />
            <CombatLog />
          </section>
          <Hand />
        </main>
      )}
      {basePanelDiscard && <BasePanel />}
    </div>
  );
}
