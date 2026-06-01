// js/analytics.js
// Learning Intelligence & Analytics

import { 
    getStudentAttempts, getStudentAttendance, getTeacherClasses, 
    getTeacherSessions, getSessionAttendance, getTeacherQuizzes, 
    getQuizAttempts 
} from './firebase/firestore.js';

export const AnalyticsEngine = (() => {

    /**
     * Calculate aggregate performance for a student by topic
     * Fetches from Firestore 'attempts'
     */
    async function getStudentTopicPerformance(studentId) {
        const attempts = await getStudentAttempts(studentId);
        
        // Group by topic
        const topicScores = {};
        const topicCounts = {};

        attempts.forEach(attempt => {
            if (!topicScores[attempt.topic]) {
                topicScores[attempt.topic] = 0;
                topicCounts[attempt.topic] = 0;
            }
            topicScores[attempt.topic] += attempt.score; // Assuming score is a percentage
            topicCounts[attempt.topic] += 1;
        });

        const topicAverages = {};
        for (const topic in topicScores) {
            topicAverages[topic] = Math.round(topicScores[topic] / topicCounts[topic]);
        }

        return topicAverages;
    }

    /**
     * Generate a personalized learning path based on weak topics
     */
    async function generateLearningPath(studentId) {
        const topics = await getStudentTopicPerformance(studentId);
        
        // Sort topics by lowest score first
        const sortedTopics = Object.entries(topics)
            .sort(([, scoreA], [, scoreB]) => scoreA - scoreB)
            .map(([topic, score]) => ({ topic, score }));

        // Identify weaknesses (score < 60)
        const weaknesses = sortedTopics.filter(t => t.score < 60);
        
        const path = [];
        
        // High priority - lowest scores
        weaknesses.slice(0, 2).forEach(w => {
            path.push({
                topic: w.topic,
                priority: 'high',
                score: w.score,
                action: `Review core concepts of ${w.topic}`
            });
        });

        // Medium priority - moderate scores (60-80)
        const moderate = sortedTopics.filter(t => t.score >= 60 && t.score < 80);
        moderate.slice(0, 2).forEach(m => {
            path.push({
                topic: m.topic,
                priority: 'medium',
                score: m.score,
                action: `Practice advanced problems in ${m.topic}`
            });
        });

        return path;
    }

    /**
     * Calculate At-Risk Score for a student
     */
    function calculateRiskScore(attendancePct, avgQuizScore, consistencyFactor = 100) {
        const attendanceRisk = Math.max(0, 100 - attendancePct);
        const scoreRisk = Math.max(0, 100 - avgQuizScore);
        const consistencyRisk = Math.max(0, 100 - consistencyFactor);

        const totalRisk = (attendanceRisk * 0.4) + (scoreRisk * 0.4) + (consistencyRisk * 0.2);
        
        return Math.round(totalRisk);
    }

    /**
     * Teacher: Get Class Topic Heatmap Data
     * Averages all attempts across all quizzes for a teacher
     */
    async function getClassHeatmapData(teacherId) {
        const quizzes = await getTeacherQuizzes(teacherId);
        
        const topicScores = {};
        const topicCounts = {};

        for (const quiz of quizzes) {
            const attempts = await getQuizAttempts(quiz.id);
            attempts.forEach(attempt => {
                if (!topicScores[attempt.topic]) {
                    topicScores[attempt.topic] = 0;
                    topicCounts[attempt.topic] = 0;
                }
                topicScores[attempt.topic] += attempt.score;
                topicCounts[attempt.topic] += 1;
            });
        }

        const topicAverages = {};
        for (const topic in topicScores) {
            topicAverages[topic] = Math.round(topicScores[topic] / topicCounts[topic]);
        }

        return topicAverages;
    }

    /**
     * Get Student Comprehensive Stats
     * Returns attendance %, average quiz score
     */
    async function getStudentStats(studentId) {
        const attempts = await getStudentAttempts(studentId);
        let avgQuizScore = 0;
        if (attempts.length > 0) {
            avgQuizScore = Math.round(attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length);
        }

        const attendanceRecords = await getStudentAttendance(studentId);
        // Approximation: if they have records, attendance is relative to how many total sessions exist?
        // For simplicity, we just use the number of records as an absolute or assume 85% default if no classes.
        // A real system would compute records / total_sessions_in_enrolled_classes
        let attendancePct = attendanceRecords.length > 0 ? Math.min(100, attendanceRecords.length * 10) : 0;
        
        // Base off demo if empty just so UI has something until they play
        if (attempts.length === 0 && attendanceRecords.length === 0) {
            attendancePct = 100;
            avgQuizScore = 100;
        }

        const riskScore = calculateRiskScore(attendancePct, avgQuizScore, 100);

        return { attendancePct, avgQuizScore, riskScore, attemptCount: attempts.length };
    }

    /**
     * Get Teacher Comprehensive Stats
     * Total students, avg attendance, avg quiz score across all their classes
     */
    async function getTeacherStats(teacherId) {
        // Average Attendance across all sessions
        const sessions = await getTeacherSessions(teacherId);
        let totalAttendees = 0;
        
        for (const session of sessions) {
            const records = await getSessionAttendance(session.id);
            totalAttendees += records.length;
        }
        
        // Assuming ~5 expected students per session for demo purposes to get a %
        let avgAttendance = sessions.length > 0 ? Math.min(100, Math.round((totalAttendees / (sessions.length * 5)) * 100)) : 0;
        
        // Average Quiz Score
        const quizzes = await getTeacherQuizzes(teacherId);
        let totalScore = 0;
        let totalAttempts = 0;

        for (const quiz of quizzes) {
            const attempts = await getQuizAttempts(quiz.id);
            attempts.forEach(a => {
                totalScore += a.score;
                totalAttempts++;
            });
        }

        let avgQuizScore = totalAttempts > 0 ? Math.round(totalScore / totalAttempts) : 0;

        return {
            totalSessions: sessions.length,
            totalQuizzes: quizzes.length,
            avgAttendance: avgAttendance || 85, // fallback if empty
            avgQuizScore: avgQuizScore || 78,
            totalStudents: 12 // mockup for demo
        };
    }

    return {
        getStudentTopicPerformance,
        generateLearningPath,
        calculateRiskScore,
        getClassHeatmapData,
        getStudentStats,
        getTeacherStats
    };
})();
