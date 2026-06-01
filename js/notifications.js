// js/notifications.js
// Smart Notifications System

import { addNotification, getUserNotifications, markNotificationRead, onNotificationsUpdate } from './firebase/firestore.js';
import { $, showToast, timeAgo } from './utils.js';

export const NotificationSystem = (() => {

    let unsubscribe = null;

    /**
     * Send a notification to a user
     */
    async function notifyUser(userId, type, title, message, icon) {
        if (window.appState?.isDemoMode) return;
        
        await addNotification({
            userId,
            type,
            title,
            message,
            icon
        });
    }

    /**
     * Start listening to notifications for current user
     */
    function init(userId) {
        if (unsubscribe) unsubscribe();

        unsubscribe = onNotificationsUpdate(userId, (notifs) => {
            renderBell(notifs);
        });
    }

    function cleanup() {
        if (unsubscribe) {
            unsubscribe();
            unsubscribe = null;
        }
    }

    /**
     * Render bell and dropdown
     */
    function renderBell(notifs) {
        const countEl = $('#notif-count');
        const dropdownEl = $('#notif-dropdown');
        
        if (!countEl || !dropdownEl) return;

        const unreadCount = notifs.filter(n => !n.read).length;
        
        if (unreadCount > 0) {
            countEl.textContent = unreadCount > 9 ? '9+' : unreadCount;
            countEl.classList.remove('hidden');
        } else {
            countEl.classList.add('hidden');
        }

        if (notifs.length === 0) {
            dropdownEl.innerHTML = `
                <div style="padding: var(--space-6); text-align: center; color: var(--color-text-muted);">
                    <div style="font-size: 2rem; margin-bottom: 8px;">📭</div>
                    No new notifications
                </div>
            `;
            return;
        }

        dropdownEl.innerHTML = notifs.map(n => `
            <div class="notif-item ${!n.read ? 'unread' : ''}" data-id="${n.id}">
                <div class="notif-icon-wrap" style="background: ${getIconBg(n.type)}">${n.icon}</div>
                <div class="notif-text">
                    <div class="notif-title">${n.title}</div>
                    <div style="font-size: 11px; color: var(--color-text-muted); margin-top: 2px;">${n.message}</div>
                    <div class="notif-time">${timeAgo(n.createdAt)}</div>
                </div>
            </div>
        `).join('');

        // Attach click handlers to mark read
        dropdownEl.querySelectorAll('.notif-item.unread').forEach(el => {
            el.addEventListener('click', async () => {
                const id = el.dataset.id;
                await markNotificationRead(id);
                el.classList.remove('unread');
            });
        });
    }

    function getIconBg(type) {
        switch(type) {
            case 'quiz': return 'var(--color-info-bg)';
            case 'badge': return 'rgba(255, 215, 0, 0.2)';
            case 'risk': return 'var(--color-danger-bg)';
            case 'score': return 'var(--color-success-bg)';
            default: return 'var(--glass-bg)';
        }
    }

    // Toggle dropdown globally
    document.addEventListener('click', (e) => {
        const bell = $('#notif-bell');
        const dropdown = $('#notif-dropdown');
        
        if (!bell || !dropdown) return;

        if (bell.contains(e.target)) {
            dropdown.classList.toggle('open');
        } else {
            dropdown.classList.remove('open');
        }
    });

    return {
        notifyUser,
        init,
        cleanup
    };
})();
