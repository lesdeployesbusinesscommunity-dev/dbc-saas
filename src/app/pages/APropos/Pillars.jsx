// Import Dependencies
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import {
  CurrencyDollarIcon,
  AcademicCapIcon,
  UserGroupIcon,
  ArrowTrendingUpIcon,
  ArrowRightIcon,
} from "@heroicons/react/24/solid";

// Local Imports
import { useInView, useStaggerDelay } from "hooks";
import { Reveal } from "components/shared/Reveal";
import { JoinDbcButton } from "components/shared/JoinDbcButton";

// ----------------------------------------------------------------------

// Les 4 piliers de la DBC. "image" doit exister dans le dossier public.
// title/description viennent des traductions ("apropos.pillars.items.<key>")
// et sont ajoutés à chaque objet au moment du rendu (voir Pillars() plus
// bas), puisque le tableau lui-même est défini hors composant et n'a donc
// pas accès à useTranslation(). imagePosition : point de recadrage propre
// à chaque photo — le sujet (flèche, pièces, immeubles...) n'est pas
// toujours au même endroit dans le cadre. "object-bottom" garde le bas de
// la photo (rogne le ciel vide en haut), "object-top" fait l'inverse,
// "object-center" ne privilégie aucun des deux. "Icon" remplace l'emoji
// d'origine par une vraie icône (même logique que les "6 valeurs" de la
// page d'accueil).
const pillars = [
  {
    key: "financer",
    number: "01",
    Icon: CurrencyDollarIcon,
    image: "/finance 1.jpg",
    imagePosition: "object-center",
    // Classes écrites en toutes lettres : Tailwind ne génère que celles qu'il voit.
    text: "text-[#EE7115]",
    soft: "bg-[#EE7115]/[0.12]",
    solid: "bg-[#EE7115]",
    chip: "border-[#EE7115]/[0.3] bg-[#EE7115]/[0.08] text-[#B45309]",
    hoverBorder: "hover:border-[#EE7115] focus-visible:border-[#EE7115]",
    topBorder: "border-[#EE7115]",
  },
  {
    key: "former",
    number: "02",
    Icon: AcademicCapIcon,
    image: "/former 2.jpg",
    imagePosition: "object-bottom",
    text: "text-[#52A2DF]",
    soft: "bg-[#52A2DF]/[0.12]",
    solid: "bg-[#52A2DF]",
    chip: "border-[#52A2DF]/[0.3] bg-[#52A2DF]/[0.08] text-[#1D6FA5]",
    hoverBorder: "hover:border-[#52A2DF] focus-visible:border-[#52A2DF]",
    topBorder: "border-[#52A2DF]",
  },
  {
    key: "reseauter",
    number: "03",
    Icon: UserGroupIcon,
    image: "/resauter 3.jpg",
    imagePosition: "object-center",
    text: "text-[#16A34A]",
    soft: "bg-[#16A34A]/[0.12]",
    solid: "bg-[#16A34A]",
    chip: "border-[#16A34A]/[0.3] bg-[#16A34A]/[0.08] text-[#15803D]",
    hoverBorder: "hover:border-[#16A34A] focus-visible:border-[#16A34A]",
    topBorder: "border-[#16A34A]",
  },
  {
    key: "investir",
    number: "04",
    Icon: ArrowTrendingUpIcon,
    image: "/investir 4.jpg",
    imagePosition: "object-bottom",
    text: "text-[#7C3AED]",
    soft: "bg-[#7C3AED]/[0.12]",
    solid: "bg-[#7C3AED]",
    chip: "border-[#7C3AED]/[0.3] bg-[#7C3AED]/[0.08] text-[#6D28D9]",
    hoverBorder: "hover:border-[#7C3AED] focus-visible:border-[#7C3AED]",
    topBorder: "border-[#7C3AED]",
  },
];

// Une carte "pilier" : photo en haut avec un numéro, puis icône + titre +
// description et un petit rappel "Voir les programmes". Apparition en fondu
// + glissement en cascade ; au survol (ou au tap) la carte se soulève et
// un popover plus riche s'ouvre : photo, titre, description et la liste
// des programmes du pilier en pastilles, avec le bouton "Rejoins la DBC".
// Chaque pilier garde sa couleur (orange, bleu, vert, violet).
function PillarCard({ pillar, isInView, delay }) {
  const transitionDelay = useStaggerDelay(isInView, delay, 800);
  const { t } = useTranslation();
  const programs = t(`apropos.pillars.items.${pillar.key}.programs`, {
    returnObjects: true,
  });

  return (
    // "group relative z-0 hover:z-30 focus-within:z-30" : le survol
    // applique "hover:-translate-y-1" (un transform) qui crée un contexte
    // d'empilement ; sans z-index, la carte survolée et son popover
    // pouvaient passer SOUS la carte suivante. "tabIndex={0}" rend la
    // carte focusable : sur tactile, un tap déclenche le popover via
    // "group-focus-within" (même logique que les icônes d'award admin).
    <div
      tabIndex={0}
      className={clsx(
        "group relative z-0 rounded-xl border border-[#52A2DF]/[0.32] bg-white outline-none transition-all duration-700 ease-out hover:z-30 focus-within:z-30",
        "hover:-translate-y-1 hover:shadow-lg focus-visible:-translate-y-1 focus-visible:shadow-lg",
        pillar.hoverBorder,
        isInView ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0",
      )}
      style={{ transitionDelay }}
    >
      <div className="overflow-hidden rounded-xl">
        {/* Léger dégradé bleu marine en bas de la photo (mix-blend-multiply) :
            les 4 photos ont des rendus différents, ce voile unifie l'ambiance. */}
        <div className="relative">
          <img
            src={pillar.image}
            alt={pillar.title}
            className={clsx(
              "h-52 w-full object-cover sm:h-60",
              pillar.imagePosition,
            )}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B2540]/[0.45] via-[#0B2540]/[0.05] to-transparent mix-blend-multiply"
          />
          <span
            aria-hidden="true"
            className={clsx(
              "absolute left-4 top-4 flex h-8 min-w-8 items-center justify-center rounded-full px-2 text-xs font-extrabold text-white shadow-md",
              pillar.solid,
            )}
          >
            {pillar.number}
          </span>
        </div>
        <div className="p-5">
          <p className="flex items-center gap-2 text-base font-bold text-gray-900">
            <span
              aria-hidden="true"
              className={clsx(
                "flex size-8 items-center justify-center rounded-full",
                pillar.soft,
                pillar.text,
              )}
            >
              <pillar.Icon className="size-4" />
            </span>
            {pillar.title}
          </p>
          <p className="mt-2 text-sm text-gray-600">{pillar.description}</p>
          <p
            className={clsx(
              "mt-3 flex items-center gap-1 text-xs font-semibold",
              pillar.text,
            )}
          >
            {t("apropos.pillars.hint")}
            <ArrowRightIcon className="size-3.5 transition-transform duration-300 group-hover:translate-x-1" />
          </p>
        </div>
      </div>

      {/* Popover au survol OU au focus (tap sur tablette/mobile). Il
          recouvre la carte (inset-x-0 top-0) : photo avec titre posé
          dessus, description, programmes du pilier en pastilles, puis le
          bouton. pointer-events-none/auto : inerte tant qu'on ne
          survole/focus pas, pour ne pas gêner les cartes voisines. */}
      <div
        className={clsx(
          "pointer-events-none absolute -inset-x-px -top-px z-30 min-h-[calc(100%+2px)] origin-top -translate-y-1 scale-95 overflow-hidden rounded-2xl",
          "bg-white opacity-0 shadow-[0_25px_70px_-15px_rgba(15,23,42,0.35)] ring-1 ring-black/5",
          "transition-all duration-300 ease-out",
          "group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100",
          "group-focus-within:pointer-events-auto group-focus-within:translate-y-0 group-focus-within:scale-100 group-focus-within:opacity-100",
        )}
      >
        <div className="relative">
          <img
            src={pillar.image}
            alt=""
            aria-hidden="true"
            className={clsx("h-40 w-full object-cover sm:h-44", pillar.imagePosition)}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#0B2540]/[0.85] via-[#0B2540]/[0.25] to-transparent"
          />
          <div className="absolute inset-x-0 bottom-0 flex items-end gap-3 p-5">
            <span
              aria-hidden="true"
              className={clsx(
                "flex size-10 shrink-0 items-center justify-center rounded-full text-white shadow-md",
                pillar.solid,
              )}
            >
              <pillar.Icon className="size-5" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-white/80">
                {t("apropos.pillars.pillarLabel", { n: pillar.number })}
              </p>
              <p className="text-xl font-extrabold text-white">{pillar.title}</p>
            </div>
          </div>
        </div>

        <div className={clsx("border-t-4 p-5", pillar.topBorder)}>
          <p className="text-sm leading-relaxed text-gray-600">
            {pillar.description}
          </p>

          <p className="mt-4 text-xs font-bold uppercase tracking-wide text-gray-500">
            {t("apropos.pillars.programsLabel")}
          </p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {Array.isArray(programs) &&
              programs.map((program) => (
                <li
                  key={program}
                  className={clsx(
                    "rounded-full border px-3 py-1 text-xs font-semibold",
                    pillar.chip,
                  )}
                >
                  {program}
                </li>
              ))}
          </ul>

          <JoinDbcButton className="mt-5 inline-block" />
        </div>
      </div>
    </div>
  );
}

// Section "Nos 4 piliers". Ordre d'apparition, à chaque scroll : titre →
// cartes en cascade.
export function Pillars() {
  const { t } = useTranslation();
  const [ref, isInView] = useInView({ threshold: 0.1 });

  return (
    <section ref={ref} className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
      <Reveal
        as="h2"
        show={isInView}
        delay={0}
        className="text-center text-2xl font-extrabold text-gray-900"
      >
        {t("apropos.pillars.titleLead")}{" "}
        <span className="text-[#EE7115]">
          {t("apropos.pillars.titleHighlight")}
        </span>{" "}
        {t("apropos.pillars.titleTail")}
      </Reveal>

      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
        {pillars.map((pillar, i) => (
          <PillarCard
            key={pillar.key}
            pillar={{
              ...pillar,
              title: t(`apropos.pillars.items.${pillar.key}.title`),
              description: t(
                `apropos.pillars.items.${pillar.key}.description`,
              ),
            }}
            isInView={isInView}
            delay={200 + i * 180}
          />
        ))}
      </div>
    </section>
  );
}
