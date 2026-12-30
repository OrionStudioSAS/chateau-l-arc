import { REPERES } from "@/lib/reperes";

export type Trou = {
  numero: number;
  /** Position de la pastille sur map.png, en % de l'image. */
  position: { x: number; y: number };
};

/**
 * Les 18 trous sur le plan du parcours. Tout le reste (par, handicap,
 * distances, description, conseil du pro, vidéo) se modifie dans le back-office :
 * EXPLORER_TROUS dans constants.ts, même ordre. Une distance vide : pas de
 * départ de cette couleur sur ce trou.
 */
export const TROUS: Trou[] = [
  { numero: 1, position: { x: 79.8, y: 35.8 } },
  { numero: 2, position: { x: 79.2, y: 43.8 } },
  { numero: 3, position: { x: 67.7, y: 43.1 } },
  { numero: 4, position: { x: 51.7, y: 56.8 } },
  { numero: 5, position: { x: 29.4, y: 34.9 } },
  { numero: 6, position: { x: 17.7, y: 22.6 } },
  { numero: 7, position: { x: 28.5, y: 14.4 } },
  { numero: 8, position: { x: 37.8, y: 9.0 } },
  { numero: 9, position: { x: 50.7, y: 15.5 } },
  { numero: 10, position: { x: 48.7, y: 34.1 } },
  { numero: 11, position: { x: 41.9, y: 44.9 } },
  { numero: 12, position: { x: 34.5, y: 83.8 } },
  { numero: 13, position: { x: 31.9, y: 71.8 } },
  { numero: 14, position: { x: 31.3, y: 63.7 } },
  { numero: 15, position: { x: 48.1, y: 76.6 } },
  { numero: 16, position: { x: 47.4, y: 84.4 } },
  { numero: 17, position: { x: 36.7, y: 36.5 } },
  { numero: 18, position: { x: 41.2, y: 22.3 } },
];

/** Nombres de la carte de score, contrôlés à la saisie et à la publication. */
export const NOMBRES_TROU: Record<string, { min: number; max: number; facultatif?: boolean }> = {
  par: { min: 3, max: 6 },
  hcp: { min: 1, max: 18 },
  ...Object.fromEntries(REPERES.map(({ cle }) => [cle, { min: 30, max: 700, facultatif: true }])),
};

/** Totaux de la carte de score et handicaps en double, montrés pendant la saisie. */
export function bilanTrous(trous: Record<string, string>[]): { totaux: string; alerte: string | null } {
  const total = (cle: string) => trous.reduce((somme, trou) => somme + (Number(trou[cle]) || 0), 0);
  const metres = new Intl.NumberFormat("fr-FR");
  const rangs = new Map<string, number[]>();
  trous.forEach(({ hcp }, i) => hcp && rangs.set(hcp, [...(rangs.get(hcp) ?? []), i + 1]));
  const doubles = [...rangs].filter(([, numeros]) => numeros.length > 1);
  return {
    totaux: [`Par ${total("par")}`, ...REPERES.map(({ cle, nom }) => `${nom} ${metres.format(total(cle))} m`)].join(" · "),
    alerte: doubles.length
      ? `Handicap en double : ${doubles.map(([hcp, numeros]) => `${hcp} (trous ${numeros.join(" et ")})`).join(", ")}.`
      : null,
  };
}
