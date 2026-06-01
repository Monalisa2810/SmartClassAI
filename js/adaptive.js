// js/adaptive.js
// Adaptive Difficulty Engine

export const AdaptiveEngine = (() => {

    /**
     * Calculate the next question's difficulty based on previous answer.
     * Implementing a simple Item Response Theory (IRT) adaptation.
     * 
     * Difficulty levels:
     * 1: Easy
     * 2: Medium
     * 3: Hard
     * 
     * @param {boolean} wasCorrect - Whether the previous answer was correct
     * @param {number} currentDifficulty - The difficulty of the previous question (1-3)
     * @param {number} timeSpent - Time spent on previous question in seconds
     * @param {number} timeLimit - Time limit for the question
     * @returns {number} Next difficulty level (1-3)
     */
    function calculateAdaptiveDifficulty(wasCorrect, currentDifficulty, timeSpent, timeLimit) {
        let nextDiff = currentDifficulty;

        if (wasCorrect) {
            // If answered correctly very fast, definitely increase difficulty
            if (timeSpent < (timeLimit * 0.3) && currentDifficulty < 3) {
                nextDiff = currentDifficulty + 1;
            } 
            // If answered correctly normally, increase difficulty (cap at 3)
            else if (currentDifficulty < 3) {
                nextDiff = currentDifficulty + 1;
            }
        } else {
            // If answered incorrectly, decrease difficulty (floor at 1)
            if (currentDifficulty > 1) {
                nextDiff = currentDifficulty - 1;
            }
        }

        return nextDiff;
    }

    /**
     * Filter a question pool to find a question matching the target difficulty
     * @param {Array} questionPool - Array of question objects
     * @param {Array} usedIds - Array of question IDs already used
     * @param {number} targetDifficulty - Desired difficulty level
     * @returns {Object} Selected question
     */
    function selectNextQuestion(questionPool, usedIds, targetDifficulty) {
        const available = questionPool.filter(q => !usedIds.includes(q.id));
        
        if (available.length === 0) return null;

        // Try exact match
        const exactMatch = available.filter(q => q.difficulty === targetDifficulty);
        if (exactMatch.length > 0) {
            return exactMatch[Math.floor(Math.random() * exactMatch.length)];
        }

        // Try closest match
        available.sort((a, b) => Math.abs(a.difficulty - targetDifficulty) - Math.abs(b.difficulty - targetDifficulty));
        return available[0];
    }

    return {
        calculateAdaptiveDifficulty,
        selectNextQuestion
    };
})();
