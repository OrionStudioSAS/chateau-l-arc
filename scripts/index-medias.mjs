// Recense, avant `dev` et `build`, les images de public/images pour la
// Médiathèque du back-office, dans src/config/medias-site.json : dimensions,
// poids, et pages dont le code cite l'image. Les images choisies dans l'éditeur
// visuel (src/constants.ts) n'y figurent pas : la Médiathèque relit leur version
// en ligne.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import sharp from "sharp";

const racine = process.cwd();
const src = join(racine, "src");
const sources = join(racine, "public/images");

/** Fichiers sans rapport avec l'affichage d'une page : textes de l'éditeur et vignettes de sa liste. */
const ignores = [join(src, "constants.ts"), join(src, "config/pages-cms.ts")];

function resoudre(depuis, cible) {
  const base = cible.startsWith("@/") ? join(src, cible.slice(2)) : cible.startsWith(".") ? join(dirname(depuis), cible) : null;
  if (!base) return null;
  return ["", ".tsx", ".ts", "/index.tsx", "/index.ts"].map((fin) => base + fin).find((f) => /\.tsx?$/.test(f) && existsSync(f)) ?? null;
}

/** Images citées par un fichier et par tout ce qu'il importe. */
function imagesDe(fichier, vus = new Set()) {
  if (vus.has(fichier) || ignores.includes(fichier)) return [];
  vus.add(fichier);
  const texte = readFileSync(fichier, "utf8");
  return [
    ...[...texte.matchAll(/\/images\/([\w.-]+\.\w+)/g)].map((m) => m[1]),
    ...[...texte.matchAll(/(?:from|import)\s*\(?\s*"([^"]+)"/g)].flatMap((m) => {
      const cible = resoudre(fichier, m[1]);
      return cible ? imagesDe(cible, vus) : [];
    }),
  ];
}

/** Nom de chaque page, repris de la liste de l'éditeur visuel. */
const titres = Object.fromEntries(
  [...readFileSync(join(src, "config/pages-cms.ts"), "utf8").matchAll(/titre: "([^"]+)", chemin: "([^"]+)"/g)].map((m) => [m[2], m[1]]),
);

const usages = new Map();
const noter = (fichier, page) => {
  for (const image of imagesDe(fichier)) usages.set(image, (usages.get(image) ?? new Set()).add(page));
};

noter(join(src, "app/[lang]/layout.tsx"), "Toutes les pages");
const site = join(src, "app/[lang]");
for (const chemin of readdirSync(site, { recursive: true })) {
  if (!/(^|[/\\])page\.tsx$/.test(chemin)) continue;
  const rubrique = `/${chemin.replace(/\\/g, "/").replace(/\/?page\.tsx$/, "")}`;
  const page = titres[rubrique] ?? titres[`/${rubrique.split("/")[1]}`];
  if (page) noter(join(site, chemin), page);
}
noter(join(src, "app/(admin)/admin/connexion/page.tsx"), "Connexion au back-office");

const medias = [];
for (const nom of readdirSync(sources).sort()) {
  if (!/\.(jpe?g|png|webp|svg)$/i.test(nom)) continue;
  const fichier = join(sources, nom);
  // Dimensions affichées : largeur et hauteur s'échangent sur une photo tournée.
  const { autoOrient } = await sharp(fichier).metadata();
  const pages = [...(usages.get(nom) ?? [])];
  medias.push({
    nom,
    w: autoOrient.width,
    h: autoOrient.height,
    poids: statSync(fichier).size,
    pages: pages.includes("Toutes les pages") ? ["Toutes les pages"] : pages,
  });
}

const cible = join(src, "config/medias-site.json");
const suivant = `[\n${medias.map((m) => `  ${JSON.stringify(m)}`).join(",\n")}\n]\n`;
if (!existsSync(cible) || readFileSync(cible, "utf8") !== suivant) writeFileSync(cible, suivant);
console.log(`Médiathèque : ${medias.length} image(s) du site recensée(s).`);
