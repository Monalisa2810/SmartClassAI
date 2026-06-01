/* ============================================================
   data.js — Static mock data: students, questions, sessions
   ============================================================ */

export const STUDENTS = [
    { id: 's01', name: 'Mariam Al-Saeedi', att: 95, score: 88, avgTime: 12, sessions: [88, 91, 85, 92, 88], topics: { Surfaces: 90, Cusps: 85, Anatomy: 92, Structure: 88 } },
    { id: 's02', name: 'Ali Hassan', att: 88, score: 74, avgTime: 15, sessions: [70, 74, 72, 74, 74], topics: { Surfaces: 78, Cusps: 65, Anatomy: 80, Structure: 70 } },
    { id: 's03', name: 'Fatima Noor', att: 72, score: 55, avgTime: 22, sessions: [60, 55, 52, 58, 55], topics: { Surfaces: 60, Cusps: 40, Anatomy: 65, Structure: 55 } },
    { id: 's04', name: 'Khalid Rashid', att: 65, score: 41, avgTime: 28, sessions: [45, 40, 38, 44, 41], topics: { Surfaces: 50, Cusps: 25, Anatomy: 48, Structure: 38 } },
    { id: 's05', name: 'Sara Ahmed', att: 91, score: 82, avgTime: 13, sessions: [80, 82, 78, 85, 82], topics: { Surfaces: 88, Cusps: 75, Anatomy: 85, Structure: 80 } },
    { id: 's06', name: 'Yusuf Al-Balushi', att: 58, score: 38, avgTime: 31, sessions: [42, 38, 35, 40, 38], topics: { Surfaces: 42, Cusps: 20, Anatomy: 45, Structure: 35 } },
    { id: 's07', name: 'Nadia Salim', att: 83, score: 69, avgTime: 18, sessions: [65, 68, 70, 71, 69], topics: { Surfaces: 72, Cusps: 60, Anatomy: 75, Structure: 68 } },
    { id: 's08', name: 'Omar Farooq', att: 61, score: 45, avgTime: 26, sessions: [48, 44, 42, 47, 45], topics: { Surfaces: 50, Cusps: 30, Anatomy: 55, Structure: 42 } },
    { id: 's09', name: 'Hana Qassim', att: 97, score: 91, avgTime: 10, sessions: [88, 90, 93, 91, 91], topics: { Surfaces: 95, Cusps: 88, Anatomy: 95, Structure: 90 } },
    { id: 's10', name: 'Tariq Mansoor', att: 79, score: 63, avgTime: 20, sessions: [60, 62, 65, 63, 63], topics: { Surfaces: 68, Cusps: 50, Anatomy: 70, Structure: 62 } },
];

export const QUESTIONS = [
    {
        id: 'q1',
        topic: 'Surfaces',
        difficulty: 'easy',
        text: 'Which surface of a tooth faces the cheek?',
        options: ['Lingual', 'Buccal', 'Mesial', 'Distal'],
        answer: 1,
        explanation: 'The buccal surface faces the cheek (bucca = cheek in Latin).'
    },
    {
        id: 'q2',
        topic: 'Cusps',
        difficulty: 'medium',
        text: 'The cusp of Carabelli is found on which tooth?',
        options: ['Upper first premolar', 'Upper first molar', 'Lower first molar', 'Lower canine'],
        answer: 1,
        explanation: 'The fifth cusp (cusp of Carabelli) is a supplemental cusp on the mesiopalatal cusp of upper first molars.'
    }
];

export const SESSION_INFO = {
    module: 'Oral Biology',
    year: 'BDS Year 2',
    topic: 'Tooth Morphology',
    date: '31 May 2026',
    enrolled: 42,
    present: 34,
};

export const SCORE_TREND = {
    labels: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8'],
    data: [62, 67, 65, 71, 69, 74, 70, 68],
};

export const TOPIC_PERFORMANCE = {
    labels: ['Surfaces', 'Cusps', 'Anatomy', 'Structure', 'Pulp', 'Enamel'],
    data: [82, 54, 71, 63, 45, 79],
};

// Added missing mocks for Analytics and Student Dashboard
export const DEMO_STUDENT_TOPICS = {
    'demo-s1': { 'Machine Learning': 85, 'Algorithms': 60, 'Data Structures': 92, 'Databases': 40 }
};

export const DEMO_TOPIC_PERFORMANCE = {
    labels: ['Machine Learning', 'Algorithms', 'Data Structures', 'Databases'],
    data: [85, 60, 92, 40]
};

export const BADGE_DEFINITIONS = {
    'first_quiz': { name: 'First Quiz', icon: '🎯', desc: 'Completed your first quiz' },
    'perfect_score': { name: 'Perfect Score', icon: '⭐', desc: 'Scored 100% on a quiz' },
    'streak_3': { name: '3 Day Streak', icon: '🔥', desc: 'Attended 3 sessions in a row' }
};