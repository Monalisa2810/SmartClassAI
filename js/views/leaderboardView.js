// js/views/leaderboardView.js
import { getAllStudents } from '../firebase/firestore.js';

export default async function LeaderboardView() {
    
    // Sort live students by points descending
    const allStudents = await getAllStudents();
    const rankedStudents = allStudents.sort((a, b) => (b.points || 0) - (a.points || 0));
    
    const top3 = rankedStudents.slice(0, 3);
    const rest = rankedStudents.slice(3, 10);

    const template = `
        <div class="section-header animate-fade-in-down">
            <div>
                <h2>Global Leaderboard</h2>
                <div class="section-subtitle">Top performers in the platform</div>
            </div>
            
            <div class="tabs" style="display: flex; gap: var(--space-2);">
                <div class="nav-tab active">Global</div>
                <div class="nav-tab">Department</div>
            </div>
        </div>

        <!-- Podium for Top 3 -->
        <div class="podium animate-fade-in-up" style="display: flex; justify-content: center; align-items: flex-end; gap: var(--space-4); margin: var(--space-8) 0; height: 250px;">
            <!-- Rank 2 -->
            <div class="podium-item rank-2 stagger-2 animate-fade-in-up" style="display: flex; flex-direction: column; align-items: center;">
                <div class="avatar" style="width: 50px; height: 50px; background: rgba(0,240,255,0.1); border: 2px solid var(--neon-cyan); color: #FFF; font-size: 18px; margin-bottom: 8px;">
                    ${top3[1]?.displayName?.[0] || '?'}
                </div>
                <div class="podium-name" style="color: #FFF; font-weight: 600; font-size: 14px; margin-bottom: 4px;">${top3[1]?.displayName?.split(' ')[0] || '-'}</div>
                <div class="podium-points" style="color: var(--neon-cyan); font-weight: 700; font-size: 13px; margin-bottom: 12px;">${top3[1]?.points || 0} pts</div>
                <div class="podium-bar" style="width: 80px; height: 120px; background: linear-gradient(180deg, rgba(0,240,255,0.2) 0%, transparent 100%); border-top: 2px solid var(--neon-cyan); border-radius: 4px 4px 0 0; display: flex; justify-content: center; padding-top: 10px; font-size: 24px; font-weight: 800; color: rgba(255,255,255,0.5);">2</div>
            </div>
            
            <!-- Rank 1 -->
            <div class="podium-item rank-1 stagger-1 animate-fade-in-up" style="display: flex; flex-direction: column; align-items: center; position: relative;">
                <div class="achievement-badge gold" style="position: absolute; top: -25px; z-index: 10; font-size: 20px; filter: drop-shadow(0 0 10px var(--neon-gold));">👑</div>
                <div class="avatar" style="width: 64px; height: 64px; background: rgba(255,184,0,0.1); border: 3px solid var(--neon-gold); color: #FFF; font-size: 24px; margin-bottom: 8px;">
                    ${top3[0]?.displayName?.[0] || '?'}
                </div>
                <div class="podium-name" style="color: #FFF; font-weight: 800; font-size: 16px; margin-bottom: 4px; text-shadow: 0 0 5px rgba(255,255,255,0.5);">${top3[0]?.displayName?.split(' ')[0] || '-'}</div>
                <div class="podium-points" style="color: var(--neon-gold); font-weight: 800; font-size: 15px; margin-bottom: 12px; text-shadow: 0 0 10px rgba(255,184,0,0.5);">${top3[0]?.points || 0} pts</div>
                <div class="podium-bar" style="width: 90px; height: 160px; background: linear-gradient(180deg, rgba(255,184,0,0.2) 0%, transparent 100%); border-top: 3px solid var(--neon-gold); border-radius: 4px 4px 0 0; display: flex; justify-content: center; padding-top: 10px; font-size: 32px; font-weight: 800; color: rgba(255,184,0,0.8); box-shadow: 0 -10px 20px rgba(255,184,0,0.1);">1</div>
            </div>
            
            <!-- Rank 3 -->
            <div class="podium-item rank-3 stagger-3 animate-fade-in-up" style="display: flex; flex-direction: column; align-items: center;">
                <div class="avatar" style="width: 50px; height: 50px; background: rgba(0,255,135,0.1); border: 2px solid var(--neon-green); color: #FFF; font-size: 18px; margin-bottom: 8px;">
                    ${top3[2]?.displayName?.[0] || '?'}
                </div>
                <div class="podium-name" style="color: #FFF; font-weight: 600; font-size: 14px; margin-bottom: 4px;">${top3[2]?.displayName?.split(' ')[0] || '-'}</div>
                <div class="podium-points" style="color: var(--neon-green); font-weight: 700; font-size: 13px; margin-bottom: 12px;">${top3[2]?.points || 0} pts</div>
                <div class="podium-bar" style="width: 80px; height: 90px; background: linear-gradient(180deg, rgba(0,255,135,0.2) 0%, transparent 100%); border-top: 2px solid var(--neon-green); border-radius: 4px 4px 0 0; display: flex; justify-content: center; padding-top: 10px; font-size: 24px; font-weight: 800; color: rgba(255,255,255,0.5);">3</div>
            </div>
        </div>

        <!-- List for Rest -->
        <div class="card animate-fade-in-up stagger-4" style="max-width: 800px; margin: 0 auto; padding: 0;">
            <div style="display: flex; flex-direction: column;">
                ${rest.length > 0 ? rest.map((student, index) => `
                    <div style="display: flex; align-items: center; padding: 16px 24px; border-bottom: 1px solid rgba(255,255,255,0.05); transition: background 0.2s;" onmouseover="this.style.background='rgba(255,255,255,0.03)'" onmouseout="this.style.background='transparent'">
                        <div style="width: 40px; font-weight: 700; color: var(--color-text-muted); font-size: 16px;">${index + 4}</div>
                        <div class="avatar" style="width: 36px; height: 36px; margin-right: 16px; background: rgba(255,255,255,0.05); color: #FFF; border: 1px solid rgba(255,255,255,0.1);">
                            ${student.displayName?.[0] || '?'}
                        </div>
                        <div style="flex: 1;">
                            <div style="font-weight: 600; color: #FFF; font-size: 15px;">${student.displayName}</div>
                            <div style="font-size: 12px; color: var(--color-text-muted); margin-top: 2px;">${student.department || 'Student'} • ${(student.badges || []).length} Badges</div>
                        </div>
                        <div style="font-weight: 700; color: var(--neon-cyan); font-size: 15px;">${student.points || 0} pts</div>
                    </div>
                `).join('') : `
                    <div class="empty-state text-center" style="padding: 3rem; color: var(--color-text-muted);">
                        <p>More students needed to fill the leaderboard.</p>
                    </div>
                `}
            </div>
        </div>
    `;

    return { template, init: () => {} };
}
