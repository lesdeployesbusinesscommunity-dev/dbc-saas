// Import Dependencies
import dayjs from "dayjs";

// Local Imports
import { downloadCsv } from "./registreUtils";

// ----------------------------------------------------------------------
// Export du planning des bénéficiaires en CSV (séparateur ";" et BOM UTF-8,
// donc le fichier s'ouvre directement dans Excel, accents compris). Deux
// présentations, sur les groupes que l'administration a sous les yeux
// (niveau et recherche déjà appliqués) :
//   - "list" : une ligne par bénéficiaire, avec tout le cycle de chaque
//     groupe (les 12 mois, pas seulement ceux visibles à l'écran) ;
//   - "grid" : comme l'écran, une ligne par groupe et une colonne par mois,
//     avec les bénéficiaires du mois dans chaque case.
// "t" et "month" viennent de useTontineFormat : le fichier suit la langue
// de l'interface.

const KEY = "admin.tontine.export";

function listRows({ groups, t, month }) {
  const header = [
    t(`${KEY}.columns.level`),
    t(`${KEY}.columns.group`),
    t(`${KEY}.columns.tour`),
    t(`${KEY}.columns.month`),
    t(`${KEY}.columns.beneficiary`),
    t(`${KEY}.columns.city`),
    t(`${KEY}.columns.payout`),
    t(`${KEY}.columns.status`),
  ];

  const rows = groups.flatMap((group) => {
    const level = t(`simulateur.levels.${group.levelKey}.name`);
    const name = t("admin.tontine.group", { letter: group.letter });
    const cityOf = new Map(group.members.map((member) => [member.id, member.city]));

    return group.schedule.flatMap((slot) => {
      const common = [level, name, slot.tour, month(slot.month)];
      const status = t(`${KEY}.status.${slot.status}`);
      const people = slot.members.map((member) => [
        ...common,
        member.name,
        cityOf.get(member.id) ?? "",
        group.payout.amount,
        status,
      ]);
      // Une place encore libre est une ligne : l'administration voit ce qu'il reste à pourvoir.
      const open = Array.from({ length: slot.openSlots }, () => [...common, t(`${KEY}.free`), "", "", status]);
      return [...people, ...open];
    });
  });

  return [header, ...rows];
}

function gridRows({ groups, t, month }) {
  if (groups.length === 0) return [[t(`${KEY}.columns.level`), t(`${KEY}.columns.group`)]];

  const first = groups.reduce((min, group) => (group.startMonth.isBefore(min) ? group.startMonth : min), groups[0].startMonth);
  const last = groups.reduce((max, group) => (group.endMonth.isAfter(max) ? group.endMonth : max), groups[0].endMonth);
  const months = Array.from({ length: last.diff(first, "month") + 1 }, (_unused, i) => first.add(i, "month"));

  const header = [t(`${KEY}.columns.level`), t(`${KEY}.columns.group`), ...months.map((m) => month(m))];
  const rows = groups.map((group) => [
    t(`simulateur.levels.${group.levelKey}.name`),
    t("admin.tontine.group", { letter: group.letter }),
    ...months.map((m) => {
      const slot = group.schedule.find((entry) => entry.month.isSame(m, "month"));
      if (!slot) return "";
      if (slot.free) return t("admin.tontine.free");
      const names = slot.members.map((member) => member.name);
      return slot.openSlots > 0 ? [...names, t("admin.tontine.openSlots", { count: slot.openSlots })].join(" / ") : names.join(" / ");
    }),
  ]);

  return [header, ...rows];
}

// Le tableau d'UN groupe : un tour par mois, avec ses bénéficiaires (sans les
// colonnes Niveau et Groupe, puisque le titre les porte).
function groupTable(group, { t, month }) {
  const header = [
    t(`${KEY}.columns.tour`),
    t(`${KEY}.columns.month`),
    t(`${KEY}.columns.beneficiary`),
    t(`${KEY}.columns.city`),
    t(`${KEY}.columns.payout`),
    t(`${KEY}.columns.status`),
  ];
  const cityOf = new Map(group.members.map((member) => [member.id, member.city]));
  const rows = group.schedule.flatMap((slot) => {
    const common = [slot.tour, month(slot.month)];
    const status = t(`${KEY}.status.${slot.status}`);
    const people = slot.members.map((member) => [...common, member.name, cityOf.get(member.id) ?? "", group.payout.amount, status]);
    const open = Array.from({ length: slot.openSlots }, () => [...common, t(`${KEY}.free`), "", "", status]);
    return [...people, ...open];
  });
  return {
    title: `${t(`simulateur.levels.${group.levelKey}.name`)} · ${t("admin.tontine.group", { letter: group.letter })}`,
    rows: [header, ...rows],
  };
}

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function download(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

const htmlTable = (rows) =>
  `<table><thead><tr>${rows[0].map((cell) => `<th>${escapeHtml(cell)}</th>`).join("")}</tr></thead><tbody>${rows
    .slice(1)
    .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`)
    .join("")}</tbody></table>`;

// Export "à la carte" : les groupes choisis par l'administration (un seul, deux,
// tous ceux d'un niveau, ou tous), dans UN document.
//   layout : "perGroup" (un tableau par groupe, l'un sous l'autre), "list" ou "grid"
//   format : "doc" (document Word, prêt à imprimer) ou "csv" (Excel)
export function exportDocument({ groups, layout, format, t, month, date = dayjs() }) {
  const stamp = date.format("YYYY-MM-DD");
  const name = `tableaux-tontine-${layout}-${stamp}`;
  const sections =
    layout === "perGroup"
      ? groups.map((group) => groupTable(group, { t, month }))
      : [{ title: null, rows: layout === "grid" ? gridRows({ groups, t, month }) : listRows({ groups, t, month }) }];

  if (format === "csv") {
    const rows = sections.flatMap((section, index) => [
      ...(index > 0 ? [[]] : []),
      ...(section.title ? [[section.title]] : []),
      ...section.rows,
    ]);
    downloadCsv(`${name}.csv`, rows);
    return groups.length;
  }

  const body = sections
    .map((section) => `${section.title ? `<h2>${escapeHtml(section.title)}</h2>` : ""}${htmlTable(section.rows)}`)
    .join("\n");
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(t(`${KEY}.docTitle`))}</title><style>
body{font-family:Calibri,Arial,sans-serif;color:#1f2937}h1{font-size:20pt;margin-bottom:2pt}h2{font-size:14pt;margin:18pt 0 6pt;color:#c2570c}
p.meta{color:#6b7280;margin:0 0 12pt}table{border-collapse:collapse;width:100%;margin-bottom:6pt}
th{background:#f3f4f6;text-align:left;font-size:10pt}th,td{border:1px solid #d1d5db;padding:4pt 6pt;font-size:10pt}
</style></head><body><h1>${escapeHtml(t(`${KEY}.docTitle`))}</h1><p class="meta">${escapeHtml(
    t(`${KEY}.docMeta`, { date: date.format("DD/MM/YYYY"), count: groups.length }),
  )}</p>${body}</body></html>`;
  download(`${name}.doc`, html, "application/msword;charset=utf-8");
  return groups.length;
}

export function exportPlanning(kind, { groups, t, month }) {
  const rows = kind === "grid" ? gridRows({ groups, t, month }) : listRows({ groups, t, month });
  downloadCsv(`planning-beneficiaires-${kind}-${dayjs().format("YYYY-MM-DD")}.csv`, rows);
  return rows.length - 1;
}
