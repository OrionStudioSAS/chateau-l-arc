import { LANGUE_PRINCIPALE, type Langue } from "@/lib/i18n/langues";

/** Adresse du flux RSS d'une langue : « /rss.xml », « /rss-en.xml » (routes dans src/app). */
export const cheminFlux = (langue: Langue) => (langue === LANGUE_PRINCIPALE ? "/rss.xml" : `/rss-${langue}.xml`);
