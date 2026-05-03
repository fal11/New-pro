/**
 * Multi-tenant cafe context (shared by customer app, cashier, owner).
 * Resolve ?cafe= from URL, then localStorage, then default "default".
 */
(function (global) {
  const DEFAULT_CAFE_ID = "default";
  const STORAGE_KEY = "active_cafe_id";

  function getResolvedCafeId() {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("cafe");
    if (q && String(q).trim()) {
      const id = String(q).trim();
      try {
        localStorage.setItem(STORAGE_KEY, id);
      } catch (e) {}
      return id;
    }
    try {
      const s = localStorage.getItem(STORAGE_KEY);
      if (s && String(s).trim()) return String(s).trim();
    } catch (e) {}
    return DEFAULT_CAFE_ID;
  }

  /**
   * If cafes/{cafeId} is missing → allow (legacy single-tenant).
   * If active === false or expiresAt in the past → block.
   */
  async function checkCafeSubscription(db, cafeId) {
    if (!db || !cafeId) return { ok: true };
    try {
      const snap = await db.collection("cafes").doc(cafeId).get();
      if (!snap.exists) return { ok: true };
      const d = snap.data() || {};
      if (d.active === false) return { ok: false, message: "تم تعطيل هذا الكوفي." };
      const exp = d.expiresAt && d.expiresAt.toDate ? d.expiresAt.toDate() : (d.expiresAt ? new Date(d.expiresAt) : null);
      if (exp && !Number.isNaN(exp.getTime()) && exp.getTime() < Date.now()) {
        return { ok: false, message: "انتهى الاشتراك" };
      }
      return { ok: true };
    } catch (e) {
      console.error("checkCafeSubscription", e);
      return { ok: true };
    }
  }

  global.DEFAULT_CAFE_ID = DEFAULT_CAFE_ID;
  global.getResolvedCafeId = getResolvedCafeId;
  global.checkCafeSubscription = checkCafeSubscription;
})(typeof window !== "undefined" ? window : globalThis);
