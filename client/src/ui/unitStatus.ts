import type { Status } from "@/core/types";

interface StatusInfo {
  icon: string;
  name: string;
  description: string;
}

const statusInfoById: Record<string, StatusInfo> = {
  stun: {
    icon: "💤",
    name: "Оглушение",
    description: "Боец пропускает ход, когда становится активным.",
  },
};

export function getStatusInfo(statusId: string): StatusInfo {
  return statusInfoById[statusId] ?? {
    icon: "•",
    name: statusId,
    description: "Описание эффекта пока не добавлено.",
  };
}

export function formatTurns(turns: number) {
  const lastDigit = turns % 10;
  const lastTwoDigits = turns % 100;
  const noun = lastDigit === 1 && lastTwoDigits !== 11
    ? "ход"
    : lastDigit >= 2 && lastDigit <= 4 && (lastTwoDigits < 12 || lastTwoDigits > 14)
      ? "хода"
      : "ходов";
  return `${turns} ${noun}`;
}

export function formatStatusDuration(status: Status) {
  return status.duration === "untilEndOfBattle"
    ? "До конца боя"
    : `Осталось ${formatTurns(status.duration)}`;
}

export function describeStatus(status: Status) {
  const info = getStatusInfo(status.id);
  return `${info.name} — ${formatStatusDuration(status)}. ${info.description}`;
}
