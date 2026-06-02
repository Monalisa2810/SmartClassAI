// js/views/teacherDashboard.js
import Chart from 'chart.js/auto';
import { setupChartDefaults, chartColors, $, $$ } from '../utils.js';
import { AnalyticsEngine } from '../analytics.js';
import { getTeacherSessions, getSessionAttendance, getAllStudents, getUser, getTeacherQuizzes } from '../firebase/firestore.js';

export default async function TeacherDashboard() {
    const user = window.appState?.user;
    if (!user) return { template: '' };

    const { getTeacherSessions, getSessionAttendance, getAllStudents, getUser, getTeacherQuizzes, getAllAttendanceLogs } = await import('../firebase/firestore.js');
    
    // Get live data
    const stats = await AnalyticsEngine.getTeacherStats(user.uid);
    const heatmapData = await AnalyticsEngine.getClassHeatmapData(user.uid);
    const recentSessions = await getTeacherSessions(user.uid);
    const recentQuizzes = await getTeacherQuizzes(user.uid);
    
    let allLogs = [];
    try {
        allLogs = await getAllAttendanceLogs();
        // Sort chronologically descending
        allLogs.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    } catch(e) {
        console.error("Failed to load global attendance logs", e);
    }

    // Compute at-risk students based on stats
    const allStudents = await getAllStudents();
    const studentsWithRisk = [];
    for (const student of allStudents) {
        const studentStats = await AnalyticsEngine.getStudentStats(student.uid);
        student.riskScore = studentStats.riskScore || 0;
        student.attendancePct = studentStats.attendancePct || 0;
        student.avgQuizScore = studentStats.avgQuizScore || 0;
        
        if (student.riskScore > 30) {
            studentsWithRisk.push(student);
        }
    }
    // Sort by highest risk
    studentsWithRisk.sort((a, b) => b.riskScore - a.riskScore);
    const highRiskStudents = studentsWithRisk.filter(s => s.riskScore > 50).length;

    const template = `
        <div class="dashboard-greeting animate-fade-in-down">
            <div style="display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 1rem;">
                <div>
                    <h1>Welcome, <span class="text-gradient">${user.displayName}</span></h1>
                    <p>Teacher Dashboard</p>
                </div>
                <div style="display: flex; gap: var(--space-3);">
                    <button id="btn-start-video" class="btn btn-accent">
                        <span style="font-size: 1.2em;">📹</span> Video Class
                    </button>
                    <button id="btn-start-qr" class="btn btn-outline" style="border-color: var(--neon-cyan); color: var(--neon-cyan);">
                        <span style="font-size: 1.2em;">📱</span> QR Session
                    </button>
                    <a href="#/quiz" class="btn btn-primary">
                        <span style="font-size: 1.2em;">✨</span> Generate AI Quiz
                    </a>
                </div>
            </div>
        </div>

        <div class="card mt-6 animate-fade-in-up" id="class-management-section">
            <div class="section-header">
                <h2>My Classes</h2>
                <button class="btn btn-sm btn-outline" style="border-color: var(--neon-green); color: var(--neon-green);" id="btn-create-class">+ Create Class</button>
            </div>
            <div id="teacher-classes-list" style="display: flex; gap: 1rem; flex-wrap: wrap; margin-bottom: 1rem;">
                <div class="text-muted">Loading classes...</div>
            </div>
            
            <div class="section-header" style="margin-top: 2rem;">
                <h2>Invite Student</h2>
            </div>
            <div style="display: flex; gap: 1rem; flex-wrap: wrap;">
                <select id="invite-class-select" class="form-input" style="width: auto; min-width: 200px;" size="4">
                    <option value="" disabled>Select a class...</option>
                </select>
                <input type="email" id="invite-student-email" class="form-input" placeholder="student@vitstudent.ac.in" style="flex: 1; min-width: 250px;">
                <button class="btn btn-primary" id="btn-invite-student">Send Invite</button>
            </div>
        </div>

        <!-- Video Modal -->
        <div id="video-modal" class="hidden" style="position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.9); z-index: 9999; display: none; flex-direction: column;">
            <div style="padding: 10px 20px; background: var(--bg-surface); display: flex; justify-content: space-between; align-items: center;">
                <h3 id="video-modal-title" style="margin: 0; color: #fff;">Live Video Class</h3>
                <button id="btn-end-video" class="btn btn-danger btn-sm">End Class</button>
            </div>
            <div id="video-iframe-container" style="flex: 1; width: 100%;"></div>
        </div>

        <div class="stats-grid stagger-1 animate-fade-in-up mt-6">
            <div class="stat-card metric-card">
                <div class="metric-label"><i class="fas fa-users"></i> Total Sessions</div>
                <div class="metric-value text-gradient">${stats.totalSessions}</div>
                <div class="metric-sub text-info">Active sessions held</div>
            </div>
            
            <div class="stat-card metric-card">
                <div class="metric-label"><i class="fas fa-calendar-check"></i> Avg Attendance</div>
                <div class="metric-value">${stats.avgAttendance}%</div>
                <div class="metric-sub ${stats.avgAttendance >= 80 ? 'text-success' : 'text-warning'}">Across all classes</div>
            </div>
            
            <div class="stat-card metric-card">
                <div class="metric-label"><i class="fas fa-pencil-alt"></i> Avg Quiz Score</div>
                <div class="metric-value" style="color: var(--neon-gold);">${stats.avgQuizScore}%</div>
                <div class="metric-sub">From ${stats.totalQuizzes} quizzes</div>
            </div>
            
            <div class="stat-card metric-card">
                <div class="metric-label"><i class="fas fa-exclamation-triangle"></i> High-Risk Students</div>
                <div class="metric-value" style="color: var(--neon-magenta);">${highRiskStudents}</div>
                <div class="metric-sub text-danger">Requires attention</div>
            </div>
        </div>

        <div class="grid grid-2 stagger-2 animate-fade-in-up mt-6">
            <!-- Topic Weakness Heatmap -->
            <div class="card">
                <div class="section-header">
                    <h2>Class Topic Performance</h2>
                    <a href="#/analytics" class="btn btn-sm">Deep Dive</a>
                </div>
                
                <div class="table-wrapper">
                    ${Object.keys(heatmapData).length > 0 ? `
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>Topic</th>
                                    <th>Avg Score</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${Object.entries(heatmapData)
                                    .sort(([, a], [, b]) => b - a)
                                    .slice(0, 5)
                                    .map(([topic, score]) => `
                                    <tr>
                                        <td><div style="font-weight: 600; color: #FFF;">${topic}</div></td>
                                        <td><span class="badge ${score >= 75 ? 'badge-success' : score >= 60 ? 'badge-warning' : 'badge-danger'}">${score}%</span></td>
                                        <td>
                                            <div class="progress-bar">
                                                <div class="progress-fill" style="width: ${score}%; background: ${score >= 75 ? 'var(--neon-green)' : score >= 60 ? 'var(--neon-gold)' : 'var(--neon-magenta)'};"></div>
                                            </div>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    ` : `
                        <div class="empty-state text-center" style="padding: 2rem; color: var(--color-text-muted);">
                            <p>No quiz data available yet.</p>
                        </div>
                    `}
                </div>
            </div>

            <!-- Trend Chart -->
            <div class="card">
                <div class="section-header">
                    <h2>Attendance & Score Trend</h2>
                </div>
                <div class="chart-container" style="height: 300px; position: relative;">
                    <canvas id="teacher-trend-chart"></canvas>
                </div>
            </div>
        </div>

        <div class="grid grid-2 stagger-3 animate-fade-in-up mt-6 mb-8">
            <!-- At Risk Students -->
            <div class="card">
                <div class="section-header">
                    <h2>High-Risk Students Alert</h2>
                    <div class="badge badge-danger">${highRiskStudents} Students</div>
                </div>
                <div class="risk-student-list">
                    ${studentsWithRisk.length > 0 ? studentsWithRisk.slice(0, 5).map(s => `
                        <div class="risk-student-row" style="background: rgba(255,255,255,0.02); padding: 10px; border-radius: var(--radius-md); margin-bottom: 8px;">
                            <div class="avatar" style="background: ${s.riskScore > 50 ? 'var(--neon-magenta)' : 'var(--neon-gold)'}; color: #000;">
                                ${s.displayName.substring(0,2).toUpperCase()}
                            </div>
                            <div class="risk-student-info" style="margin-left: 12px; flex: 1;">
                                <div class="risk-student-name" style="font-weight: 600;">${s.displayName}</div>
                                <div class="risk-student-meta" style="font-size: 11px; color: var(--color-text-muted);">
                                    Avg Score: <span style="color: ${s.avgQuizScore < 60 ? 'var(--neon-magenta)' : 'inherit'}">${s.avgQuizScore}%</span> | 
                                    Attendance: <span style="color: ${s.attendancePct < 75 ? 'var(--neon-magenta)' : 'inherit'}">${s.attendancePct}%</span>
                                </div>
                            </div>
                            <div class="badge ${s.riskScore > 50 ? 'badge-danger' : 'badge-warning'}">Risk: ${s.riskScore}</div>
                        </div>
                    `).join('') : `
                        <div class="empty-state text-center" style="padding: 2rem; color: var(--color-success);">
                            <p>Great job! No at-risk students right now.</p>
                        </div>
                    `}
                </div>
            </div>

            <!-- Recent Sessions -->
            <div class="card">
                <div class="section-header">
                    <h2>Recent Sessions</h2>
                </div>
                <div class="table-wrapper">
                    ${recentSessions.length > 0 ? `
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Topic</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${recentSessions.slice(0, 5).map(session => `
                                    <tr>
                                        <td style="color: var(--color-text-muted); font-size: 12px;">
                                            ${new Date(session.createdAt).toLocaleDateString()}
                                        </td>
                                        <td><div style="font-weight: 600; color: #FFF;">${session.topic || session.className || 'Session'}</div></td>
                                        <td>
                                            <span class="badge ${session.active ? 'badge-success' : 'badge-gray'}">
                                                ${session.active ? 'Active' : 'Ended'}
                                            </span>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    ` : `
                        <div class="empty-state text-center" style="padding: 2rem; color: var(--color-text-muted);">
                            <p>No recent sessions found.</p>
                        </div>
                    `}
                </div>
            </div>
        </div>

        <div class="card mt-6 animate-fade-in-up">
            <div class="section-header">
                <h2>Global Attendance Log</h2>
            </div>
            <div class="table-wrapper" style="max-height: 350px; overflow-y: auto;">
                ${allLogs.length > 0 ? `
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Student</th>
                                <th>Date & Time</th>
                                <th>Topic/Class</th>
                                <th>Method</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${allLogs.map(log => {
                                const d = new Date(log.timestamp || Date.now());
                                return `
                                <tr>
                                    <td><div style="font-weight: 600; color: #FFF;">${log.studentName || 'Unknown'}</div></td>
                                    <td style="color: var(--color-text-muted); font-size: 12px;">
                                        ${d.toLocaleDateString()} at ${d.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                    </td>
                                    <td>${log.className || 'Unknown'}</td>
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
                        <p>No global attendance records found.</p>
                    </div>
                `}
            </div>
        </div>

        <!-- Class Selector Modal -->
        <div id="class-selector-modal" class="modal" style="display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.8); z-index: 1000; align-items: center; justify-content: center; backdrop-filter: blur(10px);">
            <div class="card" style="width: 100%; max-width: 400px; padding: 2rem; border: 1px solid var(--neon-cyan); box-shadow: 0 0 30px rgba(0,240,255,0.2);">
                <h3 id="class-selector-title" style="margin-bottom: 1rem; color: var(--neon-cyan);">Select Class</h3>
                <p style="color: var(--color-text-muted); margin-bottom: 1.5rem;">Choose which class you are starting this session for.</p>
                <select id="modal-class-select" class="form-input" style="width: 100%; margin-bottom: 2rem;" size="4">
                    <option value="" disabled>Select a class...</option>
                </select>
                <div style="display: flex; gap: 1rem; justify-content: flex-end;">
                    <button id="btn-cancel-session" class="btn btn-outline">Cancel</button>
                    <button id="btn-confirm-session" class="btn btn-primary">Start Session</button>
                </div>
            </div>
        </div>
    `;

    async function init() {
        setupChartDefaults(Chart);
        const ctx = document.getElementById('teacher-trend-chart');
        
        if (ctx) {
            new Chart(ctx, {
                type: 'line',
                data: {
                    labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6'],
                    datasets: [
                        {
                            label: 'Avg Attendance %',
                            data: [85, 88, 92, 85, 90, stats.avgAttendance || 85],
                            borderColor: '#00F0FF',
                            backgroundColor: 'rgba(0, 240, 255, 0.1)',
                            tension: 0.4,
                            fill: true,
                            yAxisID: 'y'
                        },
                        {
                            label: 'Avg Quiz Score %',
                            data: [70, 75, 72, 80, 78, stats.avgQuizScore || 70],
                            borderColor: '#FF00A0',
                            backgroundColor: 'transparent',
                            borderWidth: 3,
                            tension: 0.4,
                            yAxisID: 'y'
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: { mode: 'index', intersect: false },
                    scales: {
                        y: {
                            type: 'linear',
                            display: true,
                            position: 'left',
                            min: 0,
                            max: 100,
                            title: { display: true, text: 'Percentage (%)', color: '#FFF' },
                            grid: { color: 'rgba(255, 255, 255, 0.1)' },
                            ticks: { color: '#FFF' }
                        },
                        x: {
                            grid: { display: false },
                            ticks: { color: '#FFF' }
                        }
                    },
                    plugins: {
                        legend: { labels: { color: '#FFF' } }
                    }
                }
            });
        }

        // Class Management Logic
        const { getTeacherClasses, createClass, createEnrollment, createVideoSession, endVideoSession, deleteClass } = await import('../firebase/firestore.js');
        const { showToast, $, $$ } = await import('../utils.js');
        
        let activeVideoSessionId = null;

        async function loadClasses() {
            const listEl = $('#teacher-classes-list');
            const selectEl = $('#invite-class-select');
            const modalSelect = $('#modal-class-select');
            if (!listEl || !selectEl) return;
            
            try {
                const classes = await getTeacherClasses(user.uid);
                
                listEl.innerHTML = classes.map(c => `
                    <div class="card bg-surface" style="padding: 1rem; border: 1px solid rgba(255,255,255,0.1); display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <div>${c.name}</div>
                            <div style="font-size: 12px; color: var(--color-text-muted);">ID: ${c.id}</div>
                        </div>
                        <button class="btn btn-sm btn-outline btn-delete-class" data-id="${c.id}" style="color: var(--neon-magenta); border-color: var(--neon-magenta);" title="Delete Class">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                `).join('');

                $$('.btn-delete-class').forEach(btn => {
                    btn.addEventListener('click', async (e) => {
                        if (!confirm('Are you sure you want to delete this class?')) return;
                        const classId = e.currentTarget.dataset.id;
                        try {
                            await deleteClass(classId);
                            showToast("success", "Success", "Class deleted successfully.");
                            loadClasses();
                        } catch(err) {
                            console.error(err);
                            showToast("error", "Error", "Failed to delete class.");
                        }
                    });
                });

                const optionsHtml = classes.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
                
                selectEl.innerHTML = optionsHtml;
                if (modalSelect) modalSelect.innerHTML = optionsHtml;
            } catch(e) {
                console.error("Error loading classes", e);
            }
        }

        $('#btn-create-class')?.addEventListener('click', async () => {
            const className = prompt("Enter Class Name (e.g. CSE3001 - AI):");
            if (!className) return;
            try {
                await createClass({ name: className, teacherId: user.uid, teacherName: user.displayName });
                showToast("success", "Success", "Class created successfully!");
                loadClasses();
            } catch(e) {
                showToast("error", "Error", "Error creating class");
            }
        });

        $('#btn-invite-student')?.addEventListener('click', async () => {
            const select = $('#invite-class-select');
            const emailInput = $('#invite-student-email');
            
            if (!select.value || !emailInput.value) {
                showToast("warning", "Missing Info", "Please select a class and enter a student email.");
                return;
            }

            try {
                const className = select.options[select.selectedIndex].text;
                await createEnrollment({
                    classId: select.value,
                    className: className,
                    teacherId: user.uid,
                    teacherName: user.displayName,
                    studentEmail: emailInput.value.trim(),
                    status: 'pending'
                });
                showToast("success", "Success", `Invitation sent to ${emailInput.value}!`);
                emailInput.value = '';
            } catch(e) {
                console.error(e);
                showToast("error", "Error", "Error sending invitation");
            }
        });

        let pendingSessionType = null;

        $('#btn-start-video')?.addEventListener('click', () => {
            pendingSessionType = 'video';
            $('#class-selector-title').textContent = 'Start Video Class';
            $('#class-selector-modal').style.display = 'flex';
        });

        $('#btn-start-qr')?.addEventListener('click', () => {
            pendingSessionType = 'qr';
            $('#class-selector-title').textContent = 'Start QR Session';
            $('#class-selector-modal').style.display = 'flex';
        });

        $('#btn-cancel-session')?.addEventListener('click', () => {
            $('#class-selector-modal').style.display = 'none';
        });

        $('#btn-confirm-session')?.addEventListener('click', async () => {
            const select = $('#modal-class-select');
            if (!select.value) {
                showToast("warning", "Select Class", "Please select a class to start the session.");
                return;
            }
            
            const classId = select.value;
            const className = select.options[select.selectedIndex].text;
            $('#class-selector-modal').style.display = 'none';

            if (pendingSessionType === 'qr') {
                window.location.hash = `#/attendance?classId=${classId}&className=${encodeURIComponent(className)}`;
                return;
            }

            if (pendingSessionType === 'video') {
                const meetingId = `SmartClassAI_${classId}_${Date.now()}`;
                try {
                    // Register session in DB
                    activeVideoSessionId = await createVideoSession({
                        classId,
                        className,
                        teacherId: user.uid,
                        teacherName: user.displayName,
                        meetingId
                    });
    
                    // Show modal & iframe
                    $('#video-modal').style.display = 'flex';
                    $('#video-modal-title').textContent = `Live: ${className}`;
                    
                    const container = $('#video-iframe-container');
                    container.innerHTML = `
                        <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; text-align:center; padding: 2rem;">
                            <h2 style="color:var(--neon-cyan); margin-bottom: 20px;"><i class="fas fa-video"></i> Video Session Active</h2>
                            <p style="color: var(--color-text-muted); max-width: 400px; margin: 0 auto;">Your secure video room has been generated. Click the button below to open the meeting in a new tab.</p>
                            <a href="https://meet.ffmuc.net/${meetingId}" target="_blank" class="btn btn-primary btn-lg mt-8" style="text-decoration:none; padding: 1rem 3rem;">Enter Video Class</a>
                            <p style="margin-top: 1.5rem; font-size: 12px; color: var(--color-text-muted);">Students will receive a notification to join this exact room.</p>
                        </div>
                    `;
                    
                    showToast("success", "Video Started", "Students are being notified.");
                } catch (err) {
                    console.error(err);
                    showToast("error", "Error", "Failed to start video session");
                }
            }
        });

        $('#btn-end-video')?.addEventListener('click', async () => {
            if(activeVideoSessionId) {
                await endVideoSession(activeVideoSessionId);
                activeVideoSessionId = null;
            }
            $('#video-modal').style.display = 'none';
            $('#video-iframe-container').innerHTML = '';
            showToast("info", "Ended", "Video class ended.");
        });

        loadClasses();
    }

    return { template, init };
}
