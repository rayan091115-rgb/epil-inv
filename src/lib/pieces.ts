import type { Equipment } from "@/types/equipment";

export type PieceKey = "processeur" | "ram" | "disque" | "alimentation" | "systeme" | "reseau";
export type PieceState = "present" | "absent" | "inconnu";

export interface Piece {
  key: PieceKey;
  label: string;
  state: PieceState;
  value: string;
}

/** Ce que l'élève note quand il ouvre un PC : « non » veut dire que la pièce n'y est pas. */
const read = (value?: string | null): { state: PieceState; value: string } => {
  const text = value?.trim();
  if (!text) return { state: "inconnu", value: "À relever" };
  if (/^(non|aucune?|absente?)\b/i.test(text)) return { state: "absent", value: "Manque" };
  return { state: "present", value: text };
};

export const getPieces = (item: Equipment): Piece[] => {
  if (item.category !== "PC") return [];

  return [
    { key: "processeur", label: "Processeur", ...read(item.processeur) },
    { key: "ram", label: "Mémoire", ...read(item.ram) },
    { key: "disque", label: "Disque dur", ...read(item.capaciteDd) },
    {
      key: "alimentation",
      label: "Alimentation",
      state: item.alimentation ? "present" : "absent",
      value: item.alimentation ? "Présente" : "Manque",
    },
    { key: "systeme", label: "Système", ...read(item.os) },
    { key: "reseau", label: "Adresse MAC", ...read(item.adresseMac) },
  ];
};

export type TaskKind = "hs" | "panne" | "piece" | "fiche";

export interface Task {
  item: Equipment;
  kind: TaskKind;
  title: string;
  action: string;
}

const list = (labels: string[]) => {
  const words = labels.map((label, index) => (index === 0 ? label : label.toLowerCase()));
  return words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} et ${words[words.length - 1]}`;
};

/** Une seule tâche par matériel, la plus grave d'abord. */
export const getTask = (item: Equipment): Task | null => {
  const pieces = getPieces(item);
  const missing = pieces.filter((piece) => piece.state === "absent").map((piece) => piece.label);
  const unknown = pieces.filter((piece) => piece.state === "inconnu").map((piece) => piece.label);
  const note = item.notes?.split(/[.\n]/)[0]?.trim();

  if (item.etat === "HS") {
    return { item, kind: "hs", title: note || "Ne démarre plus", action: "Récupérer les pièces" };
  }
  if (item.etat === "Panne") {
    return { item, kind: "panne", title: note || "Panne à diagnostiquer", action: "Ouvrir un rapport" };
  }
  if (missing.length > 0) {
    return {
      item,
      kind: "piece",
      title: `${list(missing)} à remonter`,
      action: missing.length > 1 ? `Remonter ${missing.length} pièces` : "Remonter la pièce",
    };
  }
  if (unknown.length > 0) {
    return { item, kind: "fiche", title: `${list(unknown)} à relever`, action: "Compléter la fiche" };
  }
  return null;
};

const RANK: Record<TaskKind, number> = { hs: 0, panne: 1, piece: 2, fiche: 3 };

export const getTasks = (equipment: Equipment[]): Task[] =>
  equipment
    .map(getTask)
    .filter((task): task is Task => task !== null)
    .sort((a, b) => RANK[a.kind] - RANK[b.kind] || a.item.updatedAt.localeCompare(b.item.updatedAt));

export const since = (iso: string): string => {
  const hours = Math.max(0, (Date.now() - new Date(iso).getTime()) / 36e5);
  if (hours < 1) return "à l'instant";
  if (hours < 24) return `${Math.floor(hours)} h`;
  const days = Math.floor(hours / 24);
  if (days < 45) return `${days} j`;
  return `${Math.round(days / 30)} mois`;
};

/** Les PC d'abord, puis « 9 » avant « 10 ». */
export const byPoste = (a: Equipment, b: Equipment) =>
  Number(b.category === "PC") - Number(a.category === "PC") ||
  a.poste.localeCompare(b.poste, "fr", { numeric: true });
