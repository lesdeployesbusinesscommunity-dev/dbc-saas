// Import Dependencies
import { useMemo } from "react";
import dayjs from "dayjs";

// Local Imports
import { levels } from "app/pages/Simulateur/data";
import { getContributionDay } from "app/pages/Admin/Parametres/platformSettings";
import { useAdminTontine } from "./adminTontineData";

// ----------------------------------------------------------------------
// Le REGISTRE de la tontine : un "cahier de comptes" pour l'administration.
// Pour chaque vague (voir adminTontineData.js : les vagues du serveur), un grand
// livre : une ligne par membre, une colonne par mois, le montant payé dans
// chaque case, les totaux en bas et à droite. Le journal range les mêmes
// opérations par date, et la fiche de compte d'un membre les relit une par une.
//
// Un "ledger" :
//   { key, kind: "group" | "waiting", levelKey, letter, cotisation, cagnotte,
//     columns: [{ index, tour, month (dayjs), monthValue, status, beneficiaries,
//                 expectedCount, paidCount, unpaidCount, payoutsDone }],
//     rows: [{ id, name, city, position, cells: [state], paidCount, owedCount,
//              totalPaid, owed, receives: [index de colonne] }],
//     totals: { paid, owed } }
// Un état de case ("cell") : "paid" payé · "unpaid" mois passé non payé ·
// "late" mois en cours, échéance dépassée · "awaiting" mois en cours, avant
// l'échéance · "future" pas encore dû · "na" le membre n'était pas concerné.
//
// Les cotisations ne sont jamais validées par l'admin : une case est "payée"
// dès que le paiement Mobile Money est confirmé. Les dates des opérations sont
// celles du serveur (date de paiement de chaque cotisation, date de versement
// de chaque cagnotte). Un membre en liste d'attente ne cotise pas encore : il
// n'a pas de registre.

const monthValueOf = (month) => month.format("YYYY-MM");

function finishLedger(base, columnsDraft, memberDrafts) {
  const { cotisation } = base;
  const rows = memberDrafts.map((member, position) => {
    const paidCount = member.cells.filter((cell) => cell === "paid").length;
    const owedCount = member.cells.filter((cell) => ["unpaid", "late", "awaiting"].includes(cell)).length;
    return {
      id: member.id,
      name: member.name,
      city: member.city,
      position: position + 1,
      cells: member.cells,
      paidCount,
      owedCount,
      totalPaid: paidCount * cotisation,
      owed: owedCount * cotisation,
      receives: member.receives ?? [],
      payments: member.payments ?? [],
      joinOffset: member.joinOffset ?? 0,
    };
  });

  const columns = columnsDraft.map((column, index) => {
    const states = rows.map((row) => row.cells[index]);
    const paidCount = states.filter((cell) => cell === "paid").length;
    const unpaidCount = states.filter((cell) => ["unpaid", "late", "awaiting"].includes(cell)).length;
    return {
      ...column,
      index,
      monthValue: monthValueOf(column.month),
      expectedCount: paidCount + unpaidCount,
      paidCount,
      unpaidCount,
    };
  });

  return {
    ...base,
    columns,
    rows,
    totals: {
      paid: rows.reduce((sum, row) => sum + row.totalPaid, 0),
      owed: rows.reduce((sum, row) => sum + row.owed, 0),
    },
  };
}

function groupLedger(group) {
  const columnsDraft = group.schedule.map((slot) => {
    const beneficiaries = slot.members.map((entry) => {
      // Le tour du serveur dit si la cagnotte est versée (double signature) et quand.
      const round = (group.rounds ?? []).find((r) => r.beneficiaryMemberId === entry.id);
      return {
        id: entry.id,
        name: entry.name,
        paidOut: round?.status === "verse",
        payoutDate: round?.paidOutAt ?? null,
      };
    });
    return {
      tour: slot.tour,
      month: slot.month,
      status: slot.status,
      beneficiaries,
      payoutsDone: beneficiaries.filter((entry) => entry.paidOut).length,
    };
  });

  const memberDrafts = group.members.map((member) => ({
    id: member.id,
    name: member.name,
    city: member.city,
    payments: member.payments ?? [],
    joinOffset: member.joinOffset ?? 0,
    // La cotisation n° (index - joinOffset + 1) tombe dans la colonne "index".
    cells: columnsDraft.map((column, index) => {
      if (column.status === "upcoming") return "future";
      const own = index - (member.joinOffset ?? 0);
      if (own < 0 || own >= member.history.length) return "na";
      if (member.history[own]) return "paid";
      if (column.status === "current") return member.isLate ? "late" : "awaiting";
      return "unpaid";
    }),
    receives: columnsDraft.flatMap((column, index) =>
      column.beneficiaries.some((entry) => entry.id === member.id) ? [index] : [],
    ),
  }));

  return finishLedger(
    {
      key: group.id,
      kind: "group",
      levelKey: group.levelKey,
      letter: group.letter,
      cotisation: group.cotisation,
      cagnotte: group.payout.amount,
      groupStatus: group.status,
      tour: group.tour,
      totalTours: group.totalTours,
    },
    columnsDraft,
    memberDrafts,
  );
}

// Toutes les opérations d'un registre, une par ligne du journal :
//   "in"  : cotisation reçue · "out" : cagnotte versée · "due" : cotisation
//   d'un mois passé qui n'a pas été payée (impayé).
function operationsOf(ledger, today, dueDay) {
  const operations = [];
  ledger.columns.forEach((column) => {
    ledger.rows.forEach((row) => {
      const cell = row.cells[column.index];
      if (cell === "paid") {
        // La vraie date de paiement de cette cotisation (n° colonne − arrivée + 1).
        const payment = row.payments.find((p) => p.number === column.index - row.joinOffset + 1);
        const date = payment?.paidAt ? dayjs(payment.paidAt) : column.month.date(Math.min(dueDay, today.date()));
        operations.push({ kind: "in", date, amount: payment?.amount ?? ledger.cotisation, row, column });
      } else if (cell === "unpaid" || cell === "late") {
        operations.push({ kind: "due", date: column.month.date(dueDay), amount: ledger.cotisation, row, column });
      }
    });
    column.beneficiaries.forEach((beneficiary) => {
      if (!beneficiary.paidOut) return;
      const row = ledger.rows.find((item) => item.id === beneficiary.id);
      if (!row) return;
      const date = beneficiary.payoutDate ? dayjs(beneficiary.payoutDate) : column.month;
      operations.push({ kind: "out", date, amount: ledger.cagnotte, row, column });
    });
  });
  return operations.map((operation, index) => ({
    id: `${ledger.key}|${operation.row.id}|${operation.column.monthValue}|${operation.kind}|${index}`,
    ledgerKey: ledger.key,
    levelKey: ledger.levelKey,
    letter: ledger.letter,
    kind: operation.kind,
    date: operation.date,
    month: operation.date.format("YYYY-MM"),
    dueMonth: operation.column.monthValue,
    tour: operation.column.tour,
    memberId: operation.row.id,
    name: operation.row.name,
    amount: operation.amount,
  }));
}

export function buildRegistre(groups, today = dayjs()) {
  const dueDay = getContributionDay();
  const levelOrder = new Map(levels.map((level, index) => [level.key, index]));
  const ledgers = [
    ...groups.filter((group) => group.status === "running" || group.status === "complete").map(groupLedger),
  ].sort(
    (a, b) =>
      levelOrder.get(a.levelKey) - levelOrder.get(b.levelKey) ||
      Number(a.kind === "waiting") - Number(b.kind === "waiting") ||
      String(a.letter ?? "").localeCompare(String(b.letter ?? "")),
  );

  const monthValues = new Set();
  ledgers.forEach((ledger) =>
    ledger.columns.forEach((column) => column.status !== "upcoming" && monthValues.add(column.monthValue)),
  );
  const months = [...monthValues].sort();
  const operations = ledgers.flatMap((ledger) => operationsOf(ledger, today, dueDay)).sort((a, b) => b.date.valueOf() - a.date.valueOf());

  return { ledgers, months, operations, currentMonth: monthValueOf(today) };
}

export function useRegistre() {
  const { status, groups } = useAdminTontine();
  return useMemo(() => ({ ...buildRegistre(groups), status }), [groups, status]);
}

// Les chiffres d'un registre pour un mois : ce qui était attendu, ce qui est
// rentré, ce qui reste à recouvrer, et les cagnottes dues / versées.
export function monthFigures(ledger, monthValue) {
  const column = ledger.columns.find((item) => item.monthValue === monthValue);
  if (!column || column.status === "upcoming") return null;
  const { cotisation, cagnotte } = ledger;
  const expected = column.expectedCount * cotisation;
  const received = column.paidCount * cotisation;
  return {
    column,
    size: column.expectedCount,
    paidCount: column.paidCount,
    unpaidCount: column.unpaidCount,
    expected,
    received,
    outstanding: column.unpaidCount * cotisation,
    rate: expected > 0 ? Math.round((received / expected) * 100) : 0,
    payoutCount: column.beneficiaries.length,
    payoutsDone: column.payoutsDone,
    payoutDue: column.beneficiaries.length * cagnotte,
    payoutPaid: column.payoutsDone * cagnotte,
  };
}

// Le relevé d'un membre, dans l'ordre des dates : ce qu'il a cotisé, les
// cagnottes reçues, et ce qui lui reste à payer. "balance" = reçu − cotisé,
// cumulé : négatif tant qu'il n'a pas encore reçu sa cagnotte.
export function memberStatement(ledger, row, operations) {
  const mine = operations
    .filter((operation) => operation.ledgerKey === ledger.key && operation.memberId === row.id)
    .sort((a, b) => a.date.valueOf() - b.date.valueOf());
  let balance = 0;
  const lines = mine.map((operation) => {
    if (operation.kind === "in") balance -= operation.amount;
    if (operation.kind === "out") balance += operation.amount;
    return { ...operation, balance: operation.kind === "due" ? null : balance };
  });
  const contributed = mine.filter((operation) => operation.kind === "in").reduce((sum, item) => sum + item.amount, 0);
  const received = mine.filter((operation) => operation.kind === "out").reduce((sum, item) => sum + item.amount, 0);
  const nextTurn = row.receives
    .map((index) => ledger.columns[index])
    .find((column) => column.status !== "closed");
  return { lines, contributed, received, owed: row.owed, balance, nextTurn: nextTurn ?? null };
}
