import { useGameStore } from "@/store/useGameStore";
import { Board } from "@/ui/Board";
import { Hand } from "@/ui/Hand";
import { BasePanel } from "@/ui/BasePanel";
import { TargetPicker } from "@/ui/TargetPicker";
import { Result } from "@/ui/Result";
import { Header } from "@/ui/Header";
import { CombatLog } from "@/ui/CombatLog";

export default function App() {
  const winner = useGameStore((store) => store.state.winner);
  const basePanelDiscard = useGameStore((store) => store.basePanelDiscard);

  return (
    <div className="app">
      <Header />
      {winner ? (
        <Result winner={winner} />
      ) : (
        <main className="game-layout">
          <section className="battle-heading">
            <div>
              <span className="eyebrow">ЗАДАНИЕ 01 · ПРИГРАНИЧЬЕ</span>
              <h1>Зачистка заставы</h1>
              <p>Победите противников, используя навыки и базовые действия отряда.</p>
            </div>
            <div className="objective"><span>ЦЕЛЬ</span><strong>Устранить всех врагов</strong></div>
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
