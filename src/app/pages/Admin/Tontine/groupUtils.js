// ----------------------------------------------------------------------
// Fonctions pures sur les "groupes" de Gestion des tontines (une vague du
// serveur mise au format de l'écran, voir adminTontineData.js) : elles ne
// lisent que le groupe qu'on leur donne.

// Chiffres d'ensemble d'une liste de groupes (déjà filtrée par niveau si
// besoin) : tout ce que montrent les cartes du haut de page. Chaque groupe en
// cours compte ses bénéficiaires, donc "beneficiariesCount" et les
// versements se comptent par PERSONNE, pas par groupe.
export function summarizeGroups(groups) {
  const running = groups.filter((g) => g.status === "running");
  const lateMembers = running.flatMap((g) =>
    g.lateMembers.map((member) => ({ group: g, member, amount: g.cotisation })),
  );

  return {
    groupsTotal: groups.length,
    groupsRunning: running.length,
    groupsComplete: groups.filter((g) => g.status === "complete").length,
    groupsPending: groups.filter((g) => g.status === "pending").length,
    contributionsPaid: running.reduce((sum, g) => sum + g.paidCount, 0),
    contributionsExpected: running.reduce((sum, g) => sum + g.size, 0),
    amountCollected: running.reduce((sum, g) => sum + g.collected, 0),
    amountExpected: running.reduce((sum, g) => sum + g.expected, 0),
    beneficiariesCount: running.reduce((sum, g) => sum + g.payout.count, 0),
    payoutsTotal: running.reduce((sum, g) => sum + g.payout.total, 0),
    payoutsDone: running.reduce((sum, g) => sum + g.payout.done, 0),
    payoutsReady: running.reduce((sum, g) => sum + g.payout.ready, 0),
    lateCount: lateMembers.length,
    lateAmount: lateMembers.reduce((sum, entry) => sum + entry.amount, 0),
    lateGroups: new Set(lateMembers.map((entry) => entry.group.id)).size,
    lateMembers,
  };
}

// "Marie Atangana" -> "Marie A." (pour les cases étroites du planning).
export function shortName(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return name;
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

// L'état d'un groupe en un mot : en retard, en attente de cotisations, à
// jour, cycle terminé ou pas encore démarré. Le retard prime sur l'attente :
// c'est ce que l'admin doit voir en premier.
export function getGroupHealth(group) {
  if (group.status === "complete") return "complete";
  if (group.status === "pending") return "pending";
  if (group.lateMembers.length > 0) return "late";
  if (group.awaitingMembers.length > 0) return "awaiting";
  return "ok";
}
