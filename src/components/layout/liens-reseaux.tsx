import { reseaux } from "@/config/site";
import { cn } from "@/lib/cn";

/** Pictogrammes des réseaux, par libellé (config/site). */
const traces: Record<string, React.ReactNode> = {
  Instagram: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="17.2" cy="6.8" r="1.3" />
    </>
  ),
  Facebook: <path d="M14 8.5h3V4.6h-3c-2.8 0-4.9 2.1-4.9 4.9v2H6.2v3.9h2.9V22h4v-6.6h3.1l.8-3.9h-3.9v-2c0-.6.4-1 .9-1Z" />,
  Linkedin: (
    <path d="M4 9h4v12H4V9Zm2-6.2a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6ZM10 9h3.8v1.7c.6-1.1 1.9-2 3.8-2 3.6 0 4.4 2.3 4.4 5.5V21h-4v-6c0-1.5-.2-2.9-2-2.9s-2 1.5-2 2.9v6h-4V9Z" />
  ),
  TikTok: (
    <path d="M16.2 2.5c.3 2.3 1.7 3.9 4 4.1v3.4c-1.5 0-2.9-.4-4-1.2v6.3a6.1 6.1 0 1 1-6.1-6.1c.3 0 .6 0 .9.1v3.5a2.7 2.7 0 1 0 1.8 2.5V2.5h3.4Z" />
  ),
  Youtube: (
    <path fillRule="evenodd" d="M5 5h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Zm5 4v6l5.2-3L10 9Z" />
  ),
};

/**
 * Boutons vers les réseaux sociaux du club (pied de page, menu mobile).
 * Un réseau sans adresse dans config/site n'est pas affiché.
 */
export function LiensReseaux({ className, classeLien }: { className?: string; classeLien: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-3", className)}>
      {reseaux
        .filter((reseau) => reseau.url)
        .map((reseau) => (
          <li key={reseau.label}>
            <a
              href={reseau.url}
              rel="noreferrer noopener"
              target="_blank"
              className={cn(
                "inline-flex min-h-11 items-center gap-2.5 rounded-sm px-4 py-2.5 text-[15px] font-medium transition-colors",
                classeLien,
              )}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="size-5 shrink-0">
                {traces[reseau.label]}
              </svg>
              {reseau.label}
            </a>
          </li>
        ))}
    </ul>
  );
}
