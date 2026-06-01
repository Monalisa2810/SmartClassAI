// js/gamification.js
// Gamification Engine (Points & Badges)

import { updateUserPoints, getUser, updateUserBadges } from './firebase/firestore.js';
import { showToast, showConfetti } from './utils.js';
import { BADGE_DEFINITIONS } from './data.js';

export const GamificationEngine = (() => {

    /**
     * Award points to a student
     */
    async function awardPoints(studentId, pointsToAdd) {
        const user = await getUser(studentId);
        if (!user) return;

        const newPoints = (user.points || 0) + pointsToAdd;
        await updateUserPoints(studentId, newPoints);
        
        // Show local toast if it's the current user
        if (window.appState?.user?.uid === studentId) {
            showToast('success', `+${pointsToAdd} Points!`, 'Keep up the good work!');
            window.appState.user.points = newPoints;
        }
        
        // Check for badges after point award
        await checkBadges(studentId, user, newPoints);
    }

    /**
     * Evaluate badge criteria (Simplified for demo)
     */
    async function checkBadges(studentId, userProfile, currentPoints) {
        const earnedBadges = userProfile.badges || [];
        const newBadges = [];

        // Demo logic: If points > 500 and doesn't have fast_learner
        if (currentPoints > 500 && !earnedBadges.includes('fast_learner')) {
            newBadges.push('fast_learner');
        }

        // Demo logic: If points > 1000 and doesn't have consistent
        if (currentPoints > 1000 && !earnedBadges.includes('consistent')) {
            newBadges.push('consistent');
        }

        if (newBadges.length > 0) {
            const updatedBadges = [...earnedBadges, ...newBadges];
            await updateUserBadges(studentId, updatedBadges);
            
            if (window.appState?.user?.uid === studentId) {
                window.appState.user.badges = updatedBadges;
                const badgeDef = BADGE_DEFINITIONS[newBadges[0]];
                showToast('info', '🏆 Badge Unlocked!', `You earned: ${badgeDef.name}`);
                showConfetti(80);
            }
        }
    }

    return {
        awardPoints,
        checkBadges,
        BADGE_DEFINITIONS
    };
})();
