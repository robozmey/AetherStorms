import { getAllCards, type Card } from "@/core/cards";
import { getAllCharacters, getAllUnits, type Character } from "@/core/characters";
import { useGameStore } from "@/store/useGameStore";
import { useState } from "react";
import { CardDetailModal } from "./CardDetailModal";
import { CardFace } from "./CardFace";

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

function GalleryCardView({
  cardId,
  badge,
  onClick,
}: {
  cardId: string;
  badge?: string;
  onClick: () => void;
}) {
  return (
    <CardFace
      cardId={cardId}
      className="gallery-card"
      interactive
      badge={badge}
      onClick={onClick}
    >
      {null}
    </CardFace>
  );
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
            return (
              <GalleryCardView
                key={cardId}
                cardId={cardId}
                badge={count > 1 ? `×${count}` : undefined}
                onClick={() => setPreviewCardId(cardId)}
              />
            );
          })}
        </div>
      </section>

      <section className="gallery-base" aria-label={`Базовые действия ${character.name}`}>
        <h3>База <span>{character.base.length}</span></h3>
        <div className="gallery-card-grid">
          {character.base.map((cardId) => {
            return (
              <GalleryCardView
                key={cardId}
                cardId={cardId}
                onClick={() => setPreviewCardId(cardId)}
              />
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

function CardCatalog({ cards }: { cards: Card[] }) {
  const [previewCardId, setPreviewCardId] = useState<string | null>(null);

  return (
    <>
      <div className="gallery-catalog-grid" aria-label="Все карты">
        {cards.map((card) => (
          <GalleryCardView
            cardId={card.id}
            key={card.id}
            onClick={() => setPreviewCardId(card.id)}
          />
        ))}
      </div>
      {previewCardId && (
        <CardDetailModal cardId={previewCardId} onClose={() => setPreviewCardId(null)} />
      )}
    </>
  );
}

export function Gallery() {
  const showLevelSelect = useGameStore((store) => store.showLevelSelect);
  const [activeTab, setActiveTab] = useState<"characters" | "units" | "cards">("characters");
  const characters = getAllCharacters();
  const units = getAllUnits();
  const cards = getAllCards();
  const entries = activeTab === "characters" ? characters : units;

  const title = activeTab === "characters"
    ? "Галерея персонажей"
    : activeTab === "units"
      ? "Галерея юнитов"
      : "Галерея карт";
  const description = activeTab === "characters"
    ? "Посмотрите все доступные персонажи, их колоды и базовые действия."
    : activeTab === "units"
      ? "Посмотрите юнитов, их колоды, базовые действия и перезарядку."
      : "Все карты навыков и базовых действий. Нажмите на карту, чтобы открыть описание.";

  return (
    <main className="gallery-screen">
      <header className="gallery-intro">
        <div>
          <span className="eyebrow">АРХИВ ОТРЯДА</span>
          <h1>{title}</h1>
          <p>{description}</p>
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
        <button
          type="button"
          className={activeTab === "cards" ? "active" : ""}
          aria-pressed={activeTab === "cards"}
          onClick={() => setActiveTab("cards")}
        >
          Карты <span>{cards.length}</span>
        </button>
      </nav>
      {activeTab === "cards" ? (
        <CardCatalog cards={cards} />
      ) : (
        <div className="gallery-grid">
          {entries.map((character) => (
            <CharacterCard character={character} key={character.id} />
          ))}
        </div>
      )}
    </main>
  );
}
