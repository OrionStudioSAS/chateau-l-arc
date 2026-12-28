/**
 * Fichiers que le back-office accepte de déposer et que /fichiers/… sert.
 * Liste fermée : ni page web, ni SVG, ni programme, qui s'exécuteraient sur le
 * domaine du club. Module partagé serveur / navigateur.
 */
export type TypeFichier = {
  mime: string;
  /** Nom court affiché à côté du lien (« PDF », « Excel »). */
  libelle: string;
  /** Vrai : téléchargé ; faux : le navigateur sait l'afficher. */
  telecharge: boolean;
  /** Premiers octets possibles : le contenu doit correspondre à l'extension. */
  signatures: number[][];
};

const ZIP = [0x50, 0x4b, 0x03, 0x04];
const OLE = [0xd0, 0xcf, 0x11, 0xe0];

export const TYPES_FICHIERS: Record<string, TypeFichier> = {
  pdf: { mime: "application/pdf", libelle: "PDF", telecharge: false, signatures: [[0x25, 0x50, 0x44, 0x46]] },
  docx: {
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    libelle: "Word",
    telecharge: true,
    signatures: [ZIP],
  },
  doc: { mime: "application/msword", libelle: "Word", telecharge: true, signatures: [OLE] },
  xlsx: {
    mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    libelle: "Excel",
    telecharge: true,
    signatures: [ZIP],
  },
  xls: { mime: "application/vnd.ms-excel", libelle: "Excel", telecharge: true, signatures: [OLE] },
  jpg: { mime: "image/jpeg", libelle: "Image", telecharge: false, signatures: [[0xff, 0xd8, 0xff]] },
  png: { mime: "image/png", libelle: "Image", telecharge: false, signatures: [[0x89, 0x50, 0x4e, 0x47]] },
  webp: { mime: "image/webp", libelle: "Image", telecharge: false, signatures: [[0x52, 0x49, 0x46, 0x46]] },
};

/** Attribut `accept` d'un champ de fichier. */
export const ACCEPT_FICHIERS = [...Object.keys(TYPES_FICHIERS), "jpeg"].map((extension) => `.${extension}`).join(",");

/** Plafond par envoi : Vercel refuse les requêtes de plus de 4,5 Mo, formulaire compris. */
export const TAILLE_MAX_FICHIER = 4 * 1024 * 1024;

/** Extension reconnue d'un nom de fichier ou d'une adresse (« jpeg » → « jpg »), ou null. */
export function extensionAcceptee(nom: string): string | null {
  const extension = nom.split(".").pop()?.toLowerCase().replace("jpeg", "jpg") ?? "";
  return Object.hasOwn(TYPES_FICHIERS, extension) ? extension : null;
}

/** Le contenu est-il bien du type annoncé par l'extension ? */
export function contenuConforme(extension: string, octets: Uint8Array): boolean {
  return TYPES_FICHIERS[extension].signatures.some((signature) => signature.every((octet, i) => octets[i] === octet));
}

/** « 1,2 Mo », « 340 Ko » (en anglais : « 1.2 MB », « 340 KB »). */
export function poidsFichier(octets: number, locale = "fr-FR"): string {
  const octet = locale.startsWith("fr") ? "o" : "B";
  if (octets < 1024 * 1024) return `${Math.max(1, Math.round(octets / 1024))} K${octet}`;
  const nombre = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(octets / (1024 * 1024));
  return `${nombre} M${octet}`;
}
