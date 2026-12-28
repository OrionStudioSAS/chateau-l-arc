import "server-only";

import { site } from "@/config/site";
import { typesDemande, type Demande } from "@/lib/demandes";

/** Qui reçoit les alertes : l'accueil du golf, sauf adresses données dans la variable. */
function destinataires(): string[] {
  const adresses = (process.env.ALERTE_DEMANDES_DESTINATAIRES ?? "")
    .split(",")
    .map((adresse) => adresse.trim())
    .filter(Boolean);
  return adresses.length > 0 ? adresses : [site.contact.email];
}

/**
 * Prévient le club par e-mail qu'une demande vient d'arriver (Resend).
 *
 * Le message ne contient ni nom, ni coordonnées, ni texte du visiteur : il
 * annonce la demande et renvoie au back-office, seul endroit où elle se lit.
 * Ces données ne passent donc pas par un prestataire de plus.
 *
 * Sans configuration, rien n'est envoyé. Un échec est journalisé, jamais
 * propagé : la demande est déjà enregistrée.
 */
export async function alerterNouvelleDemande(demande: Pick<Demande, "id" | "type">): Promise<void> {
  const cle = process.env.RESEND_API_KEY;
  const expediteur = process.env.ALERTE_DEMANDES_EXPEDITEUR;
  if (!cle || !expediteur) return;

  const { libelle, formulaire, equipe } = typesDemande[demande.type];
  try {
    const reponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cle}`,
        "Content-Type": "application/json",
        // Une même demande ne déclenche jamais deux e-mails.
        "Idempotency-Key": `demande-${demande.id}`,
      },
      body: JSON.stringify({
        from: expediteur,
        to: destinataires(),
        subject: `Nouvelle demande sur le site : ${libelle}`,
        text: [
          "Bonjour,",
          "",
          `Une demande vient d'arriver sur le site (${formulaire}), pour ${equipe}.`,
          "",
          `La lire et y répondre : ${new URL("/admin/demandes", site.url)}`,
        ].join("\n"),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!reponse.ok) {
      console.error(`Alerte e-mail non envoyée (demande ${demande.id}) : ${reponse.status} ${await reponse.text()}`);
    }
  } catch (erreur) {
    console.error(`Alerte e-mail non envoyée (demande ${demande.id})`, erreur);
  }
}
