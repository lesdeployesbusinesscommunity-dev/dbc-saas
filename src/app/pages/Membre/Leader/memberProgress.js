// Import Dependencies
import { useMemo } from "react";

// Local Imports
import { getGroups } from "app/pages/Admin/Tontine/mockData";
import { useTontineLedger } from "app/pages/Admin/Tontine/tontineLedger";
import { initialTrainingsByLevel } from "app/pages/Admin/Formation/mockData";
import { levels } from "app/pages/Simulateur/data";

// ----------------------------------------------------------------------
// Ce que le leader voit dans le CV d'un membre de son antenne : comment sa
// cotisation évolue mois après mois, et où il en est de ses formations.

// L'évolution des cotisations du membre, un bloc par groupe de tontine où il
// figure. Chaque mois du cycle a un état :
//   "paid"     : cotisation payée ;
//   "missed"   : mois passé non payé (ou en retard) ;
//   "awaiting" : mois en cours, pas encore payé mais pas encore échu ;
//   "upcoming" : mois à venir.
// "received" : le mois où le membre reçoit (ou a reçu) la cagnotte.
export function useMemberContributions(name) {
  const ledger = useTontineLedger();
  return useMemo(() => {
    if (!name) return [];
    return getGroups(ledger)
      .map((group) => {
        const member = group.members.find((entry) => entry.name === name);
        if (!member) return null;
        const months = group.schedule.map((entry, index) => {
          const paid = member.history[index];
          let state = "upcoming";
          if (entry.status !== "upcoming") {
            if (paid) state = "paid";
            else if (entry.status === "current" && member.isAwaiting) state = "awaiting";
            else state = "missed";
          }
          return {
            tour: entry.tour,
            month: entry.month.toDate(),
            state,
            received: member.receivedTours.includes(entry.tour) || entry.members.some((m) => m.id === member.id),
          };
        });
        return {
          id: group.id,
          levelKey: group.levelKey,
          letter: group.letter,
          status: group.status,
          cotisation: group.cotisation,
          months,
          paidCount: member.paidCount,
          missedCount: member.missedCount,
          totalPaid: member.paidCount * group.cotisation,
        };
      })
      .filter(Boolean);
  }, [ledger, name]);
}

// ----------------------------------------------------------------------
// Les formations du membre : "validées", "en cours" et "à faire". Elles
// viennent de sa fiche membre (formations validées, formation en cours) ;
// "à faire" = les formations du catalogue de son niveau et des niveaux
// inférieurs qu'il n'a ni validées ni commencées. Un membre sans fiche (ex :
// seulement vu dans un groupe de tontine) reçoit un suivi de DÉMONSTRATION
// déterministe, tiré du catalogue — à remplacer par le suivi réel du
// serveur une fois le backend branché.
const hash = (text) => Array.from(String(text)).reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 9973, 7);

export function getMemberTrainings({ name, levelKey, profile }) {
  const levelIndex = Math.max(0, levels.findIndex((level) => level.key === levelKey));
  const catalog = levels
    .slice(0, levelIndex + 1)
    .flatMap((level) => initialTrainingsByLevel[level.key] ?? [])
    .map((training) => training.name);

  if (profile) {
    const completed = profile.trainingsCompleted ?? [];
    const inProgress = profile.trainingInProgress ?? null;
    return {
      completed,
      inProgress,
      todo: catalog.filter((title) => !completed.includes(title) && title !== inProgress),
    };
  }

  const done = hash(name) % (catalog.length + 1);
  const completed = catalog.slice(0, done);
  const inProgress = done < catalog.length && hash(`${name}-p`) % 3 !== 0 ? catalog[done] : null;
  return {
    completed,
    inProgress,
    todo: catalog.slice(done).filter((title) => title !== inProgress),
  };
}
