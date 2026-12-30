import type { Metadata } from "next";

import { AideAdmin } from "@/components/admin/aide";

export const metadata: Metadata = {
  title: { absolute: "Aide & contact · Back-office" },
};

export default function Page() {
  // L'adresse d'Orion n'est écrite dans aucun fichier : le dépôt est public.
  const adresse = process.env.ORION_CONTACT?.trim();
  const lienContact = adresse
    ? `mailto:${adresse}?subject=${encodeURIComponent("Château l'Arc : assistance")}`
    : "https://orion-studio.io/#contact";

  return <AideAdmin lienContact={lienContact} />;
}
