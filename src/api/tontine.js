// Local Imports
import { httpClient } from "./httpClient";

// ----------------------------------------------------------------------
// Tontine par vagues (module 4) : une vague = 11 membres max d'un même
// niveau ; le 1er mois de chaque membre va à DBC, puis la cagnotte part au
// plus ancien de la vague dès que la caisse la couvre. Un membre peut cotiser
// à plusieurs niveaux (jamais au-dessus de son niveau d'adhésion), avec une
// vague active par niveau.

// GET /tontine/ma-tontine?levelCode= — ma vague à ce niveau : membres et
// leur suivi, calendrier des bouffes (réel puis projeté), mon prochain
// paiement, mes vagues terminées.
export async function getMyTontine(levelCode) {
  const { data } = await httpClient.get("/tontine/ma-tontine", { params: { levelCode } });
  return data;
}

// POST /tontine/rejoindre — entre dans la vague la plus récente du niveau (et
// initie la 1re cotisation, pour DBC), ou s'inscrit sur la liste d'attente.
export async function joinWave({ levelCode, waitForNextWave = false }) {
  const { data } = await httpClient.post("/tontine/rejoindre", { levelCode, waitForNextWave });
  return data;
}

// POST /tontine/cotisations?levelCode= — initie le paiement Mobile Money de ma
// prochaine cotisation à ce niveau (cotisation + frais de retrait). La
// confirmation arrive par le fournisseur de paiement.
export async function payContribution(levelCode) {
  const { data } = await httpClient.post("/tontine/cotisations", null, { params: { levelCode } });
  return data;
}

// GET /tontine/frais-retrait — public : cotisation et frais par niveau.
export async function getWithdrawalFees() {
  const { data } = await httpClient.get("/tontine/frais-retrait");
  return data;
}

// ---------------------------------------------------------------------------
// Score de Priorité DBC (ordre de passage d'une vague).

// GET /tontine/ma-tontine/classement?levelCode= — le classement de ma vague à
// ce niveau : rang et score de chacun (le mien détaillé par critère), s'il est
// publié, ma dernière urgence déclarée et où en est la note de mon parrain.
// 404 si je ne suis dans aucune vague en cours à ce niveau.
export async function getMyRanking(levelCode) {
  const { data } = await httpClient.get("/tontine/ma-tontine/classement", { params: { levelCode } });
  return data;
}

// POST /tontine/urgences — déclare une urgence documentée (critère 1), avant la
// publication du classement. "proofUrl" : justificatif déjà téléversé (POST /fichiers).
export async function declareUrgency({ levelCode, type, description, proofUrl }) {
  const { data } = await httpClient.post("/tontine/urgences", { levelCode, type, description, proofUrl });
  return data;
}

// GET /tontine/notes-parrain — les filleuls que je dois noter en tant que
// mentor-parrain (critère 5), les plus récents d'abord.
export async function getMyRatingRequests() {
  const { data } = await httpClient.get("/tontine/notes-parrain");
  return data;
}

// POST /tontine/notes-parrain/:id — note mon filleul de 0 à 10 sur quatre
// qualités : { reliability, commitment, teamwork, integrity }.
export async function rateGodchild(id, ratings) {
  const { data } = await httpClient.post(`/tontine/notes-parrain/${id}`, ratings);
  return data;
}

// ---------------------------------------------------------------------------
// Administration des vagues (jeton d'un compte administrateur).

// GET /tontine/vagues?levelCode= — toutes les vagues, les plus récentes d'abord.
export async function listWaves(levelCode) {
  const { data } = await httpClient.get("/tontine/vagues", { params: { levelCode } });
  return data;
}

// GET /tontine/vagues/:id — tableau de bord d'une vague : membres (paiements,
// retards, cagnotte reçue), tours, caisse et calendrier des cagnottes.
export async function getWaveDashboard(id) {
  const { data } = await httpClient.get(`/tontine/vagues/${id}`);
  return data;
}

// GET /tontine/liste-attente?levelCode= — membres qui attendent une prochaine vague.
export async function getWaitingList(levelCode) {
  const { data } = await httpClient.get("/tontine/liste-attente", { params: { levelCode } });
  return data;
}

// POST /tontine/vagues — ouvre une nouvelle vague pour un niveau ; la liste
// d'attente du niveau y est affectée d'office.
export async function createWave({ levelCode, responsibleMemberId }) {
  const { data } = await httpClient.post("/tontine/vagues", { levelCode, responsibleMemberId });
  return data;
}

// --- Classement d'une vague (administration) ---

// GET /tontine/vagues/:id/classement — score détaillé de chaque membre.
export async function getWaveRanking(waveId) {
  const { data } = await httpClient.get(`/tontine/vagues/${waveId}/classement`);
  return data;
}

// POST /tontine/vagues/:id/classement/publier — une seule fois : le classement
// est ensuite figé pour tout le cycle (égalités tirées au sort par le serveur).
export async function publishWaveRanking(waveId) {
  const { data } = await httpClient.post(`/tontine/vagues/${waveId}/classement/publier`);
  return data;
}

// PUT /tontine/vagues/:id/parrain — le mentor-parrain du groupe (avant-dernier).
export async function setWaveSponsor(waveId, memberId) {
  const { data } = await httpClient.put(`/tontine/vagues/${waveId}/parrain`, { memberId: memberId || null });
  return data;
}

// PUT /tontine/vagues/:id/responsable — le responsable (Community Manager), dernier.
export async function setWaveResponsible(waveId, memberId) {
  const { data } = await httpClient.put(`/tontine/vagues/${waveId}/responsable`, { memberId: memberId || null });
  return data;
}

// Urgences, vetos et échanges en attente d'une décision de l'administration.
export async function listPendingUrgencies() {
  const { data } = await httpClient.get("/tontine/urgences");
  return data;
}
export async function decideUrgency(id, status) {
  const { data } = await httpClient.post(`/tontine/urgences/${id}/decision`, { status });
  return data;
}
export async function listPendingVetoes() {
  const { data } = await httpClient.get("/tontine/vetos");
  return data;
}
export async function decideVeto(id, status) {
  const { data } = await httpClient.post(`/tontine/vetos/${id}/decision`, { status });
  return data;
}
export async function listSwapsToValidate() {
  const { data } = await httpClient.get("/tontine/echanges");
  return data;
}
export async function decideSwap(id, approve) {
  const { data } = await httpClient.post(`/tontine/echanges/${id}/decision`, { approve });
  return data;
}

// POST /tontine/tours/:id/verser — signe la remise d'une cagnotte : il faut
// la signature de DEUX administrateurs différents pour qu'elle soit versée.
export async function signPayout(roundId) {
  const { data } = await httpClient.post(`/tontine/tours/${roundId}/verser`);
  return data;
}

// GET /tontine/relances — le journal de l'escalade des retards, tenu par le
// serveur (il vérifie les retards toutes les 6 heures).
export async function getRemindersLog() {
  const { data } = await httpClient.get("/tontine/relances");
  return data;
}
