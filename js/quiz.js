// js/quiz.js
import { getQuiz, updateQuiz, saveAttempt, onQuizUpdate } from './firebase/firestore.js';
import { AdaptiveEngine } from './adaptive.js';
import { GamificationEngine } from './gamification.js';
import { generateId } from './utils.js';

export const QuizEngine = (() => {

    /**
     * Teacher: Start a quiz session
     */
    async function startLiveQuiz(quizId) {
        await updateQuiz(quizId, {
            isLive: true,
            startTime: Date.now()
        });
    }

    /**
     * Teacher: Stop a quiz session
     */
    async function stopLiveQuiz(quizId) {
        await updateQuiz(quizId, {
            isLive: false,
            endTime: Date.now()
        });
    }

    /**
     * Evaluate a single question's answer
     */
    function evaluateAnswer(question, selectedIndices) {
        if (!selectedIndices || selectedIndices.length === 0) return false;
        
        const correct = question.correctAnswers.sort();
        const selected = [...selectedIndices].sort();
        
        if (correct.length !== selected.length) return false;
        
        for (let i = 0; i < correct.length; i++) {
            if (correct[i] !== selected[i]) return false;
        }
        
        return true;
    }

    /**
     * Student: Submit quiz attempt
     */
    async function submitAttempt(studentId, quizId, answers, timeSpentArray) {
        const quiz = await getQuiz(quizId);
        if (!quiz) throw new Error("Quiz not found");

        let score = 0;
        let totalTime = 0;
        const results = [];

        quiz.questions.forEach((q, index) => {
            const selected = answers[q.id] || [];
            const isCorrect = evaluateAnswer(q, selected);
            const timeSpent = timeSpentArray[q.id] || 0;

            if (isCorrect) score++;
            totalTime += timeSpent;

            results.push({
                questionId: q.id,
                isCorrect,
                timeSpent,
                selected
            });
        });

        const pct = Math.round((score / quiz.questions.length) * 100);

        const attemptId = await saveAttempt({
            studentId,
            quizId,
            topic: quiz.topic,
            score: pct,
            rawScore: score,
            totalQuestions: quiz.questions.length,
            totalTime,
            results
        });

        // Award gamification points
        if (!window.appState?.isDemoMode) {
            // 10 pts for completion + 2 pts per correct answer
            const points = 10 + (score * 2);
            await GamificationEngine.awardPoints(studentId, points);
        }

        return { attemptId, score: pct, rawScore: score, total: quiz.questions.length };
    }

    return {
        startLiveQuiz,
        stopLiveQuiz,
        evaluateAnswer,
        submitAttempt
    };
})();
