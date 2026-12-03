// Import Dependencies
import { useTranslation } from "react-i18next";
import { CheckCircleIcon, XCircleIcon, Cog6ToothIcon } from "@heroicons/react/24/solid";

// Local Imports
import { useInView } from "hooks";
import { Reveal } from "components/shared/Reveal";
import { FadeCard } from "./FadeCard";

// ----------------------------------------------------------------------

const can = ["track", "learn", "network", "inform"];
const cannot = ["rules", "others", "rank", "admin"];

// Section "Dans l'espace membre" : ce qu'un membre peut et ne peut pas
// faire, puis un aperçu volontairement vague de l'espace admin.
export function Spaces() {
  const { t } = useTranslation();
  const [ref, isInView] = useInView({ threshold: 0.1 });

  return (
    <section ref={ref} className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
      <Reveal as="h2" show={isInView} delay={0} className="text-lg font-bold text-gray-900">
        {t("visiteur.spaces.title")}
      </Reveal>
      <Reveal as="p" show={isInView} delay={150} className="text-sm text-gray-500">
        {t("visiteur.spaces.subtitle")}
      </Reveal>

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <FadeCard isInView={isInView} delay={300} className="border-[#16A34A]/[0.4]">
          <h3 className="text-base font-bold text-[#16A34A]">
            {t("visiteur.spaces.canTitle")}
          </h3>
          <ul className="mt-3 space-y-2">
            {can.map((k) => (
              <li key={k} className="flex items-start gap-2 text-sm text-gray-700">
                <CheckCircleIcon className="mt-0.5 size-5 shrink-0 text-[#16A34A]" />
                <span>{t(`visiteur.spaces.can.${k}`)}</span>
              </li>
            ))}
          </ul>
        </FadeCard>

        <FadeCard isInView={isInView} delay={450} className="border-[#DC2626]/[0.4]">
          <h3 className="text-base font-bold text-[#DC2626]">
            {t("visiteur.spaces.cannotTitle")}
          </h3>
          <ul className="mt-3 space-y-2">
            {cannot.map((k) => (
              <li key={k} className="flex items-start gap-2 text-sm text-gray-700">
                <XCircleIcon className="mt-0.5 size-5 shrink-0 text-[#DC2626]" />
                <span>{t(`visiteur.spaces.cannot.${k}`)}</span>
              </li>
            ))}
          </ul>
        </FadeCard>
      </div>

      <Reveal show={isInView} delay={650}>
        <div className="mt-5 flex items-start gap-3 rounded-xl bg-[#52A2DF]/[0.32] p-5">
          <Cog6ToothIcon className="size-6 shrink-0 text-[#52A2DF]" />
          <div>
            <h3 className="text-sm font-bold text-gray-900">
              {t("visiteur.spaces.adminTitle")}
            </h3>
            <p className="mt-1 text-sm text-gray-700">{t("visiteur.spaces.adminText")}</p>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
