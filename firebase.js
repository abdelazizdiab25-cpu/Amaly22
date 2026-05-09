/* ============================================================
 AMALY — firebase.js
 Firebase Config + Auth + Firestore
 ============================================================ */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
 getAuth,
 signInWithPopup,
 GoogleAuthProvider,
 onAuthStateChanged,
 signOut
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
 getFirestore,
 doc,
 setDoc,
 getDoc,
 collection,
 addDoc,
 serverTimestamp,
 query,
 where,
 orderBy,
 getDocs
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

/* ========== CONFIG ========== */
const firebaseConfig = {
 apiKey: "AIzaSyBsH5oWK7eDCPg5bHyyEZRaCVWfWlpK9A0",
 authDomain: "amaly-48b98.firebaseapp.com",
 databaseURL: "https://amaly-48b98-default-rtdb.firebaseio.com",
 projectId: "amaly-48b98",
 storageBucket: "amaly-48b98.firebasestorage.app",
 messagingSenderId: "1010580509169",
 appId: "1:1010580509169:web:4430f4f64cecabf817b450"
};

/* ========== INIT ========== */
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

/* ========== FIRESTORE HELPERS ========== */

/** حفظ أو تحديث بيانات المستخدم */
async function saveUser(uid, userData) {
 await setDoc(doc(db, "users", uid), {
  ...userData,
  updatedAt: serverTimestamp()
 }, { merge: true });
}

/** جلب بيانات المستخدم */
async function getUser(uid) {
 try {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? snap.data() : null;
 } catch (e) {
  console.warn("amaly: getUser failed", e);
  return null;
 }
}

/** حفظ الفيدباك في Firestore */
async function saveFeedbackToFirestore(uid, feedbackData) {
 try {
  await addDoc(collection(db, "feedback"), {
   uid: uid || "anonymous",
   ...feedbackData,
   createdAt: serverTimestamp()
  });
 } catch (e) {
  console.warn("amaly: saveFeedback failed", e);
 }
}

/** حفظ نتيجة اختبار */
async function saveQuizResult(uid, quizData) {
 try {
  await addDoc(collection(db, "quiz_results"), {
   uid,
   ...quizData,
   createdAt: serverTimestamp()
  });
 } catch (e) {
  console.warn("amaly: saveQuizResult failed", e);
 }
}

/** تسجيل الدخول بجوجل */
async function firebaseGoogleLogin() {
 const result = await signInWithPopup(auth, googleProvider);
 return result.user;
}

/** تسجيل الخروج */
async function firebaseLogout() {
 await signOut(auth);
}

/* ========== تصدير window.FB عشان script.js يشوفه ========== */
window.FB = {
 auth,
 db,
 saveUser,
 getUser,
 saveFeedbackToFirestore,
 saveQuizResult,
 firebaseGoogleLogin,
 firebaseLogout,
};

/* ========== مراقبة حالة الدخول ========== */
onAuthStateChanged(auth, async (user) => {
 if (user) {
  window.FB.currentUser = user;
  console.log("amaly: مستخدم موجود →", user.uid);

  /* لو مفيش بيانات في localStorage نجيبها من Firestore */
  try {
   const stored = JSON.parse(localStorage.getItem("amaly_user") || "{}");
   if (!stored.name) {
    const dbUser = await getUser(user.uid);
    if (dbUser) {
     localStorage.setItem("amaly_user", JSON.stringify(dbUser));
    }
   }
  } catch (e) {}

 } else {
  window.FB.currentUser = null;
  console.log("amaly: لا يوجد مستخدم");
 }
});
