/* ============================================================
 AMALY — auth.js
 تكامل Firebase مع باقي التطبيق
 ============================================================ */

function _waitForFB(cb, tries = 0) {
  if (window.FB) return cb();
  if (tries > 40) return console.warn("amaly: Firebase didn't load");
  setTimeout(() => _waitForFB(cb, tries + 1), 200);
}

_waitForFB(() => {

  /* ====================================================
   1. PATCH الفيدباك — يحفظ في Firestore كمان
  ==================================================== */
  const _origSaveFeedback = window._saveFeedback;

  window._saveFeedback = function(entry) {
    /* الحفظ المحلي الأصلي */
    if (typeof _origSaveFeedback === 'function') _origSaveFeedback(entry);

    /* الحفظ في Firestore دايماً حتى لو anonymous */
    const uid = window.FB.currentUser?.uid || null;
    window.FB.saveFeedbackToFirestore(uid, {
      stars: entry.stars || 0,
      type:  entry.type  || '',
      text:  entry.text  || '',
      lang:  typeof AMALY_LANG !== 'undefined' ? AMALY_LANG : 'ar',
    }).then(() => {
      console.log("amaly: feedback saved to Firestore OK");
    }).catch(e => console.warn("amaly: feedback Firestore failed", e));
  };

  /* ====================================================
   2. PATCH نتايج الكويز — يحفظ في Firestore كمان
  ==================================================== */
  const _origSaveHistory = window._saveToHistory;

  window._saveToHistory = function(data) {
    /* الحفظ المحلي الأصلي */
    if (typeof _origSaveHistory === 'function') _origSaveHistory(data);

    /* الحفظ في Firestore بس لو في user مسجّل */
    const uid = window.FB.currentUser?.uid || null;
    if (uid) {
      window.FB.saveQuizResult(uid, {
        type:   data.type   || 'unknown',
        result: data.result || '',
        sub:    data.sub    || '',
      }).then(() => {
        console.log("amaly: quiz result saved to Firestore OK");
      }).catch(e => console.warn("amaly: quiz result Firestore failed", e));
    }
  };

  /* ====================================================
   3. تسجيل الخروج — يمسح Firebase session كمان
  ==================================================== */
  const _origLogout = window.logout;

  window.logout = async function() {
    try {
      await window.FB.firebaseLogout();
      console.log("amaly: Firebase logout OK");
    } catch (e) {
      console.warn("amaly: Firebase logout failed", e);
    }
    if (typeof _origLogout === 'function') _origLogout();
  };

  console.log("amaly: auth.js ready — patches applied");
});
