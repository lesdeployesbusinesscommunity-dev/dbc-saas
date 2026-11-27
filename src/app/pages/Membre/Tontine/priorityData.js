// Import Dependencies
import { useCallback, useEffect, useState } from "react";

// Local Imports
import { getMyRanking, getMyRatingRequests } from "api/tontine";
import { LEVEL_CODE_BY_KEY } from "utils/levelCodes";

// ----------------------------------------------------------------------
// Le Score de Priorité DBC tel que le SERVEUR le calcule (voir
// backend : GET /tontine/ma-tontine/classement) — c'est lui qui fait foi,
// l'écran ne recalcule rien.

// Points de chaque critère -> la ligne des tableaux de la feuille de route
// (voir Admin/Tontine/priorityScore.js), pour afficher son libellé.
const ROW_BY_POINTS = {
  urgency: { 30: "productive", 25: "debt", 20: "opportunity", 15: "social", 5: "planned", 0: "none" },
  regularity: { 25: "zero", 20: "one", 15: "two", 10: "three", 5: "many", 0: "active" },
  coins: { 20: "c1000", 15: "c500", 10: "c200", 5: "c50", 0: "c0" },
  level: { 15: "high", 10: "mid", 5: "low", 0: "probation" },
};

// "scoreDetail" du serveur -> { [critère]: { points, key } } comme l'écran les lit.
export function partsFromDetail(detail, sponsorRating) {
  const row = (criterion, points) => ROW_BY_POINTS[criterion][points] ?? null;
  // "sponsorRating" absent (vue admin) : on déduit la ligne des points (3 = défaut).
  const rated = sponsorRating === undefined ? detail.recommendation !== 3 : sponsorRating?.status === "rated";
  const recommendationKey = detail.recommendation < 0 ? "veto" : rated ? "rated" : "default";
  return {
    urgency: { points: detail.urgency, key: row("urgency", detail.urgency), empty: detail.urgency === 0 },
    regularity: { points: detail.regularity, key: row("regularity", detail.regularity) },
    coins: { points: detail.coins, key: row("coins", detail.coins) },
    level: { points: detail.level, key: row("level", detail.level) },
    recommendation: { points: detail.recommendation, key: recommendationKey },
  };
}

// Statut d'une urgence côté serveur -> celui de l'écran.
export const URGENCY_STATUS = { soumise: "pending", validee: "validated", rejetee: "rejected" };

// Catégories de l'écran <-> types d'urgence du serveur (mêmes points).
export const URGENCY_TYPE_BY_KEY = {
  productive: "investissement_productif",
  debt: "dette_urgente",
  opportunity: "opportunite_datee",
  social: "besoin_non_productif",
  planned: "besoin_futur",
};
export const URGENCY_KEY_BY_TYPE = Object.fromEntries(
  Object.entries(URGENCY_TYPE_BY_KEY).map(([key, type]) => [type, key]),
);

// Petit chargement réutilisable : { status, data, reload }. status :
// "loading" | "ready" | "none" (404 : rien à ce niveau) | "error".
function useRemote(load, deps) {
  const [state, setState] = useState({ status: "loading", data: null });
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let alive = true;
    load()
      .then((data) => alive && setState({ status: "ready", data }))
      .catch((error) => alive && setState({ status: error?.status === 404 ? "none" : "error", data: null }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);
  const reload = useCallback(() => setVersion((value) => value + 1), []);
  return { ...state, reload };
}

// Le classement de ma vague au niveau consulté.
export function useMyPriority(levelKey) {
  return useRemote(() => getMyRanking(LEVEL_CODE_BY_KEY[levelKey] ?? levelKey), [levelKey]);
}

// Les filleuls que je dois noter en tant que mentor-parrain.
export function useMyRatingRequests() {
  return useRemote(() => getMyRatingRequests(), []);
}
