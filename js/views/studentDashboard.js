// js/views/studentDashboard.js
import { NotificationSystem } from '../notifications.js';
import { AnalyticsEngine } from '../analytics.js';
import { BADGE_DEFINITIONS } from '../data.js';
import Chart from 'chart.js/auto';
import { setupChartDefaults, chartColors, $, $$ } from '../utils.js';
import { getStudentAttempts } from '../firebase/firestore.js';

export default async function StudentDashboard() {
    const user = window.appState?.user;
    if (!user) return { template: '' };

    const { getStudentAttempts, getStudentAttendance } = await import('../firebase/firestore.js');
    
    // Get real learning path and analytics data
    const stats = await AnalyticsEngine.getStudentStats(user.uid);
    const learningPath = await AnalyticsEngine.generateLearningPath(user.uid);
    const recentAttempts = await getStudentAttempts(user.uid);
    
    let attendanceLogs = [];
    try {
        attendanceLogs = await getStudentAttendance(user.uid);
        // Sort chronologically descending
        attendanceLogs.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    } catch(e) {
        console.error("Failed to load attendance logs", e);
    }
    const riskScore = stats.riskScore || 0;

    const template = `
        <div class="dashboard-greeting animate-fade-in-down">
            <h1>Welcome back, <span class="text-gradient">${user.displayName.split(' ')[0]}</span>! 👋</h1>
            <p>Ready to level up your learning today?</p>
        </div>

        <div class="card mt-6 animate-fade-in-up" id="class-invitations-section" style="display: none;">
            <div class="section-header">
                <h2>Class Invitations</h2>
                <div class="badge badge-warning">New</div>
            </div>
            <div id="student-invitations-list" style="display: flex; flex-direction: column; gap: 10px;">
                <!-- Invites will be injected here -->
            </div>
        </div>

        <div class="stats-grid stagger-1 animate-fade-in-up mt-6">
            <div class="stat-card metric-card">
                <div class="metric-label"><i class="fas fa-calendar-check"></i> Attendance</div>
                <div class="metric-value">${stats.attendancePct}%</div>
                <div class="metric-sub text-success">Based on classes</div>
            </div>
            
            <div class="stat-card metric-card">
                <div class="metric-label"><i class="fas fa-pencil-alt"></i> Avg Quiz Score</div>
                <div class="metric-value">${stats.avgQuizScore}%</div>
                <div class="metric-sub text-info">Across all topics</div>
            </div>
            
            <div class="stat-card metric-card">
                <div class="metric-label"><i class="fas fa-star"></i> Points</div>
                <div class="metric-value text-gradient">${user.points || 0}</div>
                <div class="metric-sub">Keep earning!</div>
            </div>
            
            <div class="stat-card metric-card">
                <div class="metric-label"><i class="fas fa-exclamation-triangle"></i> Risk Status</div>
                <div class="metric-value" style="color: ${riskScore > 50 ? 'var(--color-danger)' : riskScore > 30 ? 'var(--color-warning)' : 'var(--color-success)'}">
                    ${riskScore > 50 ? 'High' : riskScore > 30 ? 'Medium' : 'Low'}
                </div>
                <div class="metric-sub">Based on attendance & scores</div>
            </div>
        </div>

        <div class="grid grid-2 stagger-2 animate-fade-in-up mt-6">
            <!-- Learning Path -->
            <div class="card">
                <div class="section-header">
                    <div>
                        <h2>Your Next Learning Steps</h2>
                        <div class="section-subtitle">AI-generated based on recent quiz performance</div>
                    </div>
                </div>
                
                <div class="learning-path" style="display: flex; flex-direction: column; gap: 1rem;">
                    ${learningPath.length > 0 ? learningPath.map((step, i) => `
                        <div class="learning-step card" style="padding: 1rem; border-left: 4px solid ${step.priority === 'high' ? 'var(--neon-magenta)' : 'var(--neon-gold)'};">
                            <div style="display: flex; gap: 1rem; align-items: center;">
                                <div style="font-size: 24px; font-weight: 700; color: var(--color-text-muted); opacity: 0.5;">0${i + 1}</div>
                                <div>
                                    <h4 style="margin-bottom: 4px; color: #FFF;">${step.topic}</h4>
                                    <p style="margin: 0; font-size: 12px;">${step.action}</p>
                                    <div style="margin-top: 8px; font-size: 11px; color: ${step.score < 50 ? 'var(--neon-magenta)' : 'var(--neon-gold)'}">
                                        Current Avg: ${step.score}%
                                    </div>
                                </div>
                            </div>
                        </div>
                    `).join('') : `
                        <div class="empty-state text-center" style="padding: 2rem; color: var(--color-text-muted);">
                            <p>Take some quizzes to generate your personalized learning path!</p>
                        </div>
                    `}
                </div>
            </div>

            <!-- Performance Radar -->
            <div class="card">
                <div class="section-header">
                    <h2>Topic Performance</h2>
                </div>
                <div class="chart-container" style="height: 320px; position: relative;">
                    <canvas id="student-radar-chart"></canvas>
                </div>
            </div>
        </div>

        <div class="grid grid-2 stagger-3 animate-fade-in-up mt-6 mb-8">
            <!-- Badges -->
            <div class="card">
                <div class="section-header">
                    <h2>Your Achievements</h2>
                    <a href="#/leaderboard" class="btn btn-sm">View Leaderboard</a>
                </div>
                <div class="badges-grid" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem;">
                    ${Object.values(BADGE_DEFINITIONS).slice(0, 6).map(b => {
                        const earned = (user.badges || []).includes(b.id);
                        return `
                            <div class="badge-card ${!earned ? 'locked' : ''}" style="text-align: center; padding: 1rem; background: rgba(0,0,0,0.2); border-radius: var(--radius-md); ${earned ? 'border: 1px solid var(--neon-cyan); box-shadow: 0 0 10px rgba(0,240,255,0.1);' : 'opacity: 0.5; filter: grayscale(1);'}">
                                <div class="achievement-badge" style="font-size: 32px; margin-bottom: 8px; filter: drop-shadow(0 0 5px rgba(255,255,255,0.5));">
                                    ${b.icon}
                                </div>
                                <div class="badge-name" style="font-size: 12px; font-weight: 600; color: #FFF; margin-bottom: 4px;">${b.name}</div>
                                <div class="badge-desc" style="font-size: 10px; color: var(--color-text-muted);">${earned ? 'Unlocked' : 'Locked'}</div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>

            <!-- Recent Quizzes -->
            <div class="card">
                <div class="section-header">
                    <h2>Recent Quizzes</h2>
                </div>
                <div class="table-wrapper">
                    ${recentAttempts.length > 0 ? `
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>Topic</th>
                                    <th>Score</th>
                                    <th>Date</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${recentAttempts.slice(0, 5).map(attempt => `
                                    <tr>
                                        <td><div style="font-weight: 600; color: #FFF;">${attempt.topic}</div></td>
                                        <td>
                                            <span class="badge ${attempt.score >= 80 ? 'badge-success' : attempt.score >= 60 ? 'badge-warning' : 'badge-danger'}">
                                                ${attempt.score}%
                                            </span>
                                        </td>
                                        <td style="color: var(--color-text-muted); font-size: 11px;">
                                            ${new Date(attempt.createdAt).toLocaleDateString()}
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    ` : `
                        <div class="empty-state text-center" style="padding: 2rem; color: var(--color-text-muted);">
                            <p>No recent quizzes found.</p>
                        </div>
                    `}
                </div>
            </div>
            
            <!-- Attendance History -->
            <div class="card" style="grid-column: 1 / -1;">
                <div class="section-header">
                    <h2>Attendance Log</h2>
                </div>
                <div class="table-wrapper" style="max-height: 300px; overflow-y: auto;">
                    ${attendanceLogs.length > 0 ? `
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Time</th>
                                    <th>Topic/Class</th>
                                    <th>Method</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${attendanceLogs.map(log => {
                                    const d = new Date(log.timestamp || Date.now());
                                    return `
                                    <tr>
                                        <td style="color: var(--color-text-muted); font-size: 12px;">${d.toLocaleDateString()}</td>
                                        <td style="color: var(--color-text-muted); font-size: 12px;">${d.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</td>
                                        <td><div style="font-weight: 600; color: #FFF;">${log.className || 'Unknown'}</div></td>
                                        <td style="font-size: 12px; color: var(--neon-cyan);">${log.method || 'Video Class'}</td>
                                        <td>
                                            <span class="badge ${log.status === 'present' ? 'badge-success' : 'badge-danger'}">
                                                ${log.status === 'present' ? 'Present' : 'Absent'}
                                            </span>
                                        </td>
                                    </tr>
                                    `;
                                }).join('')}
                            </tbody>
                        </table>
                    ` : `
                        <div class="empty-state text-center" style="padding: 2rem; color: var(--color-text-muted);">
                            <p>No attendance records found.</p>
                        </div>
                    `}
                </div>
            </div>
        </div>

        <!-- Video Alert & Modal for Student -->
        <div id="video-alert-container" style="position: fixed; top: 80px; right: 20px; z-index: 9998; display: flex; flex-direction: column; gap: 10px;"></div>

        <div id="student-video-modal" class="hidden" style="position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.9); z-index: 9999; display: none; flex-direction: column;">
            <div style="padding: 10px 20px; background: var(--bg-surface); display: flex; justify-content: space-between; align-items: center;">
                <h3 id="student-video-modal-title" style="margin: 0; color: #fff;">Live Video Class</h3>
                <button id="btn-leave-video" class="btn btn-danger btn-sm">Leave Class</button>
            </div>
            <div id="student-video-iframe-container" style="flex: 1; width: 100%;"></div>
        </div>
    `;

    async function init() {
        NotificationSystem.init(user.uid);

        setupChartDefaults(Chart);
        
        // Grab dynamic radar data
        const topicData = await AnalyticsEngine.getStudentTopicPerformance(user.uid);
        const labels = Object.keys(topicData).length > 0 ? Object.keys(topicData) : ['Machine Learning', 'Data Structures', 'Statistics', 'Probability', 'Linear Algebra'];
        const dataPoints = Object.keys(topicData).length > 0 ? Object.values(topicData) : [0, 0, 0, 0, 0];

        const ctx = document.getElementById('student-radar-chart');
        
        if (ctx) {
            new Chart(ctx, {
                type: 'radar',
                data: {
                    labels: labels,
                    datasets: [
                        {
                            label: 'Your Score',
                            data: dataPoints,
                            backgroundColor: 'rgba(0, 240, 255, 0.2)',
                            borderColor: '#00F0FF',
                            pointBackgroundColor: '#00F0FF',
                            pointBorderColor: '#fff',
                            pointHoverBackgroundColor: '#fff',
                            pointHoverBorderColor: '#00F0FF',
                            borderWidth: 2
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        r: {
                            angleLines: { color: 'rgba(255, 255, 255, 0.1)' },
                            grid: { color: 'rgba(255, 255, 255, 0.1)' },
                            pointLabels: {
                                color: '#A0A0B0',
                                font: { size: 11, family: "'Outfit', sans-serif" }
                            },
                            ticks: { display: false, max: 100, min: 0 }
                        }
                    },
                    plugins: { legend: { position: 'bottom', labels: { color: '#FFF' } } }
                }
            });
        }

        // Class Invitations Logic
        const { getStudentEnrollmentsByEmail, updateEnrollmentStatus } = await import('../firebase/firestore.js');
        const { showToast } = await import('../utils.js');

        async function loadInvitations() {
            try {
                const enrollments = await getStudentEnrollmentsByEmail(user.email);
                const pending = enrollments.filter(e => e.status === 'pending');
                
                const section = $('#class-invitations-section');
                const list = $('#student-invitations-list');
                
                if (pending.length > 0) {
                    section.style.display = 'block';
                    list.innerHTML = pending.map(inv => `
                        <div class="card" style="padding: 15px; display: flex; justify-content: space-between; align-items: center; background: rgba(0, 240, 255, 0.05); border-color: rgba(0,240,255,0.3);">
                            <div>
                                <h4 style="margin: 0; color: #FFF;">${inv.className}</h4>
                                <p style="margin: 0; font-size: 12px; color: var(--neon-cyan);">Invited by: ${inv.teacherName}</p>
                            </div>
                            <button class="btn btn-primary btn-sm accept-invite-btn" data-id="${inv.id}">Accept</button>
                        </div>
                    `).join('');

                    $$('.accept-invite-btn').forEach(btn => {
                        btn.addEventListener('click', async (e) => {
                            const enrollmentId = e.target.getAttribute('data-id');
                            try {
                                await updateEnrollmentStatus(enrollmentId, 'active', user.uid);
                                showToast('success', "Class Joined", "You have successfully joined the class.");
                                loadInvitations(); 
                            } catch (err) {
                                showToast('error', "Error", "Failed to join class.");
                            }
                        });
                    });
                } else {
                    section.style.display = 'none';
                }
            } catch (err) {
                console.error("Error loading invitations:", err);
            }
        }

        loadInvitations();

        // Listen for active video classes and QR sessions
        const { onActiveVideoSessions, onActiveQRSessions, markAttendance } = await import('../firebase/firestore.js');
        let unsubscribeVideo = null;
        let unsubscribeQR = null;
        
        // Load handled sessions from session storage to prevent them from reappearing after navigation
        const storedHandled = sessionStorage.getItem('handledLiveSessions');
        const handledSessions = new Set(storedHandled ? JSON.parse(storedHandled) : []);

        function markSessionHandled(sessionId) {
            handledSessions.add(sessionId);
            sessionStorage.setItem('handledLiveSessions', JSON.stringify([...handledSessions]));
        }

        async function initVideoListener() {
            try {
                const enrollments = await getStudentEnrollmentsByEmail(user.email);
                const classIds = enrollments.map(e => e.classId);
                
                if (classIds.length > 0) {
                    unsubscribeVideo = onActiveVideoSessions(classIds, (activeSessions) => {
                        const alertContainer = $('#video-alert-container');
                        alertContainer.innerHTML = '';
                        
                        activeSessions.forEach(session => {
                            if (handledSessions.has(session.id)) return;
                            
                            const alert = document.createElement('div');
                            alert.className = 'card animate-fade-in-right';
                            alert.style.padding = '15px';
                            alert.style.background = 'rgba(0, 240, 255, 0.1)';
                            alert.style.border = '1px solid var(--neon-cyan)';
                            alert.style.boxShadow = '0 0 15px rgba(0, 240, 255, 0.2)';
                            
                            alert.innerHTML = `
                                <div style="display: flex; justify-content: space-between; align-items: center; gap: 1rem;">
                                    <div>
                                        <div style="color: var(--neon-cyan); font-weight: bold; font-size: 14px;">🎥 Live Class Started!</div>
                                        <div style="font-size: 12px; color: #FFF;">${session.className} (by ${session.teacherName})</div>
                                    </div>
                                    <div style="display: flex; gap: 0.5rem;">
                                        <button class="btn btn-primary btn-sm join-video-btn" data-meeting="${session.meetingId}" data-name="${session.className}" data-session="${session.id}">Join</button>
                                        <button class="btn btn-outline btn-sm text-danger decline-video-btn" data-session="${session.id}" style="border-color: var(--color-danger);">Decline</button>
                                    </div>
                                </div>
                            `;
                            
                            alertContainer.appendChild(alert);
                        });

                        $$('.join-video-btn').forEach(btn => {
                            btn.addEventListener('click', async (e) => {
                                const meetingId = e.target.getAttribute('data-meeting');
                                const className = e.target.getAttribute('data-name');
                                const sessionId = e.target.getAttribute('data-session');
                                
                                markSessionHandled(sessionId);
                                
                                const card = e.target.closest('.card');
                                card.style.transition = 'all 0.3s ease';
                                card.style.opacity = '0';
                                card.style.transform = 'translateX(20px)';
                                setTimeout(() => card.remove(), 300);
                                
                                try {
                                    await markAttendance({
                                        sessionId: sessionId,
                                        studentId: user.uid,
                                        studentName: user.displayName,
                                        className: className,
                                        status: 'present'
                                    });
                                } catch (err) {
                                    console.error("Error marking attendance:", err);
                                }
                                
                                $('#student-video-modal').style.display = 'flex';
                                $('#student-video-modal-title').textContent = `Live: ${className}`;
                                
                                const container = $('#student-video-iframe-container');
                                container.innerHTML = `
                                    <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; text-align:center; padding: 2rem;">
                                        <h2 style="color:var(--neon-cyan); margin-bottom: 20px;"><i class="fas fa-video"></i> Ready to Join</h2>
                                        <p style="color: var(--color-text-muted); max-width: 400px; margin: 0 auto;">Your teacher is waiting for you. Click the button below to join the video class in a new tab.</p>
                                        <a href="https://meet.ffmuc.net/${meetingId}" target="_blank" class="btn btn-primary btn-lg mt-8" style="text-decoration:none; padding: 1rem 3rem;">Join Video Class</a>
                                    </div>
                                `;
                            });
                        });

                        $$('.decline-video-btn').forEach(btn => {
                            btn.addEventListener('click', async (e) => {
                                const sessionId = e.target.getAttribute('data-session');
                                markSessionHandled(sessionId);
                                
                                const card = e.target.closest('.card');
                                card.style.transition = 'all 0.3s ease';
                                card.style.opacity = '0';
                                card.style.transform = 'translateX(20px)';
                                setTimeout(() => card.remove(), 300);
                                
                                try {
                                    await markAttendance({
                                        sessionId: sessionId,
                                        studentId: user.uid,
                                        studentName: user.displayName,
                                        status: 'absent'
                                    });
                                    import('../utils.js').then(m => m.showToast('info', 'Class Declined', 'You have been marked as absent.'));
                                } catch (err) {
                                    console.error("Error marking absent:", err);
                                }
                            });
                        });
                    });
                    
                    if (onActiveQRSessions) {
                        unsubscribeQR = onActiveQRSessions(classIds, (activeQRs) => {
                            const alertContainer = $('#video-alert-container');
                            
                            activeQRs.forEach(session => {
                                if (handledSessions.has(session.id)) return;
                                
                                const alert = document.createElement('div');
                                alert.className = 'card animate-fade-in-right';
                                alert.style.padding = '15px';
                                alert.style.background = 'rgba(255, 187, 0, 0.1)';
                                alert.style.border = '1px solid var(--neon-gold)';
                                alert.style.boxShadow = '0 0 15px rgba(255, 187, 0, 0.2)';
                                alert.style.marginTop = '10px';
                                
                                alert.innerHTML = `
                                    <div style="display: flex; justify-content: space-between; align-items: center; gap: 1rem;">
                                        <div>
                                            <div style="color: var(--neon-gold); font-weight: bold; font-size: 14px;">📱 QR Attendance Started!</div>
                                            <div style="font-size: 12px; color: #FFF;">${session.className}</div>
                                        </div>
                                        <div style="display: flex; gap: 0.5rem;">
                                            <a href="#/attendance" class="btn btn-primary btn-sm join-qr-btn" data-session="${session.id}">Open Scanner</a>
                                            <button class="btn btn-outline btn-sm text-danger decline-qr-btn" data-session="${session.id}" style="border-color: var(--color-danger);">Dismiss</button>
                                        </div>
                                    </div>
                                `;
                                
                                alertContainer.appendChild(alert);
                            });
                            
                            $$('.join-qr-btn, .decline-qr-btn').forEach(btn => {
                                btn.addEventListener('click', (e) => {
                                    const sessionId = e.target.getAttribute('data-session');
                                    markSessionHandled(sessionId);
                                    
                                    const card = e.target.closest('.card');
                                    card.style.transition = 'all 0.3s ease';
                                    card.style.opacity = '0';
                                    card.style.transform = 'translateX(20px)';
                                    setTimeout(() => card.remove(), 300);
                                });
                            });
                        });
                    }
                }
            } catch (err) {
                console.error("Error setting up video listener:", err);
            }
        }

        $('#btn-leave-video')?.addEventListener('click', () => {
            $('#student-video-modal').style.display = 'none';
            $('#student-video-iframe-container').innerHTML = '';
        });

        initVideoListener();
    }

    return { template, init };
}
