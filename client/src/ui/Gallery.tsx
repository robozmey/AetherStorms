import { getCard } from "@/core/cards";
import { getAllCharacters, getAllUnits, type Character } from "@/core/characters";
import { useGameStore } from "@/store/useGameStore";
import { useState } from "react";
import { CardDetailModal } from "./CardDetailModal";

const classNames = {
  tank: "Танк",
  warrior: "Воин",
  healer: "Целитель",
  shooter: "Стрелок",
  rogue: "Плут",
  support: "Поддержка",
  mage: "Маг",
};

function countCards(cardIds: string[]) {
  const counts = new Map<string, number>();
  for (const cardId of cardIds) counts.set(cardId, (counts.get(cardId) ?? 0) + 1);
  return [...counts.entries()];
}

function CharacterCard({ character }: { character: Character }) {
  const deck = countCards(character.deck);
  const [previewCardId, setPreviewCardId] = useState<string | null>(null);

  return (
    <article className="gallery-character">
      <header className="gallery-character-header">
        <div className="gallery-character-art" aria-hidden="true">
          {character.art
            ? <img src={character.art} alt="" />
            : <span>{character.name.slice(0, 1)}</span>}
        </div>
        <div>
          <span className="gallery-character-class">
            {character.kind === "unit" ? "Юнит · " : ""}
            {classNames[character.class]}
          </span>
          <h2>{character.name}</h2>
          <span className="gallery-health">♥ {character.maxHp} HP</span>
          {character.kind === "unit" && character.deckCooldown > 0 && (
            <span className="gallery-cooldown">Перезарядка: {character.deckCooldown} ход.</span>
          )}
        </div>
      </header>

      <section className="gallery-deck" aria-label={`Колода ${character.name}`}>
        <h3>Колода <span>{character.deck.length}</span></h3>
        <div className="gallery-card-grid">
          {deck.length === 0 ? (
            <p className="gallery-empty-deck">В колоде нет карт</p>
          ) : deck.map(([cardId, count]) => {
            const card = getCard(cardId);
            return (
              <button
                type="button"
                className={`gallery-mini-card category-${card.category}`}
                key={cardId}
                onClick={() => setPreviewCardId(cardId)}
                aria-label={`Посмотреть карту ${card.name}`}
              >
                <div className="gallery-mini-art">
                  {card.art && <img src={card.art} alt="" />}
                  <span>{card.category === "attack" ? "⚔" : card.category === "heal" ? "+" : card.category === "defense" ? "⬡" : "◇"}</span>
                </div>
                <strong>{card.name}</strong>
                <small>{count > 1 ? `× ${count}` : card.cost.type === "shuffleDummy" ? "Пустышка" : "Без цены"}</small>
              </button>
            );
          })}
        </div>
      </section>

      <section className="gallery-base" aria-label={`Базовые действия ${character.name}`}>
        <h3>База <span>{character.base.length}</span></h3>
        <div className="gallery-base-list">
          {character.base.map((cardId) => {
            const card = getCard(cardId);
            return (
              <button
                type="button"
                className={`gallery-base-card category-${card.category}`}
                key={cardId}
                onClick={() => setPreviewCardId(cardId)}
                aria-label={`Посмотреть базовую карту ${card.name}`}
              >
                <span aria-hidden="true">{card.category === "heal" ? "+" : card.category === "attack" ? "⚔" : "↔"}</span>
                <strong>{card.name}</strong>
              </button>
            );
          })}
        </div>
      </section>
      {previewCardId && (
        <CardDetailModal cardId={previewCardId} onClose={() => setPreviewCardId(null)} />
      )}
    </article>
  );
}

export function Gallery() {
  const showLevelSelect = useGameStore((store) => store.showLevelSelect);
  const [activeTab, setActiveTab] = useState<"characters" | "units">("characters");
  const characters = getAllCharacters();
  const units = getAllUnits();
  const entries = activeTab === "characters" ? characters : units;

  return (
    <main className="gallery-screen">
      <header className="gallery-intro">
        <div>
          <span className="eyebrow">АРХИВ ОТРЯДА</span>
          <h1>{activeTab === "characters" ? "Галерея персонажей" : "Галерея юнитов"}</h1>
          <p>
            {activeTab === "characters"
              ? "Посмотрите все доступные персонажи, их колоды и базовые действия."
              : "Посмотрите юнитов, их колоды, базовые действия и перезарядку."}
          </p>
        </div>
        <button className="quiet-button" onClick={showLevelSelect}>К выбору уровня</button>
      </header>
      <nav className="gallery-tabs" aria-label="Категория галереи">
        <button
          type="button"
          className={activeTab === "characters" ? "active" : ""}
          aria-pressed={activeTab === "characters"}
          onClick={() => setActiveTab("characters")}
        >
          Персонажи <span>{characters.length}</span>
        </button>
        <button
          type="button"
          className={activeTab === "units" ? "active" : ""}
          aria-pressed={activeTab === "units"}
          onClick={() => setActiveTab("units")}
        >
          Юниты <span>{units.length}</span>
        </button>
      </nav>
      <div className="gallery-grid">
        {entries.map((character) => (
          <CharacterCard character={character} key={character.id} />
        ))}
      </div>
    </main>
  );
}
