// js/views/adminDashboard.js
import { getAllUsers, createOrUpdateUser, deleteUser } from '../firebase/firestore.js';
import { $, $$, showToast } from '../utils.js';

export default async function AdminDashboard() {
    const user = window.appState?.user;
    if (!user) return { template: '' };

    // Fetch live system data
    let allUsers = await getAllUsers();
    
    const students = allUsers.filter(u => u.role === 'student');
    const teachers = allUsers.filter(u => u.role === 'teacher');
    const admins = allUsers.filter(u => u.role === 'admin');

    const renderUserRows = () => allUsers.map(u => `
        <tr data-uid="${u.uid}">
            <td><div style="font-weight: 600; color: #FFF;">${u.displayName}</div></td>
            <td style="color: var(--color-text-muted); font-size: 12px;">${u.email}</td>
            <td>
                <span class="role-badge ${u.role}">${u.role}</span>
            </td>
            <td>
                <button class="btn btn-sm btn-outline edit-user-btn" data-uid="${u.uid}" style="margin-right: 4px;">Edit</button>
                <button class="btn btn-sm btn-danger delete-user-btn" data-uid="${u.uid}">Delete</button>
            </td>
        </tr>
    `).join('');

    const template = `
        <div class="dashboard-greeting animate-fade-in-down">
            <h1>System <span class="text-gradient">Administration</span></h1>
            <p>Vellore Institute of Technology - Global Overview</p>
        </div>

        <div class="stats-grid stagger-1 animate-fade-in-up mt-6">
            <div class="stat-card metric-card">
                <div class="metric-label"><i class="fas fa-user-graduate"></i> Total Students</div>
                <div class="metric-value text-gradient">${students.length}</div>
                <div class="metric-sub text-success">Active accounts</div>
            </div>
            
            <div class="stat-card metric-card">
                <div class="metric-label"><i class="fas fa-chalkboard-teacher"></i> Total Faculty</div>
                <div class="metric-value" style="color: var(--neon-cyan);">${teachers.length}</div>
                <div class="metric-sub text-info">Registered instructors</div>
            </div>
            
            <div class="stat-card metric-card">
                <div class="metric-label"><i class="fas fa-shield-alt"></i> System Admins</div>
                <div class="metric-value" style="color: var(--neon-gold);">${admins.length}</div>
                <div class="metric-sub">Privileged access</div>
            </div>
            
            <div class="stat-card metric-card">
                <div class="metric-label"><i class="fas fa-server"></i> System Health</div>
                <div class="metric-value" style="color: var(--neon-green);">100%</div>
                <div class="metric-sub text-success">All services operational</div>
            </div>
        </div>

        <div class="grid grid-2 stagger-2 animate-fade-in-up mt-6">
            <div class="card" style="grid-column: span 2;">
                <div class="section-header">
                    <h2>User Management</h2>
                    <button class="btn btn-sm btn-primary" id="btn-add-user">+ Add User</button>
                </div>
                <div class="table-wrapper" style="max-height: 400px; overflow-y: auto;">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Role</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody id="admin-user-list">
                            ${renderUserRows()}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        <!-- User Modal -->
        <div id="user-modal" class="hidden" style="position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.8); display: flex; align-items: center; justify-content: center; z-index: 1000; display: none;">
            <div class="card" style="width: 100%; max-width: 400px; background: var(--bg-surface); padding: 2rem;">
                <h2 id="user-modal-title" style="margin-bottom: 1.5rem;">Add User</h2>
                <input type="hidden" id="user-modal-uid">
                
                <div class="input-group mb-4">
                    <label>Name</label>
                    <input type="text" id="user-modal-name" class="input" placeholder="e.g. John Doe">
                </div>
                <div class="input-group mb-4">
                    <label>Email</label>
                    <input type="email" id="user-modal-email" class="input" placeholder="john@example.com">
                </div>
                <div class="input-group mb-4">
                    <label>Role</label>
                    <select id="user-modal-role" class="input">
                        <option value="student">Student</option>
                        <option value="teacher">Teacher</option>
                        <option value="admin">Admin</option>
                    </select>
                </div>
                
                <div style="display: flex; gap: 1rem; margin-top: 1.5rem;">
                    <button class="btn btn-outline" id="btn-user-cancel" style="flex: 1;">Cancel</button>
                    <button class="btn btn-primary" id="btn-user-save" style="flex: 1;">Save</button>
                </div>
            </div>
        </div>
    `;

    async function init() {
        const modal = $('#user-modal');
        const listBody = $('#admin-user-list');

        const openModal = (user = null) => {
            if (user) {
                $('#user-modal-title').textContent = 'Edit User';
                $('#user-modal-uid').value = user.uid;
                $('#user-modal-name').value = user.displayName;
                $('#user-modal-email').value = user.email;
                $('#user-modal-role').value = user.role;
            } else {
                $('#user-modal-title').textContent = 'Add User';
                $('#user-modal-uid').value = '';
                $('#user-modal-name').value = '';
                $('#user-modal-email').value = '';
                $('#user-modal-role').value = 'student';
            }
            modal.style.display = 'flex';
        };

        const closeModal = () => {
            modal.style.display = 'none';
        };

        $('#btn-add-user')?.addEventListener('click', () => openModal());
        $('#btn-user-cancel')?.addEventListener('click', () => closeModal());

        $('#btn-user-save')?.addEventListener('click', async () => {
            const uid = $('#user-modal-uid').value || 'mock_uid_' + Date.now();
            const name = $('#user-modal-name').value;
            const email = $('#user-modal-email').value;
            const role = $('#user-modal-role').value;

            if (!name || !email) {
                showToast('warning', 'Missing Info', 'Please enter name and email.');
                return;
            }

            try {
                await createOrUpdateUser(uid, {
                    displayName: name,
                    email: email,
                    role: role,
                    // If it's a new user, add default points
                    ...(!$('#user-modal-uid').value && { points: 0, badges: [] })
                });
                
                showToast('success', 'Saved', 'User saved successfully.');
                closeModal();
                
                // Refresh list
                allUsers = await getAllUsers();
                listBody.innerHTML = renderUserRows();
                bindTableEvents();
            } catch (e) {
                showToast('error', 'Error', 'Failed to save user.');
                console.error(e);
            }
        });

        const bindTableEvents = () => {
            $$('.edit-user-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const uid = e.target.getAttribute('data-uid');
                    const u = allUsers.find(x => x.uid === uid);
                    if (u) openModal(u);
                });
            });

            $$('.delete-user-btn').forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    const uid = e.target.getAttribute('data-uid');
                    if (confirm('Are you sure you want to delete this user?')) {
                        try {
                            await deleteUser(uid);
                            showToast('success', 'Deleted', 'User removed.');
                            allUsers = await getAllUsers();
                            listBody.innerHTML = renderUserRows();
                            bindTableEvents();
                        } catch(err) {
                            showToast('error', 'Error', 'Failed to delete user.');
                        }
                    }
                });
            });
        };

        bindTableEvents();
    }

    return { template, init };
}
