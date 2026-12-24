/**
 * Données fictives du mode démonstration (VITE_DEMO=1).
 * Aucun poste, aucune adresse et aucun nom ne vient du lycée.
 */
type Row = Record<string, unknown> & { id: string };

let seed = 7;
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const pick = <T,>(values: readonly T[]): T => values[Math.floor(random() * values.length)];
const ago = (days: number) => new Date(Date.now() - days * 864e5 - random() * 6e6).toISOString();
const day = (days: number) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);
const uuid = (n: number) => `d3300000-0000-4000-8000-${String(n).padStart(12, "0")}`;

export const DEMO_USER = { id: uuid(900001), email: "technicien@demo.fr" };

const rooms = ["Atelier", "Salle 104", "Salle 106", "Réserve"].map((name, index) => ({
  id: uuid(800001 + index),
  name,
  description: null,
  created_at: ago(300),
  updated_at: ago(300),
}));

const models = [
  ["HP", "Compaq 6200 Pro", "Core i3-2100"],
  ["HP", "Compaq 8200 Elite", "Core i5-2400"],
  ["Dell", "OptiPlex 390", "Core i3-2120"],
  ["Dell", "OptiPlex 7010", "Core i5-3470"],
  ["Lenovo", "ThinkCentre M73", "Core i3-4130"],
  ["Lenovo", "ThinkCentre M91p", "Core i5-2400"],
  ["Acer", "Veriton X2610", "Pentium G620"],
] as const;

const faults = [
  "Écran noir au démarrage, trois bips. Mémoire à tester.",
  "S'éteint au bout de dix minutes. Ventilateur bloqué.",
  "Mot de passe du BIOS inconnu.",
  "Aucun disque détecté au démarrage.",
];
const dead = ["Carte mère brûlée près du connecteur 24 broches.", "Boîtier vidé pour les pièces."];

const pcs: Row[] = Array.from({ length: 48 }, (_, index) => {
  const n = 101 + index;
  const [marque, modele, processeur] = models[index % 7 === 6 ? 6 : Math.floor(random() * 6)];
  const added = 210 - index * 4.2;
  const etat = [9, 31].includes(index) ? "HS" : [4, 17, 26, 40].includes(index) ? "Panne" : "OK";
  const stripped = [3, 12, 20, 29, 37, 44].includes(index);
  const unread = index > 43 && !stripped;
  const mac = Array.from({ length: 3 }, () => Math.floor(random() * 256).toString(16).padStart(2, "0").toUpperCase());

  return {
    id: uuid(n),
    poste: `PC-${n}`,
    category: "PC",
    marque,
    modele,
    numero_serie: `DEMO-${n}`,
    etat,
    date_achat: null,
    fin_garantie: null,
    notes: etat === "HS" ? dead[index === 9 ? 0 : 1] : etat === "Panne" ? faults[[4, 17, 26, 40].indexOf(index)] : null,
    qr_code: null,
    processeur,
    ram: stripped && index % 2 === 0 ? "non" : pick(["4 Go", "4 Go", "8 Go", "8 Go", "2 Go"]),
    capacite_dd: (stripped && index !== 20) || etat === "HS" ? "non" : pick(["500 Go", "250 Go", "500 Go", "SSD 240 Go"]),
    alimentation: !(etat === "HS" || index === 20),
    os: stripped || etat === "HS" ? "non" : unread ? null : pick(["Windows 10", "Windows 10", "Windows 7", "Linux Mint"]),
    adresse_mac: unread ? null : `02:00:5E:${mac.join(":")}`,
    location_id: rooms[index < 14 ? 1 : index < 28 ? 2 : index < 40 ? 0 : 3].id,
    created_at: ago(added),
    updated_at: ago(Math.max(0.1, added * random() * 0.35)),
  };
});

const others: Row[] = (
  [
    ["Écran", "Philips", "221B6", 22],
    ["Switch", "Cisco", "Catalyst 2960", 4],
    ["Routeur", "Cisco", "1941", 3],
    ["Imprimante", "Brother", "HL-L2350DW", 2],
    ["Onduleur", "Eaton", "Ellipse ECO 650", 2],
  ] as const
).flatMap(([category, marque, modele, count], group) =>
  Array.from({ length: count }, (_, index) => ({
    id: uuid(1000 * (group + 1) + index),
    poste: `${category === "Écran" ? "EC" : category.slice(0, 2).toUpperCase()}-${String(index + 1).padStart(2, "0")}`,
    category,
    marque,
    modele,
    numero_serie: `DEMO-${group + 1}${String(index + 1).padStart(3, "0")}`,
    etat: category === "Écran" && index === 5 ? "Panne" : "OK",
    date_achat: group ? day(-900 + index * 40) : null,
    fin_garantie: group ? day(40 + index * 55 + group * 30) : null,
    notes: category === "Écran" && index === 5 ? "Image qui saute, câble VGA changé sans effet." : null,
    qr_code: null,
    processeur: null,
    ram: null,
    capacite_dd: null,
    alimentation: true,
    os: null,
    adresse_mac: null,
    location_id: rooms[index % 3].id,
    created_at: ago(150 - index * 5),
    updated_at: ago(20 + index),
  })),
);

const profile = { full_name: "Technicien (démo)", email: DEMO_USER.email };

export const tables: Record<string, Row[]> = {
  equipment: [...pcs, ...others].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))),
  locations: rooms,
  user_roles: [{ id: uuid(700001), user_id: DEMO_USER.id, role: "admin" }],
  profiles: [{ id: DEMO_USER.id, created_at: ago(300), ...profile }],
  system_logs: [],
  maintenance_logs: pcs
    .filter((pc) => pc.etat === "Panne")
    .map((pc, index) => ({
      id: uuid(600001 + index),
      equipment_id: pc.id,
      user_id: DEMO_USER.id,
      report_date: pc.updated_at,
      description_probleme: pc.notes,
      actions_effectuees: index === 0 ? "Barrettes testées une par une : la seconde est morte." : null,
      status: index === 0 ? "en_cours" : "ouvert",
      created_at: pc.updated_at,
      profiles: profile,
    })),
  scan_history: pcs.slice(0, 40).map((pc, index) => ({
    id: uuid(500001 + index),
    equipment_id: pc.id,
    user_id: DEMO_USER.id,
    scanned_at: pc.updated_at,
    scanner_notes: null,
  })),
};
