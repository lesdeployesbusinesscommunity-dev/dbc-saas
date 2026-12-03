// Import Dependencies
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import {
  SparklesIcon,
  BriefcaseIcon,
  GlobeAltIcon,
  StarIcon,
} from "@heroicons/react/24/solid";

// Local Imports
import { useInView } from "hooks";
import { Reveal } from "components/shared/Reveal";
import { FadeCard } from "./FadeCard";

// ----------------------------------------------------------------------

// Les 4 pôles de la gouvernance (clé = visiteur.governance.poles.<key>).
const poles = [
  { key: "founder", Icon: SparklesIcon, text: "text-[#EE7115]" },
  { key: "executive", Icon: BriefcaseIcon, text: "text-[#52A2DF]" },
  { key: "antennas", Icon: GlobeAltIcon, text: "text-[#16A34A]" },
  { key: "legends", Icon: StarIcon, text: "text-[#7C3AED]" },
];

// Section "Gouvernance" : volontairement brève, une phrase par pôle.
export function Governance() {
  const { t } = useTranslation();
  const [ref, isInView] = useInView({ threshold: 0.1 });

  return (
    <section ref={ref} className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
      <Reveal as="h2" show={isInView} delay={0} className="text-lg font-bold text-gray-900">
        {t("visiteur.governance.title")}
      </Reveal>
      <Reveal as="p" show={isInView} delay={150} className="text-sm text-gray-500">
        {t("visiteur.governance.subtitle")}
      </Reveal>

      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {poles.map((p, i) => (
          <FadeCard key={p.key} isInView={isInView} delay={300 + i * 150}>
            <p.Icon className={clsx("size-6", p.text)} />
            <h3 className="mt-2 text-sm font-bold text-gray-900">
              {t(`visiteur.governance.poles.${p.key}.title`)}
            </h3>
            <p className="mt-1 text-xs text-gray-600">
              {t(`visiteur.governance.poles.${p.key}.description`)}
            </p>
          </FadeCard>
        ))}
      </div>

      <Reveal as="p" show={isInView} delay={950} className="mt-5 text-sm text-gray-600">
        {t("visiteur.governance.note")}
      </Reveal>
    </section>
  );
}
