// js/utils.js — Helper Utilities

// ── Date/Time Formatting ──────────────────────────────────
export function formatDate(timestamp) {
    return new Date(timestamp).toLocaleDateString('en-IN', {
        day: 'numeric', month: 'short', year: 'numeric'
    });
}

export function formatTime(timestamp) {
    return new Date(timestamp).toLocaleTimeString('en-IN', {
        hour: '2-digit', minute: '2-digit'
    });
}

export function formatDateTime(timestamp) {
    return `${formatDate(timestamp)} ${formatTime(timestamp)}`;
}

export function timeAgo(timestamp) {
    const seconds = Math.floor((Date.now() - timestamp) / 1000);
    if (seconds < 60) return 'just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
    return formatDate(timestamp);
}

// ── Math Helpers ──────────────────────────────────────────
export function percentage(value, total) {
    if (total === 0) return 0;
    return Math.round((value / total) * 100);
}

export function clamp(val, min, max) {
    return Math.min(Math.max(val, min), max);
}

export function average(arr) {
    if (arr.length === 0) return 0;
    return arr.reduce((a, b) => a + b, 0) / arr.length;
}

// ── Color Interpolation ──────────────────────────────────
export function heatmapColor(percent) {
    if (percent >= 90) return 'var(--heatmap-100)';
    if (percent >= 70) return 'var(--heatmap-80)';
    if (percent >= 50) return 'var(--heatmap-60)';
    if (percent >= 30) return 'var(--heatmap-40)';
    if (percent >= 10) return 'var(--heatmap-20)';
    return 'var(--heatmap-0)';
}

export function heatmapLevel(percent) {
    if (percent >= 90) return 5;
    if (percent >= 70) return 4;
    if (percent >= 50) return 3;
    if (percent >= 30) return 2;
    if (percent >= 10) return 1;
    return 0;
}

export function riskClass(score) {
    if (score >= 60) return 'risk-high';
    if (score >= 30) return 'risk-medium';
    return 'risk-low';
}

export function riskLabel(score) {
    if (score >= 60) return 'High Risk';
    if (score >= 30) return 'Medium';
    return 'Low Risk';
}

// ── DOM Helpers ──────────────────────────────────────────
export function $(selector) {
    return document.querySelector(selector);
}

export function $$(selector) {
    return document.querySelectorAll(selector);
}

export function createElement(tag, className, innerHTML) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (innerHTML) el.innerHTML = innerHTML;
    return el;
}

// ── Debounce ─────────────────────────────────────────────
export function debounce(fn, delay = 300) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
    };
}

// ── ID Generators ────────────────────────────────────────
export function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

export function generateSessionCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    const rand4 = () => Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    const date = new Date();
    const mmdd = String(date.getMonth() + 1).padStart(2, '0') + String(date.getDate()).padStart(2, '0');
    return `SC-OB2-${mmdd}-${rand4()}`;
}

// ── Initials from name ───────────────────────────────────
export function getInitials(name) {
    if (!name) return '?';
    return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

export function initials(name) {
    return getInitials(name);
}

// ── Ordinal (1st, 2nd, 3rd...) ───────────────────────────
export function ordinal(n) {
    const s = ["th","st","nd","rd"];
    const v = n % 100;
    return n + (s[(v-20)%10] || s[v] || s[0]);
}

// ── Truncate text ────────────────────────────────────────
export function truncate(str, max = 40) {
    if (!str || str.length <= max) return str;
    return str.slice(0, max) + '…';
}

// ── Toast system ─────────────────────────────────────────
let toastContainer = null;

function ensureToastContainer() {
    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.className = 'toast-container';
        toastContainer.id = 'toast-container';
        document.body.appendChild(toastContainer);
    }
    return toastContainer;
}

export function showToast(type, title, message = '', duration = 4000) {
    const container = ensureToastContainer();
    const icons = {
        success: '✓',
        warning: '⚠',
        error: '✕',
        info: 'ℹ'
    };

    const toast = createElement('div', `toast ${type}`, `
        <div class="toast-icon">${icons[type] || 'ℹ'}</div>
        <div class="toast-content">
            <div class="toast-title">${title}</div>
            ${message ? `<div class="toast-message">${message}</div>` : ''}
        </div>
    `);

    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('toast-exit');
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

// ── Confetti effect ──────────────────────────────────────
export function showConfetti(count = 50) {
    const container = createElement('div', 'confetti-container');
    document.body.appendChild(container);

    const colors = ['#667eea', '#764ba2', '#06d6a0', '#ffd166', '#ef476f', '#118ab2'];

    for (let i = 0; i < count; i++) {
        const piece = createElement('div', 'confetti-piece');
        piece.style.left = Math.random() * 100 + '%';
        piece.style.animationDelay = Math.random() * 2 + 's';
        piece.style.animationDuration = (2 + Math.random() * 2) + 's';
        piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '0';
        piece.style.transform = `rotate(${Math.random() * 360}deg)`;
        container.appendChild(piece);
    }

    setTimeout(() => container.remove(), 5000);
}

// ── Chart.js color scheme ────────────────────────────────
export const chartColors = {
    primary: 'rgba(102, 126, 234, 1)',
    primaryBg: 'rgba(102, 126, 234, 0.15)',
    accent: 'rgba(6, 214, 160, 1)',
    accentBg: 'rgba(6, 214, 160, 0.15)',
    danger: 'rgba(239, 71, 111, 1)',
    dangerBg: 'rgba(239, 71, 111, 0.15)',
    warning: 'rgba(255, 209, 102, 1)',
    warningBg: 'rgba(255, 209, 102, 0.15)',
    info: 'rgba(17, 138, 178, 1)',
    infoBg: 'rgba(17, 138, 178, 0.15)',
    gridColor: 'rgba(255,255,255,0.05)',
    textColor: '#94a3b8',
    palette: [
        'rgba(102, 126, 234, 0.8)',
        'rgba(6, 214, 160, 0.8)',
        'rgba(239, 71, 111, 0.8)',
        'rgba(255, 209, 102, 0.8)',
        'rgba(17, 138, 178, 0.8)',
        'rgba(118, 75, 162, 0.8)',
        'rgba(240, 147, 251, 0.8)'
    ]
};

// ── Chart.js defaults ────────────────────────────────────
export function setupChartDefaults(Chart) {
    Chart.defaults.color = chartColors.textColor;
    Chart.defaults.borderColor = chartColors.gridColor;
    Chart.defaults.font.family = "'Inter', sans-serif";
    Chart.defaults.plugins.legend.labels.usePointStyle = true;
    Chart.defaults.plugins.legend.labels.padding = 16;
    Chart.defaults.plugins.tooltip.backgroundColor = '#1e293b';
    Chart.defaults.plugins.tooltip.borderColor = 'rgba(255,255,255,0.1)';
    Chart.defaults.plugins.tooltip.borderWidth = 1;
    Chart.defaults.plugins.tooltip.cornerRadius = 8;
    Chart.defaults.plugins.tooltip.padding = 12;
    Chart.defaults.plugins.tooltip.titleFont = { weight: '600' };
    Chart.defaults.scale.grid = { color: chartColors.gridColor };
}