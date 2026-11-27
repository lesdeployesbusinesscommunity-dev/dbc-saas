// Import Dependencies
import { useSyncExternalStore } from "react";
import dayjs from "dayjs";

// Local Imports
import { listerNiveaux } from "api/adhesion";
import { getWaitingList, getWaveDashboard, listWaves } from "api/tontine";
import { levels } from "app/pages/Simulateur/data";
import { getContributionDay } from "app/pages/Admin/Parametres/platformSettings";
import { levelKeyFromCode } from "utils/levelCodes";

// ----------------------------------------------------------------------
// Les vagues de la tontine telles que le SERVEUR les connaît (module 4),
// mises au format "groupe" que lisent les écrans de "Gestion des tontines"
// (GroupCard, BeneficiariesPanel, YearPlanning...). Les règles sont celles du
// serveur : une vague réunit 11 membres au plus, le 1er mois va à DBC, puis
// un seul membre reçoit la cagnotte chaque mois, dans l'ordre du Score de
// Priorité. Rien n'est recalculé ici : l'écran affiche ce que le serveur dit.
//
// "status" du chargement : "idle" | "loading" | "ready" | "error".

const TOTAL_TOURS = 12;

let state = { status: "idle", groups: [], waiting: [] };
const listeners = new Set();

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  if (state.status === "idle") queueMicrotask(() => reloadAdminTontine().catch(() => {}));
  return () => listeners.delete(listener);
}

const getState = () => state;

export function useAdminTontine() {
  return useSyncExternalStore(subscribe, getState, getState);
}

// Une vague du serveur + son tableau de bord -> un "groupe" de l'écran.
function toGroup(wave, dashboard, levelKey) {
  const level = levels.find((l) => l.key === levelKey);
  const cotisation = wave.monthlyContribution ?? level?.cotisation ?? 0;
  const cagnotte = wave.payoutAmount ?? level?.cagnotte ?? 0;
  const startMonth = dayjs(wave.createdAt).startOf("month");
  const active = dashboard.members.filter((member) => !member.left).sort((a, b) => a.rank - b.rank);
  const nameOf = (id) => active.find((member) => member.memberId === id)?.name ?? "";

  const schedule = dashboard.calendar.map((month) => {
    const members = month.beneficiaryMemberIds.map((id) => ({ id, name: nameOf(id) }));
    return {
      tour: month.month,
      month: dayjs(month.startsOn),
      members,
      memberNames: month.forDbc ? "DBC" : members.map((member) => member.name).join(", "),
      free: !month.forDbc && members.length === 0,
      forDbc: month.forDbc,
      projected: month.projected,
      openSlots: 0,
      status: month.status,
    };
  });
  const current = schedule.find((entry) => entry.status === "current") ?? null;
  const status = wave.status === "terminee" ? "complete" : "running";
  const tour = current ? current.tour : status === "complete" ? TOTAL_TOURS : 0;

  const members = active.map((member) => {
    const paidThisMonth = status === "running" ? member.contributionsPaid >= member.contributionsDue : null;
    return {
      id: member.memberId,
      position: member.rank,
      name: member.name,
      city: member.city ?? "",
      matricule: member.membershipNumber,
      history: member.history,
      // Arrivé en cours de vague : ses cotisations se comptent depuis son mois d'arrivée.
      joinedAt: member.joinedAt,
      joinOffset: Math.max(0, dayjs(member.joinedAt).startOf("month").diff(startMonth, "month")),
      payments: member.payments ?? [],
      toursElapsed: member.history.length,
      paidCount: member.contributionsPaid,
      missedCount: Math.max(0, member.contributionsDue - member.contributionsPaid),
      paidThisMonth,
      isLate: status === "running" && member.late,
      // Le paiement Mobile Money est lancé mais pas encore confirmé.
      isAwaiting: status === "running" && !member.late && member.paymentPending,
      daysLate: member.daysLate ?? 0,
      month: null,
      isBeneficiary: current ? current.members.some((m) => m.id === member.memberId) : false,
      receivedTours: schedule
        .filter((entry) => entry.status === "closed" && entry.members.some((m) => m.id === member.memberId))
        .map((entry) => entry.tour),
      receivedPayoutAt: member.receivedPayoutAt,
    };
  });

  // La cagnotte du mois : le tour du serveur dit si elle attend d'être
  // versée (double signature) ou si elle l'est déjà.
  const beneficiaries = (current?.members ?? [])
    .map((entry) => members.find((member) => member.id === entry.id))
    .filter(Boolean)
    .map((member) => {
      const round = dashboard.rounds.find((r) => r.beneficiaryMemberId === member.id);
      return {
        ...member,
        roundId: round?.id ?? null,
        payoutDate: round?.paidOutAt ?? null,
        payoutReady: round?.status === "a_verser",
        firstSignedBy: round?.firstSignedBy ?? null,
      };
    });

  const paidMembers = members.filter((m) => m.paidThisMonth === true);
  const lateMembers = members.filter((m) => m.isLate);
  const awaitingMembers = members.filter((m) => m.isAwaiting);
  const size = members.length;

  return {
    id: wave.id,
    number: wave.number,
    levelKey,
    // L'écran parle de "Groupe A, B..." : une vague a un numéro.
    letter: String(wave.number),
    fromMemberSpace: false,
    status,
    tour,
    totalTours: TOTAL_TOURS,
    perTour: 1,
    capacity: null,
    freeSlots: [],
    startMonth,
    endMonth: startMonth.add(TOTAL_TOURS - 1, "month"),
    dueDate: dayjs().date(getContributionDay()),
    schedule,
    members,
    beneficiaries,
    cotisation,
    size,
    paidCount: paidMembers.length,
    lateMembers,
    awaitingMembers,
    collected: paidMembers.length * cotisation,
    expected: status === "running" ? size * cotisation : 0,
    lateAmount: lateMembers.length * cotisation,
    payout: {
      amount: cagnotte,
      count: beneficiaries.length,
      total: cagnotte * beneficiaries.length,
      done: beneficiaries.filter((member) => member.payoutDate).length,
      ready: beneficiaries.filter((member) => member.payoutReady).length,
      missing: status === "running" ? size - paidMembers.length : 0,
    },
    // Ce que le serveur sait en plus de l'écran d'origine.
    responsibleMemberId: wave.responsibleMemberId,
    sponsorMemberId: wave.sponsorMemberId,
    rankingPublishedAt: wave.rankingPublishedAt,
    cashOnHand: dashboard.cashOnHand,
    rounds: dashboard.rounds,
  };
}

// Recharge tout : les vagues, le tableau de bord de chacune et la liste d'attente.
export async function reloadAdminTontine() {
  if (state.status !== "ready") {
    state = { ...state, status: "loading" };
    emit();
  }
  try {
    const [waves, niveaux, waitingList] = await Promise.all([listWaves(), listerNiveaux(), getWaitingList()]);
    const levelKeyById = new Map(niveaux.map((niveau) => [niveau.id, levelKeyFromCode(niveau.code)]));
    const dashboards = await Promise.all(waves.map((wave) => getWaveDashboard(wave.id)));
    const order = (key) => levels.findIndex((level) => level.key === key);
    const groups = waves
      .map((wave, index) => toGroup(wave, dashboards[index], levelKeyById.get(wave.levelId)))
      .sort((a, b) => order(a.levelKey) - order(b.levelKey) || a.number - b.number);

    const today = dayjs().startOf("day");
    const waiting = levels
      .map((level) => ({
        levelKey: level.key,
        members: waitingList
          .filter((entry) => levelKeyById.get(entry.levelId) === level.key)
          .map((entry) => ({
            id: entry.memberId,
            name: entry.name,
            city: entry.city ?? "",
            waitingDays: Math.max(0, today.diff(dayjs(entry.registeredAt), "day")),
          })),
      }))
      .filter((entry) => entry.members.length > 0);

    state = { status: "ready", groups, waiting };
  } catch (error) {
    state = { ...state, status: state.status === "ready" ? "ready" : "error" };
    emit();
    throw error;
  }
  emit();
}
