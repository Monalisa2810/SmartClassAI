// js/app.js
import { initAuth, logout, onAuthChange } from './firebase/auth.js';
import { $ } from './utils.js';

// Import views
import LoginView from './views/login.js';
import StudentDashboard from './views/studentDashboard.js';
import TeacherDashboard from './views/teacherDashboard.js';
import AttendanceView from './views/attendanceView.js';
import QuizView from './views/quizView.js';
import LeaderboardView from './views/leaderboardView.js';
import AnalyticsView from './views/analyticsView.js';
import AssignmentsView from './views/assignmentsView.js';

// Global state
window.appState = {
    user: null,
    isDemoMode: false
};

function renderLayout(user) {
    if (!user) return;

    // Inject Top Navbar layout
    if (!$('#app-layout')) {
        const layoutHtml = `
            <div id="app-layout" class="app">
                <nav class="navbar">
                    <div class="nav-brand">
                        <div class="brand-dot"></div>
                        <div class="brand-name">SmartClass <span class="brand-accent">AI</span></div>
                    </div>
                    
                    <div class="nav-tabs" id="top-nav-links">
                        <!-- Links injected here -->
                    </div>

                    <div class="nav-meta">
                        <div style="display: flex; align-items: center; gap: 8px; margin-right: 16px;">
                            <span style="font-size: 12px; color: var(--color-text-muted);">Demo</span>
                            <label class="toggle">
                                <input type="checkbox" id="demo-toggle">
                                <div class="toggle-track"></div>
                                <div class="toggle-thumb"></div>
                            </label>
                        </div>
                        <div class="notif-bell" id="notif-bell" style="margin-right: 1rem;">
                            <button class="btn-icon round" style="background: transparent; border: none; color: white; cursor: pointer;">
                                🔔<div class="notif-count hidden" id="notif-count">0</div>
                            </button>
                        </div>
                        <div class="user-profile" id="logout-btn" style="display: flex; align-items: center; gap: 10px; cursor: pointer;">
                            <div class="user-info" style="text-align: right;">
                                <div class="user-name" style="font-size: 14px; font-weight: 600; color: #FFF;">Loading...</div>
                                <div class="user-role" style="font-size: 11px; color: var(--neon-cyan); text-transform: uppercase;">...</div>
                            </div>
                            <div class="user-avatar avatar" style="width: 36px; height: 36px;">
                                <div class="avatar-placeholder">?</div>
                            </div>
                        </div>
                    </div>
                </nav>

                <main id="main-content" class="main-content"></main>
            </div>
        `;
        document.body.innerHTML = layoutHtml;

        $('#logout-btn')?.addEventListener('click', async () => {
            await logout();
            window.location.href = 'login.html';
        });
        $('#demo-toggle')?.addEventListener('change', (e) => {
            window.appState.isDemoMode = e.target.checked;
            loadCurrentPage();
        });
    }

    const currentPath = window.location.pathname;
    const navContainer = $('#top-nav-links');
    
    let navHtml = '';

    if (user.role === 'student') {
        navHtml += `
            <a href="student.html" class="nav-tab ${currentPath.includes('student.html') ? 'active' : ''}">📊 Dashboard</a>
            <a href="attendance.html" class="nav-tab ${currentPath.includes('attendance.html') ? 'active' : ''}">📱 Scan QR</a>
            <a href="quiz.html" class="nav-tab ${currentPath.includes('quiz.html') ? 'active' : ''}">📝 Quizzes</a>
            <a href="assignments.html" class="nav-tab ${currentPath.includes('assignments.html') ? 'active' : ''}">📚 Assignments</a>
            <a href="leaderboard.html" class="nav-tab ${currentPath.includes('leaderboard.html') ? 'active' : ''}">🏆 Leaderboard</a>
        `;
    } else {
        navHtml += `
            <a href="teacher.html" class="nav-tab ${currentPath.includes('teacher.html') ? 'active' : ''}">📊 Dashboard</a>
            <a href="attendance.html" class="nav-tab ${currentPath.includes('attendance.html') ? 'active' : ''}">📹 Sessions</a>
            <a href="quiz.html" class="nav-tab ${currentPath.includes('quiz.html') ? 'active' : ''}">📝 Quizzes</a>
            <a href="assignments.html" class="nav-tab ${currentPath.includes('assignments.html') ? 'active' : ''}">📚 Assignments</a>
            <a href="analytics.html" class="nav-tab ${currentPath.includes('analytics.html') ? 'active' : ''}">📈 Analytics</a>
            <a href="leaderboard.html" class="nav-tab ${currentPath.includes('leaderboard.html') ? 'active' : ''}">🏆 Leaderboard</a>
        `;
    }

    if (user.role === 'admin') {
        navHtml = `
            <a href="admin.html" class="nav-tab ${currentPath.includes('admin.html') ? 'active' : ''}">⚙️ Admin Panel</a>
            <a href="teacher.html" class="nav-tab">👨‍🏫 Teacher View</a>
            <a href="student.html" class="nav-tab">👨‍🎓 Student View</a>
        `;
    }

    navContainer.innerHTML = navHtml;

    // Update User Info
    $('.user-name').textContent = user.displayName.split(' ')[0];
    $('.user-role').textContent = user.role;
    if (user.photoURL) {
        $('.user-avatar').innerHTML = `<img src="${user.photoURL}" alt="User" style="width:100%; height:100%; border-radius:50%; object-fit:cover;">`;
    } else {
        $('.user-avatar').innerHTML = `<div class="avatar-placeholder" style="display:flex; align-items:center; justify-content:center; width:100%; height:100%; font-weight:bold;">${user.displayName[0]}</div>`;
    }
}

async function loadCurrentPage() {
    const path = window.location.pathname;
    const root = $('#main-content') || document.body;
    let viewFunc = null;

    if (path.includes('index.html') || path === '/' || path === '') {
        viewFunc = LoginView;
    } else if (path.includes('student.html')) {
        viewFunc = StudentDashboard;
    } else if (path.includes('teacher.html')) {
        viewFunc = TeacherDashboard;
    } else if (path.includes('attendance.html')) {
        viewFunc = AttendanceView;
    } else if (path.includes('quiz.html')) {
        viewFunc = QuizView;
    } else if (path.includes('assignments.html')) {
        viewFunc = AssignmentsView;
    } else if (path.includes('leaderboard.html')) {
        viewFunc = LeaderboardView;
    } else if (path.includes('analytics.html')) {
        viewFunc = AnalyticsView;
    } else if (path.includes('admin.html')) {
        // Dynamic import to avoid loading admin for everyone
        const { default: AdminDashboard } = await import('./views/adminDashboard.js');
        viewFunc = AdminDashboard;
    } else {
        // Fallback / index
        window.location.href = 'index.html';
        return;
    }

    try {
        const { template, init } = await viewFunc();
        root.innerHTML = `<div class="view-enter">${template}</div>`;
        if (init) await init();
    } catch (e) {
        console.error(e);
        root.innerHTML = `<h2>Error Loading Page</h2><p>${e.message}</p>`;
    }
}

function initApp() {
    onAuthChange((user) => {
        window.appState.user = user;
        const isLoginPage = window.location.pathname.includes('index.html') || window.location.pathname === '/' || window.location.pathname === '';
        
        if (user) {
            if (isLoginPage) {
                if (user.role === 'teacher') window.location.href = 'teacher.html';
                else if (user.role === 'admin') window.location.href = 'admin.html';
                else window.location.href = 'student.html';
                return;
            }
            renderLayout(user);
            loadCurrentPage();
        } else {
            if (!isLoginPage) {
                window.location.href = 'index.html';
            } else {
                loadCurrentPage();
            }
        }
    });

    initAuth();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}
