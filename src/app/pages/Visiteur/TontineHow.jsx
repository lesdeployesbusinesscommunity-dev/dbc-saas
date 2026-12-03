// Import Dependencies
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import {
  BanknotesIcon,
  BuildingLibraryIcon,
  GiftIcon,
  ArrowPathIcon,
  DocumentTextIcon,
  ShieldCheckIcon,
  EyeIcon,
} from "@heroicons/react/24/solid";

// Local Imports
import { useInView } from "hooks";
import { Reveal } from "components/shared/Reveal";
import { FadeCard } from "./FadeCard";

// ----------------------------------------------------------------------

// Les 4 étapes du cycle (clé = visiteur.tontine.steps.<key>). Les classes
// de couleur sont écrites en entier pour que Tailwind les génère.
const steps = [
  { key: "contribute", Icon: BanknotesIcon, circle: "bg-[#52A2DF]/[0.32]", text: "text-[#52A2DF]" },
  { key: "pool", Icon: BuildingLibraryIcon, circle: "bg-[#EE7115]/[0.32]", text: "text-[#EE7115]" },
  { key: "receive", Icon: GiftIcon, circle: "bg-[#16A34A]/[0.32]", text: "text-[#16A34A]" },
  { key: "cycle", Icon: ArrowPathIcon, circle: "bg-[#7C3AED]/[0.32]", text: "text-[#7C3AED]" },
];

const guarantees = [
  { key: "rules", Icon: DocumentTextIcon },
  { key: "reserve", Icon: ShieldCheckIcon },
  { key: "transparency", Icon: EyeIcon },
];

const figures = ["members", "months", "levels"];

// Section "Comment fonctionne la tontine" : volontairement générale. Le
// détail des règles (ordre de réception, relances, pénalités) reste
// réservé aux membres qui participent à une tontine.
export function TontineHow() {
  const { t } = useTranslation();
  const [ref, isInView] = useInView({ threshold: 0.1 });

  return (
    <section ref={ref} className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
      <Reveal as="h2" show={isInView} delay={0} className="text-lg font-bold text-gray-900">
        {t("visiteur.tontine.title")}
      </Reveal>
      <Reveal as="p" show={isInView} delay={150} className="text-sm text-gray-500">
        {t("visiteur.tontine.subtitle")}
      </Reveal>

      {/* Les 4 étapes */}
      <ol className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, i) => (
          <li key={step.key}>
            <FadeCard isInView={isInView} delay={300 + i * 150} className="h-full">
              <div className="flex items-center gap-3">
                <span
                  className={clsx(
                    "flex size-11 items-center justify-center rounded-full",
                    step.circle,
                  )}
                >
                  <step.Icon className={clsx("size-6", step.text)} />
                </span>
                <span className={clsx("text-xs font-bold uppercase", step.text)}>
                  {t("visiteur.tontine.stepLabel", { n: i + 1 })}
                </span>
              </div>
              <h3 className="mt-3 text-base font-bold text-gray-900">
                {t(`visiteur.tontine.steps.${step.key}.title`)}
              </h3>
              <p className="mt-1 text-sm text-gray-600">
                {t(`visiteur.tontine.steps.${step.key}.description`)}
              </p>
            </FadeCard>
          </li>
        ))}
      </ol>

      {/* Chiffres clés */}
      <Reveal show={isInView} delay={950}>
        <div className="mt-6 grid grid-cols-3 gap-3 rounded-xl bg-[#52A2DF]/[0.32] p-4 text-center sm:p-6">
          {figures.map((key) => (
            <div key={key}>
              <p className="text-2xl font-extrabold text-gray-900 sm:text-3xl">
                {t(`visiteur.tontine.figures.${key}.value`)}
              </p>
              <p className="text-xs text-gray-700 sm:text-sm">
                {t(`visiteur.tontine.figures.${key}.label`)}
              </p>
            </div>
          ))}
        </div>
      </Reveal>

      {/* Garanties, en bref */}
      <Reveal as="h3" show={isInView} delay={1100} className="mt-8 text-base font-bold text-gray-900">
        {t("visiteur.tontine.guaranteesTitle")}
      </Reveal>
      <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-3">
        {guarantees.map((g, i) => (
          <FadeCard key={g.key} isInView={isInView} delay={1250 + i * 150}>
            <g.Icon className="size-6 text-[#EE7115]" />
            <h4 className="mt-2 text-sm font-bold text-gray-900">
              {t(`visiteur.tontine.guarantees.${g.key}.title`)}
            </h4>
            <p className="mt-1 text-xs text-gray-600">
              {t(`visiteur.tontine.guarantees.${g.key}.description`)}
            </p>
          </FadeCard>
        ))}
      </div>

      <Reveal as="p" show={isInView} delay={1700} className="mt-5 text-xs text-gray-500">
        {t("visiteur.tontine.note")}
      </Reveal>
    </section>
  );
}
