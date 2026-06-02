// js/firebase/firestore.js
import {
    collection, doc, getDoc, getDocs, setDoc, updateDoc, addDoc,
    query, where, orderBy, limit, onSnapshot, deleteDoc, writeBatch,
    serverTimestamp, Timestamp
} from "firebase/firestore";
import { db } from "./firebaseConfig.js";

// ── Collections ───────────────────────────────────────────
const COLLECTIONS = {
    USERS: 'users',
    CLASSES: 'classes',
    ENROLLMENTS: 'enrollments',
    SESSIONS: 'sessions',
    VIDEO_SESSIONS: 'video_sessions',
    QR_SESSIONS: 'qr_sessions',
    QUIZZES: 'quizzes',
    ATTEMPTS: 'attempts',
    ATTENDANCE: 'attendance',
    NOTIFICATIONS: 'notifications',
    ASSIGNMENTS: 'assignments',
    SUBMISSIONS: 'submissions'
};

// ══════════════════════════════════════════════════════════
//  USERS
// ══════════════════════════════════════════════════════════
export async function createOrUpdateUser(uid, data) {
    await setDoc(doc(db, COLLECTIONS.USERS, uid), data, { merge: true });
}

export async function getUser(uid) {
    const snap = await getDoc(doc(db, COLLECTIONS.USERS, uid));
    return snap.exists() ? { uid: snap.id, ...snap.data() } : null;
}

export async function getAllStudents() {
    const q = query(collection(db, COLLECTIONS.USERS), where('role', '==', 'student'));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ uid: d.id, ...d.data() }));
}

export async function getAllUsers() {
    const snap = await getDocs(collection(db, COLLECTIONS.USERS));
    return snap.docs.map(d => ({ uid: d.id, ...d.data() }));
}

export async function updateUserPoints(uid, points) {
    await updateDoc(doc(db, COLLECTIONS.USERS, uid), { points });
}

export async function deleteUser(uid) {
    await deleteDoc(doc(db, COLLECTIONS.USERS, uid));
}

export async function updateUserBadges(uid, badges) {
    await updateDoc(doc(db, COLLECTIONS.USERS, uid), { badges });
}

// ══════════════════════════════════════════════════════════
//  CLASSES & ENROLLMENTS
// ══════════════════════════════════════════════════════════
export async function updateUserRisk(uid, riskScore) {
    await updateDoc(doc(db, COLLECTIONS.USERS, uid), { riskScore });
}

export async function createClass(classData) {
    const ref = await addDoc(collection(db, COLLECTIONS.CLASSES), {
        ...classData,
        createdAt: Date.now()
    });
    return ref.id;
}

export async function getTeacherClasses(teacherId) {
    const q = query(
        collection(db, COLLECTIONS.CLASSES),
        where('teacherId', '==', teacherId)
    );
    const snap = await getDocs(q);
    const classes = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return classes.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function getClass(classId) {
    const snap = await getDoc(doc(db, COLLECTIONS.CLASSES, classId));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function deleteClass(classId) {
    await deleteDoc(doc(db, COLLECTIONS.CLASSES, classId));
}

// Enrollments
export async function createEnrollment(data) {
    // data: { classId, className, studentEmail, teacherId, status: 'pending' }
    const ref = await addDoc(collection(db, COLLECTIONS.ENROLLMENTS), {
        ...data,
        createdAt: Date.now()
    });
    return ref.id;
}

export async function getStudentEnrollmentsByEmail(email) {
    const q = query(
        collection(db, COLLECTIONS.ENROLLMENTS),
        where('studentEmail', '==', email)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function updateEnrollmentStatus(enrollmentId, status, studentId = null) {
    const updateData = { status };
    if (studentId) updateData.studentId = studentId;
    await updateDoc(doc(db, COLLECTIONS.ENROLLMENTS, enrollmentId), updateData);
}

export async function getTeacherEnrollments(teacherId) {
    const q = query(
        collection(db, COLLECTIONS.ENROLLMENTS),
        where('teacherId', '==', teacherId)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

// ══════════════════════════════════════════════════════════
//  SESSIONS (Attendance)
// ══════════════════════════════════════════════════════════
export async function createSession(sessionData) {
    const ref = await addDoc(collection(db, COLLECTIONS.SESSIONS), {
        ...sessionData,
        createdAt: Date.now(),
        active: true
    });
    return ref.id;
}

export async function getSession(sessionId) {
    const snap = await getDoc(doc(db, COLLECTIONS.SESSIONS, sessionId));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function getTeacherSessions(teacherId) {
    const q = query(
        collection(db, COLLECTIONS.SESSIONS),
        where('teacherId', '==', teacherId)
    );
    const snap = await getDocs(q);
    const sessions = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return sessions.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 50);
}

export async function endSession(sessionId) {
    await updateDoc(doc(db, COLLECTIONS.SESSIONS, sessionId), { active: false });
}

// ══════════════════════════════════════════════════════════
//  VIDEO SESSIONS
// ══════════════════════════════════════════════════════════
export async function createVideoSession(data) {
    // data: { classId, className, teacherId, meetingId }
    const ref = await addDoc(collection(db, COLLECTIONS.VIDEO_SESSIONS), {
        ...data,
        createdAt: Date.now(),
        active: true
    });
    return ref.id;
}

export async function endVideoSession(sessionId) {
    await updateDoc(doc(db, COLLECTIONS.VIDEO_SESSIONS, sessionId), { active: false });
}

export async function createQRSession(data) {
    const ref = await addDoc(collection(db, COLLECTIONS.QR_SESSIONS), {
        ...data,
        active: true,
        createdAt: serverTimestamp()
    });
    return ref.id;
}

export async function endQRSession(sessionId) {
    await updateDoc(doc(db, COLLECTIONS.QR_SESSIONS, sessionId), { active: false });
}

// ══════════════════════════════════════════════════════════
//  ATTENDANCE
// ══════════════════════════════════════════════════════════
export async function markAttendance(data) {
    const ref = await addDoc(collection(db, COLLECTIONS.ATTENDANCE), {
        ...data,
        timestamp: Date.now()
    });
    return ref.id;
}

export async function getSessionAttendance(sessionId) {
    const q = query(
        collection(db, COLLECTIONS.ATTENDANCE),
        where('sessionId', '==', sessionId)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function getStudentAttendance(studentId) {
    const q = query(
        collection(db, COLLECTIONS.ATTENDANCE),
        where('studentId', '==', studentId)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function getAllAttendanceLogs() {
    const q = query(collection(db, COLLECTIONS.ATTENDANCE));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

// ══════════════════════════════════════════════════════════
//  QUIZZES
// ══════════════════════════════════════════════════════════
export async function createQuiz(quizData) {
    const ref = await addDoc(collection(db, COLLECTIONS.QUIZZES), {
        ...quizData,
        createdAt: Date.now()
    });
    return ref.id;
}

export async function getQuiz(quizId) {
    const snap = await getDoc(doc(db, COLLECTIONS.QUIZZES, quizId));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function getTeacherQuizzes(teacherId) {
    const q = query(
        collection(db, COLLECTIONS.QUIZZES),
        where('teacherId', '==', teacherId)
    );
    const snap = await getDocs(q);
    const quizzes = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return quizzes.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 50);
}

export async function getLiveQuizzes() {
    const q = query(
        collection(db, COLLECTIONS.QUIZZES),
        where('isLive', '==', true)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function updateQuiz(quizId, data) {
    await updateDoc(doc(db, COLLECTIONS.QUIZZES, quizId), data);
}

// ══════════════════════════════════════════════════════════
//  ATTEMPTS
// ══════════════════════════════════════════════════════════
export async function saveAttempt(attemptData) {
    const ref = await addDoc(collection(db, COLLECTIONS.ATTEMPTS), {
        ...attemptData,
        createdAt: Date.now()
    });
    return ref.id;
}

export async function getStudentAttempts(studentId) {
    const q = query(
        collection(db, COLLECTIONS.ATTEMPTS),
        where('studentId', '==', studentId)
    );
    const snap = await getDocs(q);
    const attempts = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return attempts.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function getQuizAttempts(quizId) {
    const q = query(
        collection(db, COLLECTIONS.ATTEMPTS),
        where('quizId', '==', quizId)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

// ══════════════════════════════════════════════════════════
//  NOTIFICATIONS
// ══════════════════════════════════════════════════════════
export async function addNotification(data) {
    const ref = await addDoc(collection(db, COLLECTIONS.NOTIFICATIONS), {
        ...data,
        read: false,
        createdAt: Date.now()
    });
    return ref.id;
}

export async function getUserNotifications(userId) {
    const q = query(
        collection(db, COLLECTIONS.NOTIFICATIONS),
        where('userId', '==', userId)
    );
    const snap = await getDocs(q);
    const notifs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return notifs.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 20);
}

export async function markNotificationRead(notifId) {
    await updateDoc(doc(db, COLLECTIONS.NOTIFICATIONS, notifId), { read: true });
}

// ══════════════════════════════════════════════════════════
//  REAL-TIME LISTENERS
// ══════════════════════════════════════════════════════════
export function onQuizUpdate(quizId, callback) {
    return onSnapshot(doc(db, COLLECTIONS.QUIZZES, quizId), (snap) => {
        if (snap.exists()) {
            callback({ id: snap.id, ...snap.data() });
        }
    });
}

export function onSessionAttendanceUpdate(sessionId, callback) {
    const q = query(
        collection(db, COLLECTIONS.ATTENDANCE),
        where('sessionId', '==', sessionId)
    );
    return onSnapshot(q, (snap) => {
        const records = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        callback(records);
    });
}

export function onNotificationsUpdate(userId, callback) {
    const q = query(
        collection(db, COLLECTIONS.NOTIFICATIONS),
        where('userId', '==', userId)
    );
    return onSnapshot(q, (snap) => {
        const notifs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        notifs.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        callback(notifs.slice(0, 20));
    });
}

export function onActiveVideoSessions(classIds, callback) {
    if (!classIds || classIds.length === 0) return () => {};
    // Firestore 'in' query supports up to 10 items. For demo, we assume < 10 classes.
    const chunks = classIds.slice(0, 10); 
    const q = query(
        collection(db, COLLECTIONS.VIDEO_SESSIONS),
        where('classId', 'in', chunks),
        where('active', '==', true)
    );
    return onSnapshot(q, (snap) => {
        const sessions = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        callback(sessions);
    });
}

export function onActiveQRSessions(classIds, callback) {
    if (!classIds || classIds.length === 0) return () => {};
    const chunks = classIds.slice(0, 10); 
    const q = query(
        collection(db, COLLECTIONS.QR_SESSIONS),
        where('classId', 'in', chunks),
        where('active', '==', true)
    );
    return onSnapshot(q, (snap) => {
        const sessions = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        callback(sessions);
    });
}

export function onLiveQuizzes(classIds, callback) {
    if (!classIds || classIds.length === 0) return () => {};
    const chunks = classIds.slice(0, 10);
    const q = query(
        collection(db, COLLECTIONS.QUIZZES),
        where('isLive', '==', true),
        where('classId', 'in', chunks)
    );
    return onSnapshot(q, (snap) => {
        const quizzes = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        callback(quizzes);
    });
}

// ══════════════════════════════════════════════════════════
//  ASSIGNMENTS
// ══════════════════════════════════════════════════════════

export async function createAssignment(data) {
    data.createdAt = Date.now();
    const docRef = await addDoc(collection(db, COLLECTIONS.ASSIGNMENTS), data);
    return docRef.id;
}

export async function getTeacherAssignments(teacherId) {
    const q = query(
        collection(db, COLLECTIONS.ASSIGNMENTS),
        where('teacherId', '==', teacherId)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a,b) => b.createdAt - a.createdAt);
}

export async function getAssignmentsByClasses(classIds) {
    if (!classIds || classIds.length === 0) return [];
    // Firestore 'in' queries are limited to 10
    const chunks = classIds.slice(0, 10);
    const q = query(
        collection(db, COLLECTIONS.ASSIGNMENTS),
        where('classId', 'in', chunks)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a,b) => b.createdAt - a.createdAt);
}

export async function submitAssignmentSolution(data) {
    data.submittedAt = Date.now();
    const docRef = await addDoc(collection(db, COLLECTIONS.SUBMISSIONS), data);
    return docRef.id;
}

export async function getAssignmentSubmissions(assignmentId) {
    const q = query(
        collection(db, COLLECTIONS.SUBMISSIONS),
        where('assignmentId', '==', assignmentId)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a,b) => b.submittedAt - a.submittedAt);
}
