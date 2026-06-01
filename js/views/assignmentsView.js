// js/views/assignmentsView.js
import { $, $$, showToast } from '../utils.js';

export default async function AssignmentsView() {
    const user = window.appState?.user;
    if (!user) return { template: '' };

    const isTeacher = user.role === 'teacher' || user.role === 'admin';

    // File to Base64 utility
    const fileToBase64 = (file) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    });

    const teacherTemplate = `
        <div class="section-header animate-fade-in-down">
            <div>
                <h2>Assignments Manager</h2>
                <div class="section-subtitle">Create and review class-specific assignments</div>
            </div>
        </div>

        <div class="grid grid-2 stagger-1 animate-fade-in-up">
            <!-- Create Assignment Card -->
            <div class="card">
                <div class="section-header">
                    <h2>Create New Assignment</h2>
                </div>
                <div class="form-group">
                    <label class="form-label">Assignment Title</label>
                    <input type="text" id="assign-title" class="form-input" placeholder="e.g. Chapter 4 Homework">
                </div>
                <div class="form-group mt-2">
                    <label class="form-label">Instructions / Description</label>
                    <textarea id="assign-desc" class="form-input" rows="3" placeholder="Provide details..."></textarea>
                </div>
                <div class="form-group mt-2">
                    <label class="form-label">Select Class</label>
                    <select id="assign-class-select" class="form-input w-full">
                        <option value="">Loading classes...</option>
                    </select>
                </div>
                <div class="form-group mt-2">
                    <label class="form-label">Attach File (Optional, max 1MB for prototype)</label>
                    <input type="file" id="assign-file" class="form-input" style="padding: 10px;">
                </div>
                <button id="btn-create-assignment" class="btn btn-primary w-full mt-4">Assign to Class</button>
            </div>

            <!-- Active Assignments List -->
            <div class="card">
                <div class="section-header">
                    <h2>Active Assignments</h2>
                </div>
                <div id="teacher-assignments-list" style="display: flex; flex-direction: column; gap: 10px; max-height: 400px; overflow-y: auto;">
                    <div style="text-align: center; color: var(--color-text-muted);">Loading...</div>
                </div>
            </div>
        </div>
        
        <!-- Submissions Modal -->
        <div id="submissions-modal" class="modal" style="display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.8); z-index: 1000; align-items: center; justify-content: center; backdrop-filter: blur(10px);">
            <div class="card" style="width: 100%; max-width: 600px; max-height: 80vh; overflow-y: auto; padding: 2rem; border: 1px solid var(--neon-cyan); box-shadow: 0 0 30px rgba(0,240,255,0.2);">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                    <h3 id="modal-sub-title" style="color: var(--neon-cyan); margin: 0;">Submissions</h3>
                    <button id="btn-close-subs" class="btn btn-sm btn-outline">Close</button>
                </div>
                <div id="submissions-list" style="display: flex; flex-direction: column; gap: 10px;">
                    Loading...
                </div>
            </div>
        </div>
    `;

    const studentTemplate = `
        <div class="section-header animate-fade-in-down">
            <div>
                <h2>My Assignments</h2>
                <div class="section-subtitle">View tasks and submit your solutions</div>
            </div>
        </div>

        <div class="card animate-fade-in-up">
            <div id="student-assignments-list" style="display: flex; flex-direction: column; gap: 1rem;">
                <div style="text-align: center; color: var(--color-text-muted); padding: 2rem;">Loading assignments...</div>
            </div>
        </div>
        
        <!-- Submit Modal -->
        <div id="submit-modal" class="modal" style="display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.8); z-index: 1000; align-items: center; justify-content: center; backdrop-filter: blur(10px);">
            <div class="card" style="width: 100%; max-width: 400px; padding: 2rem; border: 1px solid var(--neon-cyan); box-shadow: 0 0 30px rgba(0,240,255,0.2);">
                <h3 id="submit-modal-title" style="margin-bottom: 1rem; color: var(--neon-cyan);">Submit Solution</h3>
                <p style="color: var(--color-text-muted); margin-bottom: 1rem;">Upload your solution file for this assignment.</p>
                <input type="file" id="submit-file" class="form-input w-full" style="padding: 10px; margin-bottom: 1.5rem;">
                <div style="display: flex; gap: 1rem; justify-content: flex-end;">
                    <button id="btn-cancel-submit" class="btn btn-outline">Cancel</button>
                    <button id="btn-confirm-submit" class="btn btn-primary">Upload Solution</button>
                </div>
            </div>
        </div>
    `;

    async function init() {
        const { getTeacherClasses, createAssignment, getTeacherAssignments, getAssignmentsByClasses, getStudentEnrollmentsByEmail, submitAssignmentSolution, getAssignmentSubmissions } = await import('../firebase/firestore.js');

        if (isTeacher) {
            // Load Classes for Dropdown
            try {
                const classes = await getTeacherClasses(user.uid);
                const selectEl = $('#assign-class-select');
                if (selectEl && classes.length > 0) {
                    selectEl.innerHTML = '<option value="">-- Select a Class --</option>';
                    classes.forEach(c => {
                        selectEl.innerHTML += \`<option value="\${c.id}">\${c.name}</option>\`;
                    });
                } else if (selectEl) {
                    selectEl.innerHTML = '<option value="">No classes found</option>';
                }
            } catch(e) { console.error(e); }

            // Load Assignments
            const loadTeacherAssignments = async () => {
                const listEl = $('#teacher-assignments-list');
                if (!listEl) return;
                
                try {
                    const assignments = await getTeacherAssignments(user.uid);
                    if (assignments.length === 0) {
                        listEl.innerHTML = '<div style="text-align: center; color: var(--color-text-muted); padding: 1rem;">No active assignments.</div>';
                        return;
                    }
                    
                    listEl.innerHTML = assignments.map(a => \`
                        <div class="card bg-surface" style="padding: 1rem; display: flex; flex-direction: column; gap: 0.5rem; border: 1px solid rgba(255,255,255,0.1);">
                            <div style="display: flex; justify-content: space-between;">
                                <strong style="color: #FFF;">\${a.title}</strong>
                                <span style="font-size: 11px; color: var(--color-text-muted);">\${new Date(a.createdAt).toLocaleDateString()}</span>
                            </div>
                            <div style="font-size: 12px; color: var(--color-text-muted);">Class ID: \${a.classId}</div>
                            \${a.fileName ? \`<a href="\${a.fileBase64}" download="\${a.fileName}" style="font-size: 12px; color: var(--neon-cyan); text-decoration: none;"><i class="fas fa-paperclip"></i> \${a.fileName}</a>\` : ''}
                            <button class="btn btn-sm btn-outline mt-2 view-subs-btn" data-id="\${a.id}" data-title="\${a.title}">View Submissions</button>
                        </div>
                    \`).join('');

                    // Bind View Submission buttons
                    document.querySelectorAll('.view-subs-btn').forEach(btn => {
                        btn.addEventListener('click', async (e) => {
                            const assignId = e.target.dataset.id;
                            $('#modal-sub-title').textContent = 'Submissions for: ' + e.target.dataset.title;
                            $('#submissions-modal').style.display = 'flex';
                            $('#submissions-list').innerHTML = 'Loading...';
                            
                            try {
                                const subs = await getAssignmentSubmissions(assignId);
                                if (subs.length === 0) {
                                    $('#submissions-list').innerHTML = 'No submissions yet.';
                                } else {
                                    $('#submissions-list').innerHTML = subs.map(sub => \`
                                        <div style="padding: 10px; border-bottom: 1px solid rgba(255,255,255,0.1); display: flex; justify-content: space-between; align-items: center;">
                                            <div>
                                                <div style="font-weight: 600; color: #FFF;">\${sub.studentName}</div>
                                                <div style="font-size: 11px; color: var(--color-text-muted);">\${new Date(sub.submittedAt).toLocaleString()}</div>
                                            </div>
                                            <a href="\${sub.fileBase64}" download="\${sub.fileName}" class="btn btn-sm btn-accent">Download</a>
                                        </div>
                                    \`).join('');
                                }
                            } catch(err) {
                                $('#submissions-list').innerHTML = '<div class="text-danger">Failed to load submissions.</div>';
                            }
                        });
                    });
                } catch(e) {
                    listEl.innerHTML = '<div class="text-danger">Failed to load assignments</div>';
                }
            };

            loadTeacherAssignments();

            // Create Assignment Logic
            $('#btn-create-assignment')?.addEventListener('click', async () => {
                const title = $('#assign-title').value.trim();
                const desc = $('#assign-desc').value.trim();
                const classId = $('#assign-class-select').value;
                const fileInput = $('#assign-file');
                
                if (!title || !classId) {
                    showToast('warning', 'Missing Info', 'Title and Class are required.');
                    return;
                }

                let fileBase64 = null;
                let fileName = null;

                if (fileInput.files && fileInput.files[0]) {
                    const file = fileInput.files[0];
                    if (file.size > 1048576 * 2) { // 2MB max for prototype
                        showToast('error', 'File too large', 'Max file size is 2MB for prototype storage.');
                        return;
                    }
                    fileName = file.name;
                    fileBase64 = await fileToBase64(file);
                }

                try {
                    await createAssignment({
                        teacherId: user.uid,
                        classId: classId,
                        title: title,
                        description: desc,
                        fileName: fileName,
                        fileBase64: fileBase64
                    });
                    
                    showToast('success', 'Assigned!', 'Assignment successfully created.');
                    $('#assign-title').value = '';
                    $('#assign-desc').value = '';
                    $('#assign-file').value = '';
                    loadTeacherAssignments();
                } catch(e) {
                    console.error(e);
                    showToast('error', 'Error', 'Failed to create assignment.');
                }
            });

            $('#btn-close-subs')?.addEventListener('click', () => {
                $('#submissions-modal').style.display = 'none';
            });

        } else {
            // STUDENT LOGIC
            let pendingSubmitAssignmentId = null;

            const loadStudentAssignments = async () => {
                const listEl = $('#student-assignments-list');
                if (!listEl) return;
                
                try {
                    const enrollments = await getStudentEnrollmentsByEmail(user.email);
                    const classIds = enrollments.map(e => e.classId);
                    
                    const assignments = await getAssignmentsByClasses(classIds);
                    if (assignments.length === 0) {
                        listEl.innerHTML = '<div style="text-align: center; color: var(--color-text-muted); padding: 2rem;">No assignments currently due. You are all caught up! 🎉</div>';
                        return;
                    }

                    listEl.innerHTML = assignments.map(a => \`
                        <div class="card bg-surface" style="padding: 1.5rem; display: flex; flex-direction: column; gap: 0.8rem; border: 1px solid rgba(0,240,255,0.1);">
                            <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                                <div>
                                    <h3 style="margin:0; color: #FFF;">\${a.title}</h3>
                                    <div style="font-size: 12px; color: var(--color-text-muted); margin-top: 4px;">Posted: \${new Date(a.createdAt).toLocaleDateString()}</div>
                                </div>
                            </div>
                            <p style="color: var(--color-text-muted); font-size: 14px; margin:0;">\${a.description || 'No additional instructions.'}</p>
                            
                            \${a.fileName ? \`
                                <div style="margin-top: 5px;">
                                    <a href="\${a.fileBase64}" download="\${a.fileName}" class="btn btn-sm btn-outline" style="border-style: dashed; color: var(--neon-cyan);">
                                        <i class="fas fa-download"></i> Download Attached File (\${a.fileName})
                                    </a>
                                </div>
                            \` : ''}
                            
                            <div style="margin-top: 10px;">
                                <button class="btn btn-sm btn-accent open-submit-modal" data-id="\${a.id}" data-title="\${a.title}">Upload Submission</button>
                            </div>
                        </div>
                    \`).join('');

                    document.querySelectorAll('.open-submit-modal').forEach(btn => {
                        btn.addEventListener('click', (e) => {
                            pendingSubmitAssignmentId = e.target.dataset.id;
                            $('#submit-modal-title').textContent = 'Submit: ' + e.target.dataset.title;
                            $('#submit-modal').style.display = 'flex';
                        });
                    });

                } catch(e) {
                    console.error(e);
                    listEl.innerHTML = '<div class="text-danger" style="text-align:center;">Failed to load assignments.</div>';
                }
            };

            loadStudentAssignments();

            $('#btn-cancel-submit')?.addEventListener('click', () => {
                $('#submit-modal').style.display = 'none';
                pendingSubmitAssignmentId = null;
                $('#submit-file').value = '';
            });

            $('#btn-confirm-submit')?.addEventListener('click', async () => {
                if (!pendingSubmitAssignmentId) return;
                const fileInput = $('#submit-file');
                
                if (!fileInput.files || !fileInput.files[0]) {
                    showToast('warning', 'No file', 'Please select a file to submit.');
                    return;
                }

                const file = fileInput.files[0];
                if (file.size > 1048576 * 2) {
                    showToast('error', 'File too large', 'Max file size is 2MB for prototype.');
                    return;
                }

                const btn = $('#btn-confirm-submit');
                btn.disabled = true;
                btn.textContent = 'Uploading...';

                try {
                    const fileBase64 = await fileToBase64(file);
                    
                    await submitAssignmentSolution({
                        assignmentId: pendingSubmitAssignmentId,
                        studentId: user.uid,
                        studentName: user.displayName,
                        fileName: file.name,
                        fileBase64: fileBase64
                    });
                    
                    showToast('success', 'Submitted!', 'Your solution has been uploaded.');
                    $('#submit-modal').style.display = 'none';
                    $('#submit-file').value = '';
                } catch(e) {
                    console.error(e);
                    showToast('error', 'Error', 'Failed to upload solution.');
                } finally {
                    btn.disabled = false;
                    btn.textContent = 'Upload Solution';
                    pendingSubmitAssignmentId = null;
                }
            });
        }
    }

    return {
        template: isTeacher ? teacherTemplate : studentTemplate,
        init
    };
}
