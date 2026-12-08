// Import Dependencies
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import {
  BanknotesIcon,
  AcademicCapIcon,
  UserGroupIcon,
  ArrowTrendingUpIcon,
} from "@heroicons/react/24/solid";

// Local Imports
import { useInView } from "hooks";
import { Reveal } from "components/shared/Reveal";
import { FadeCard } from "./FadeCard";

// ----------------------------------------------------------------------

// Les 4 piliers de la communauté (clé = visiteur.community.pillars.<key>).
const pillars = [
  { key: "finance", Icon: BanknotesIcon, circle: "bg-[#EE7115]/[0.32]", text: "text-[#EE7115]" },
  { key: "train", Icon: AcademicCapIcon, circle: "bg-[#52A2DF]/[0.32]", text: "text-[#52A2DF]" },
  { key: "network", Icon: UserGroupIcon, circle: "bg-[#16A34A]/[0.32]", text: "text-[#16A34A]" },
  { key: "invest", Icon: ArrowTrendingUpIcon, circle: "bg-[#7C3AED]/[0.32]", text: "text-[#7C3AED]" },
];

// Section "Comment fonctionne la communauté" : les 4 piliers en une phrase
// chacun, plus le principe des niveaux et des DBC Coins.
export function Community() {
  const { t } = useTranslation();
  const [ref, isInView] = useInView({ threshold: 0.1 });

  return (
    <section ref={ref} className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
      <Reveal as="h2" show={isInView} delay={0} className="text-lg font-bold text-gray-900">
        {t("visiteur.community.title")}
      </Reveal>
      <Reveal as="p" show={isInView} delay={150} className="text-sm text-gray-500">
        {t("visiteur.community.subtitle")}
      </Reveal>

      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {pillars.map((p, i) => (
          <FadeCard key={p.key} isInView={isInView} delay={300 + i * 150}>
            <span
              className={clsx("flex size-11 items-center justify-center rounded-full", p.circle)}
            >
              <p.Icon className={clsx("size-6", p.text)} />
            </span>
            <h3 className={clsx("mt-3 text-base font-bold", p.text)}>
              {t(`visiteur.community.pillars.${p.key}.title`)}
            </h3>
            <p className="mt-1 text-sm text-gray-600">
              {t(`visiteur.community.pillars.${p.key}.description`)}
            </p>
          </FadeCard>
        ))}
      </div>

      <Reveal show={isInView} delay={1000}>
        <div className="mt-6 rounded-xl border-2 border-[#52A2DF]/[0.32] p-5">
          <h3 className="text-sm font-bold text-gray-900">
            {t("visiteur.community.growthTitle")}
          </h3>
          <p className="mt-1 text-sm text-gray-600">{t("visiteur.community.growthText")}</p>
        </div>
      </Reveal>
    </section>
  );
}
