// Import Dependencies
import { useSyncExternalStore } from "react";

// Local Imports
import { creerMembre, listerMembres, modifierMembre, supprimerMembre } from "api/membres";
import { getSessionSnapshot, subscribeSession } from "app/pages/Auth/session";
import { currentAdmin } from "../currentAdmin";
import { createPayload, groupMembersByLevel, memberFromApi, updatePayload } from "./membersApi";

// ----------------------------------------------------------------------
// Registre de "Gestion des membres", partagé par toutes les pages qui
// lisent la liste des membres (Membres, Inscriptions, Tontine, Annonces,
// Invest Club...). Il contient :
//   - "members"  : les membres par niveau, tels que le SERVEUR les connaît
//                  (GET /membres). Création, modification, changement
//                  d'état et suppression passent par l'API, puis la liste
//                  est rechargée : elle reflète toujours ce qui est
//                  enregistré. Chargée seulement pour un compte
//                  administrateur (l'endpoint est réservé aux admins) ;
//                  sinon elle reste vide ;
//   - "terms"    : les mandats de leader. Un mandat sans "endedAt" est en
//                  cours ; une fois destitué (ou terminé) il reste dans
//                  l'historique ;
//   - "journal"  : tout ce qui est fait, avec la date et l'admin qui l'a
//                  fait, pour le suivi complet. Chaque ligne garde le nom
//                  et le matricule du membre tels qu'ils étaient (un
//                  membre supprimé reste visible dans le journal).
// "terms" et "journal" ne sont PAS encore gérés par le serveur : ils sont
// gardés dans le navigateur (localStorage, protégé par try/catch, mis à jour
// entre onglets) en attendant les endpoints correspondants.
// "status" : "idle" (rien demandé), "loading", "ready" ou "error".
//
// Types d'événements : created, updated, levelChanged, statusChanged,
// deleted, leaderAppointed, leaderUpdated, leaderDismissed.
const STORAGE_KEY = "dbc-admin-members-v2";
const JOURNAL_LIMIT = 1000;

function loadLocal() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null");
    if (saved && Array.isArray(saved.terms) && Array.isArray(saved.journal)) {
      return { terms: saved.terms, journal: saved.journal };
    }
  } catch {
    // stockage illisible : on repart de zéro
  }
  return { terms: [], journal: [] };
}

let state = {
  members: {},
  status: "idle",
  ...(typeof window === "undefined" ? { terms: [], journal: [] } : loadLocal()),
};
const listeners = new Set();
let counter = 0;

function emit() {
  listeners.forEach((listener) => listener());
}

function save() {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ terms: state.terms, journal: state.journal }),
    );
  } catch {
    // stockage indisponible : les changements restent valables pour cette session
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    state = { ...state, ...loadLocal() };
    emit();
  });
}

const isAdminSession = () => getSessionSnapshot().session?.user?.role === "admin";

// Recharge les membres depuis le serveur. Renvoie une promesse (rejetée en
// cas d'échec) pour que l'appelant puisse attendre la liste à jour.
export function reloadMembers() {
  if (!isAdminSession()) {
    state = { ...state, members: {}, status: "idle" };
    emit();
    return Promise.resolve();
  }
  if (state.status !== "ready") {
    state = { ...state, status: "loading" };
    emit();
  }
  return listerMembres()
    .then((members) => {
      state = { ...state, members: groupMembersByLevel(members), status: "ready" };
      emit();
    })
    .catch((error) => {
      state = { ...state, status: state.status === "ready" ? "ready" : "error" };
      emit();
      throw error;
    });
}

// Premier abonné : on charge la liste. Changement de compte : on la recharge.
function ensureLoaded() {
  if (state.status === "idle" && isAdminSession()) reloadMembers().catch(() => {});
}

let lastUserId = getSessionSnapshot().session?.user?.id ?? null;
subscribeSession(() => {
  const userId = getSessionSnapshot().session?.user?.id ?? null;
  if (userId === lastUserId) return;
  lastUserId = userId;
  state = { ...state, members: {}, status: "idle" };
  emit();
  ensureLoaded();
});

function subscribe(listener) {
  listeners.add(listener);
  // Hors du rendu : le chargement prévient les abonnés quand il avance.
  queueMicrotask(ensureLoaded);
  return () => listeners.delete(listener);
}

export function getMembersState() {
  return state;
}

export function useMembersStore() {
  return useSyncExternalStore(subscribe, getMembersState, getMembersState);
}

// Mandats et journal (locaux) : seuls eux sont enregistrés dans le navigateur.
function commitLocal(patch) {
  state = { ...state, ...patch };
  save();
  emit();
}

function nowIso() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

const todayDate = () => nowIso().slice(0, 10);

function makeEvent(type, member, data = {}) {
  counter += 1;
  return {
    id: `e-${Date.now()}-${counter}`,
    at: nowIso(),
    type,
    memberId: member.id,
    name: member.name,
    matricule: member.matricule,
    by: currentAdmin.name,
    data,
  };
}

function withJournal(journal, events) {
  return [...events, ...journal].slice(0, JOURNAL_LIMIT);
}

// ----------------------------------------------------------------------
// Lectures (fonctions pures sur un instantané "snapshot" de useMembersStore)

export function listMembers(snapshot) {
  return Object.entries(snapshot.members).flatMap(([levelKey, entries]) =>
    entries.map((member) => ({ ...member, levelKey })),
  );
}

export function findMember(snapshot, memberId) {
  return listMembers(snapshot).find((member) => member.id === memberId) ?? null;
}

export function activeTerms(snapshot) {
  return snapshot.terms.filter((term) => !term.endedAt);
}

export function pastTerms(snapshot) {
  return snapshot.terms.filter((term) => term.endedAt);
}

export function activeTermOf(snapshot, memberId) {
  return snapshot.terms.find((term) => term.memberId === memberId && !term.endedAt) ?? null;
}

export function termsOf(snapshot, memberId) {
  return snapshot.terms.filter((term) => term.memberId === memberId);
}

export function eventsOf(snapshot, memberId) {
  return snapshot.journal.filter((event) => event.memberId === memberId);
}

// Matricule suivant libre d'un niveau (le plus grand numéro utilisé + 1).
export function suggestMatricule(snapshot, levelNumber) {
  const prefix = `DBC-${levelNumber}-`;
  const used = listMembers(snapshot)
    .map((member) => member.matricule)
    .filter((matricule) => matricule?.startsWith(prefix))
    .map((matricule) => parseInt(matricule.slice(prefix.length), 10))
    .filter(Number.isFinite);
  const next = (used.length ? Math.max(...used) : 0) + 1;
  return `${prefix}${String(next).padStart(4, "0")}`;
}

// ----------------------------------------------------------------------
// Écritures — les membres passent par le serveur. Chaque fonction renvoie
// une promesse, rejetée avec l'erreur de l'API (numéro déjà utilisé,
// parrain inconnu...) pour que le formulaire l'affiche.

// Met fin au mandat en cours d'un membre (désactivation ou suppression) :
// renvoie les mandats mis à jour et l'événement à journaliser, ou null.
function autoEndTerm(terms, member, reason) {
  const term = terms.find((item) => item.memberId === member.id && !item.endedAt);
  if (!term) return null;
  const endedAt = todayDate();
  return {
    terms: terms.map((item) =>
      item.id === term.id ? { ...item, endedAt, endReason: reason, endComment: "" } : item,
    ),
    event: makeEvent("leaderDismissed", member, {
      title: term.title, customTitle: term.customTitle, scope: term.scope,
      reason, comment: "", automatic: true,
    }),
  };
}

const TRACKED_FIELDS = [
  "matricule", "name", "role", "domain", "city", "country", "sponsorName", "sponsorMatricule", "coins",
  "email", "whatsapp",
];

export async function createMember(levelKey, form) {
  const created = memberFromApi(await creerMembre(createPayload(levelKey, form)));
  commitLocal({
    journal: withJournal(state.journal, [makeEvent("created", created, { levelKey: created.levelKey })]),
  });
  await reloadMembers();
  return created;
}

export async function updateMember(memberId, levelKey, form) {
  const old = findMember(state, memberId);
  if (!old) return;
  await modifierMembre(memberId, updatePayload(levelKey, form));
  const next = { ...old, ...form, coins: Number(form.coins ?? old.coins) || 0 };

  const events = [];
  if (old.levelKey !== levelKey) {
    events.push(makeEvent("levelChanged", next, { from: old.levelKey, to: levelKey }));
  }
  if (old.status !== next.status) {
    events.push(makeEvent("statusChanged", next, { from: old.status, to: next.status }));
  }
  const changed = TRACKED_FIELDS.filter((field) => (old[field] ?? "") !== (next[field] ?? ""));
  if (changed.length) events.push(makeEvent("updated", next, { fields: changed }));

  let terms = state.terms;
  if (next.status === "desactive" && old.status !== "desactive") {
    const ended = autoEndTerm(terms, next, "deactivated");
    if (ended) {
      terms = ended.terms;
      events.push(ended.event);
    }
  }
  commitLocal({ terms, journal: withJournal(state.journal, events.reverse()) });
  await reloadMembers();
}

export async function setMemberStatus(memberId, status) {
  const old = findMember(state, memberId);
  if (!old || old.status === status) return;
  await modifierMembre(memberId, { status });
  const events = [makeEvent("statusChanged", old, { from: old.status, to: status })];
  let terms = state.terms;
  if (status === "desactive") {
    const ended = autoEndTerm(terms, old, "deactivated");
    if (ended) {
      terms = ended.terms;
      events.push(ended.event);
    }
  }
  commitLocal({ terms, journal: withJournal(state.journal, events.reverse()) });
  await reloadMembers();
}

export async function deleteMember(memberId) {
  const old = findMember(state, memberId);
  if (!old) return;
  await supprimerMembre(memberId);
  const events = [makeEvent("deleted", old, { levelKey: old.levelKey })];
  let terms = state.terms;
  const ended = autoEndTerm(terms, old, "removed");
  if (ended) {
    terms = ended.terms;
    events.push(ended.event);
  }
  commitLocal({ terms, journal: withJournal(state.journal, events.reverse()) });
  await reloadMembers();
}

// Inscrit une ligne dans le journal d'un membre pour une action qui ne change pas
// sa fiche (le Score de Priorité DBC : note du parrain, urgence, classement).
// "by" : qui l'a faite (par défaut l'administration).
export function logMemberEvent(memberId, type, data = {}, by) {
  const member = findMember(state, memberId);
  if (!member) return;
  const event = makeEvent(type, member, data);
  if (by) event.by = by;
  commitLocal({ journal: withJournal(state.journal, [event]) });
}

// "data" : { title, customTitle, scope, startedAt, note }
export function appointLeader(memberId, data) {
  const member = findMember(state, memberId);
  if (!member || activeTermOf(state, memberId)) return;
  counter += 1;
  const term = {
    id: `t-${Date.now()}-${counter}`,
    memberId,
    title: data.title,
    customTitle: data.title === "other" ? (data.customTitle ?? "").trim() : "",
    scope: (data.scope ?? "").trim(),
    startedAt: data.startedAt || todayDate(),
    note: (data.note ?? "").trim(),
    endedAt: null,
    endReason: null,
    endComment: "",
  };
  commitLocal({
    terms: [...state.terms, term],
    journal: withJournal(state.journal, [
      makeEvent("leaderAppointed", member, {
        title: term.title, customTitle: term.customTitle, scope: term.scope, note: term.note,
      }),
    ]),
  });
}

export function updateLeader(termId, data) {
  const term = state.terms.find((item) => item.id === termId);
  const member = term && findMember(state, term.memberId);
  if (!term || !member || term.endedAt) return;
  const patch = {
    title: data.title,
    customTitle: data.title === "other" ? (data.customTitle ?? "").trim() : "",
    scope: (data.scope ?? "").trim(),
    startedAt: data.startedAt || term.startedAt,
    note: (data.note ?? "").trim(),
  };
  commitLocal({
    terms: state.terms.map((item) => (item.id === termId ? { ...item, ...patch } : item)),
    journal: withJournal(state.journal, [
      makeEvent("leaderUpdated", member, {
        title: patch.title, customTitle: patch.customTitle, scope: patch.scope,
        before: { title: term.title, customTitle: term.customTitle, scope: term.scope },
      }),
    ]),
  });
}

// "data" : { reason, comment, endedAt }
export function dismissLeader(termId, data) {
  const term = state.terms.find((item) => item.id === termId);
  const member = term && findMember(state, term.memberId);
  if (!term || !member || term.endedAt) return;
  const endedAt = data.endedAt || todayDate();
  commitLocal({
    terms: state.terms.map((item) =>
      item.id === termId
        ? { ...item, endedAt, endReason: data.reason, endComment: (data.comment ?? "").trim() }
        : item,
    ),
    journal: withJournal(state.journal, [
      makeEvent("leaderDismissed", member, {
        title: term.title, customTitle: term.customTitle, scope: term.scope,
        reason: data.reason, comment: (data.comment ?? "").trim(),
      }),
    ]),
  });
}
