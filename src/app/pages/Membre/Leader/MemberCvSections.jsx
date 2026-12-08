// Import Dependencies
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  AcademicCapIcon,
  CheckCircleIcon,
  ClockIcon,
  PlayCircleIcon,
  XCircleIcon,
} from "@heroicons/react/24/solid";
import clsx from "clsx";

// Local Imports
import { CvSection } from "app/pages/Admin/Inscriptions/DossierCV";
import { LevelBadge } from "app/pages/Admin/Tontine/LevelBadge";
import { formatMoney } from "app/pages/Simulateur/data";
import { getMemberTrainings, useMemberContributions } from "./memberProgress";

// ----------------------------------------------------------------------

const STATE_STYLE = {
  paid: { box: "bg-green-50 text-green-700 ring-green-600/25", Icon: CheckCircleIcon },
  missed: { box: "bg-red-50 text-red-600 ring-red-200", Icon: XCircleIcon },
  awaiting: { box: "bg-amber-50 text-amber-700 ring-amber-200", Icon: ClockIcon },
  upcoming: { box: "bg-gray-50 text-gray-400 ring-gray-200", Icon: null },
};

function MonthCell({ entry, label }) {
  const { t } = useTranslation();
  const { box, Icon } = STATE_STYLE[entry.state];
  return (
    <li
      title={`${label} · ${t(`membre.leader.cv.state.${entry.state}`)}${entry.received ? ` · ${t("membre.leader.cv.received")}` : ""}`}
      className={clsx("flex w-14 flex-col items-center gap-0.5 rounded-lg px-1 py-1.5 text-[11px] font-semibold ring-1 ring-inset", box)}
    >
      <span className="capitalize">{label}</span>
      {Icon ? <Icon aria-hidden="true" className="size-4" /> : <span aria-hidden="true" className="size-4 text-center">·</span>}
      {entry.received && <span className="rounded bg-[#EE7115] px-1 text-[9px] font-bold text-white">{t("membre.leader.cv.cagnotte")}</span>}
    </li>
  );
}

function Contributions({ name }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language?.startsWith("fr") ? "fr-FR" : "en-US";
  const groups = useMemberContributions(name);
  const monthLabel = useMemo(() => new Intl.DateTimeFormat(locale, { month: "short" }), [locale]);

  if (groups.length === 0) {
    return <p className="rounded-xl bg-gray-50 p-3 text-sm text-gray-600">{t("membre.leader.cv.noGroup")}</p>;
  }

  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <div key={group.id} className="rounded-xl border border-gray-100 p-4">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <LevelBadge levelKey={group.levelKey} />
            <span className="font-bold text-gray-900">{t("membre.leader.cv.group", { letter: group.letter })}</span>
            <span className="text-gray-500">
              {formatMoney(group.cotisation)}
              {t("simulateur.perMonth")}
            </span>
          </div>
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {group.months.map((entry) => (
              <MonthCell key={entry.tour} entry={entry} label={monthLabel.format(entry.month)} />
            ))}
          </ul>
          <dl className="mt-3 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-lg bg-green-50 p-2">
              <dd className="text-base font-extrabold text-green-700">{group.paidCount}</dd>
              <dt className="text-[11px] text-gray-500">{t("membre.leader.cv.paid")}</dt>
            </div>
            <div className="rounded-lg bg-red-50 p-2">
              <dd className="text-base font-extrabold text-red-600">{group.missedCount}</dd>
              <dt className="text-[11px] text-gray-500">{t("membre.leader.cv.missed")}</dt>
            </div>
            <div className="rounded-lg bg-gray-50 p-2">
              <dd className="text-sm font-extrabold text-gray-900">{formatMoney(group.totalPaid)}</dd>
              <dt className="text-[11px] text-gray-500">{t("membre.leader.cv.totalPaid")}</dt>
            </div>
          </dl>
        </div>
      ))}
    </div>
  );
}

function TrainingList({ title, items, Icon, tone }) {
  const { t } = useTranslation();
  return (
    <div>
      <p className={clsx("flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide", tone)}>
        <Icon aria-hidden="true" className="size-4" />
        {title} · {items.length}
      </p>
      {items.length === 0 ? (
        <p className="mt-1.5 text-sm text-gray-400">{t("membre.leader.cv.trainings.none")}</p>
      ) : (
        <ul className="mt-1.5 flex flex-wrap gap-2">
          {items.map((name) => (
            <li key={name} className="rounded-full bg-gray-50 px-3 py-1 text-xs font-semibold text-gray-700 ring-1 ring-inset ring-gray-200">
              {name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Trainings({ member, profile }) {
  const { t } = useTranslation();
  const trainings = getMemberTrainings({ name: member.name, levelKey: member.levelKey, profile });
  return (
    <div className="space-y-4">
      <TrainingList title={t("membre.leader.cv.trainings.completed")} items={trainings.completed} Icon={CheckCircleIcon} tone="text-green-700" />
      <TrainingList
        title={t("membre.leader.cv.trainings.inProgress")}
        items={trainings.inProgress ? [trainings.inProgress] : []}
        Icon={PlayCircleIcon}
        tone="text-[#2f78b0]"
      />
      <TrainingList title={t("membre.leader.cv.trainings.todo")} items={trainings.todo} Icon={AcademicCapIcon} tone="text-[#EE7115]" />
    </div>
  );
}

// Les deux rubriques ajoutées au CV du membre côté leader : "Cotisations" et
// "Formations" (voir MemberCvDialog.jsx).
export function MemberCvSections({ member, profile }) {
  const { t } = useTranslation();
  return (
    <>
      <CvSection title={t("membre.leader.cv.contributions")}>
        <Contributions name={member.name} />
      </CvSection>
      <CvSection title={t("membre.leader.cv.trainingsTitle")}>
        <Trainings member={member} profile={profile} />
      </CvSection>
    </>
  );
}
