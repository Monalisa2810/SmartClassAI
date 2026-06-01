// js/firebase/auth.js
import {
    GoogleAuthProvider,
    signInWithPopup,
    signOut,
    onAuthStateChanged
} from "firebase/auth";

import { auth } from "./firebaseConfig.js";
import { createOrUpdateUser, getUser } from "./firestore.js";

const ALLOWED_DOMAINS = ["vitstudent.ac.in", "vit.ac.in"];

const DOMAIN_ROLE_MAP = {
    "vitstudent.ac.in": "student",
    "vit.ac.in": "teacher"
};

const EMAIL_ROLE_EXCEPTIONS = {
    "dasmonalisa2810@gmail.com": "teacher",
    "mhpragya@gmail.com": "teacher",
    "monalisadas281005@gmail.com": "admin"
};

// ── Auth state listeners ──────────────────────────────────
const authListeners = new Set();

export function onAuthChange(callback) {
    authListeners.add(callback);
    return () => authListeners.delete(callback);
}

function notifyListeners(user) {
    authListeners.forEach(cb => cb(user));
}

// ── Initialize auth observer ──────────────────────────────
export function initAuth() {
    onAuthStateChanged(auth, async (firebaseUser) => {
        if (firebaseUser) {
            const email = firebaseUser.email;
            const domain = email.split("@")[1];

            const isException = Object.keys(EMAIL_ROLE_EXCEPTIONS).includes(email);

            if (!ALLOWED_DOMAINS.includes(domain) && !isException) {
                await signOut(auth);
                notifyListeners(null);
                return;
            }

            // Fetch or create user profile in Firestore
            let userProfile = await getUser(firebaseUser.uid);
            if (!userProfile) {
                const role = getRoleFromEmail(email);
                userProfile = {
                    uid: firebaseUser.uid,
                    email: email,
                    displayName: firebaseUser.displayName || "User",
                    photoURL: firebaseUser.photoURL || null,
                    role: role,
                    department: "",
                    points: 0,
                    badges: [],
                    riskScore: 0,
                    createdAt: Date.now()
                };
                await createOrUpdateUser(firebaseUser.uid, userProfile);
            }
            notifyListeners({ ...firebaseUser, ...userProfile });
        } else {
            notifyListeners(null);
        }
    });
}

// ── Login ──────────────────────────────────────────────────
export async function loginWithGoogle() {
    const provider = new GoogleAuthProvider();
    // Do not force the 'hd' custom parameter so gmail users can attempt to log in
    // We handle the rejection locally to allow for our exceptions

    try {
        const result = await signInWithPopup(auth, provider);
        const user = result.user;
        const email = user.email;
        const domain = email.split("@")[1];

        const isException = Object.keys(EMAIL_ROLE_EXCEPTIONS).includes(email);

        if (!ALLOWED_DOMAINS.includes(domain) && !isException) {
            await signOut(auth);
            throw new Error("Only VIT organization members can access this platform.");
        }

        return user;
    } catch (error) {
        if (error.code === 'auth/popup-closed-by-user') {
            return null;
        }
        throw error;
    }
}

// ── Logout ─────────────────────────────────────────────────
export async function logout() {
    await signOut(auth);
}

// ── Get current user ───────────────────────────────────────
export function getCurrentUser() {
    return auth.currentUser;
}

// ── Get role from email ────────────────────────────────────
export function getRoleFromEmail(email) {
    if (!email) return "student";
    if (Object.keys(EMAIL_ROLE_EXCEPTIONS).includes(email)) {
        return EMAIL_ROLE_EXCEPTIONS[email];
    }
    const domain = email.split("@")[1];
    return DOMAIN_ROLE_MAP[domain] || "student";
}