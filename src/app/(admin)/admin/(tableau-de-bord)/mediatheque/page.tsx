import type { Metadata } from "next";
import { connection } from "next/server";

import { MediathequeAdmin } from "@/components/admin/mediatheque/ecran";
import { listerMedias } from "@/lib/contenu/mediatheque";

export const metadata: Metadata = {
  title: { absolute: "Médiathèque · Back-office" },
};

export const instant = false;

export default async function Page() {
  // Lue à la requête : la dernière version publiée fait foi.
  await connection();
  return <MediathequeAdmin medias={await listerMedias()} />;
}
