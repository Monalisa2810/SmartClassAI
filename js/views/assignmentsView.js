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
                <h2 style="display: flex; align-items: center; gap: 10px;"><i class="fas fa-tasks" style="color: var(--neon-cyan);"></i> Assignments Manager</h2>
                <div class="section-subtitle">Create, distribute, and track class assignments</div>
            </div>
        </div>

        <div class="grid grid-2 stagger-1 animate-fade-in-up">
            <!-- Create Assignment Card -->
            <div class="card" style="border-top: 3px solid var(--neon-cyan);">
                <div class="card-title">
                    <i class="fas fa-plus-circle"></i> Create New Assignment
                </div>
                <div class="form-group">
                    <label class="form-label"><i class="fas fa-heading"></i> Assignment Title</label>
                    <input type="text" id="assign-title" class="form-input" placeholder="e.g. Chapter 4 Homework" autocomplete="off">
                </div>
                <div class="form-group mt-2">
                    <label class="form-label"><i class="fas fa-align-left"></i> Instructions / Description</label>
                    <textarea id="assign-desc" class="form-input" rows="4" placeholder="Provide detailed instructions for the students..."></textarea>
                </div>
                <div class="form-group mt-2">
                    <label class="form-label"><i class="fas fa-users"></i> Select Class</label>
                    <div style="position: relative;">
                        <select id="assign-class-select" class="form-input w-full" style="appearance: none; cursor: pointer;">
                            <option value="">Loading classes...</option>
                        </select>
                        <i class="fas fa-chevron-down" style="position: absolute; right: 15px; top: 15px; color: var(--neon-cyan); pointer-events: none;"></i>
                    </div>
                </div>
                <div class="form-group mt-2">
                    <label class="form-label"><i class="fas fa-paperclip"></i> Attach File (Max 2MB)</label>
                    <div style="position: relative; overflow: hidden; display: inline-block; width: 100%;">
                        <button class="btn btn-outline w-full" style="pointer-events: none; text-align: left; justify-content: flex-start; padding: 12px 16px;">
                            <i class="fas fa-upload" style="margin-right: 8px;"></i> <span id="file-chosen-text">Choose a file...</span>
                        </button>
                        <input type="file" id="assign-file" style="position: absolute; left: 0; top: 0; opacity: 0; cursor: pointer; height: 100%; width: 100%;">
                    </div>
                </div>
                <button id="btn-create-assignment" class="btn btn-primary w-full mt-4" style="padding: 14px; font-size: 15px;">
                    <i class="fas fa-paper-plane"></i> Publish Assignment
                </button>
            </div>

            <!-- Active Assignments List -->
            <div class="card" style="border-top: 3px solid var(--neon-gold); display: flex; flex-direction: column;">
                <div class="card-title">
                    <i class="fas fa-list-alt" style="color: var(--neon-gold);"></i> Active Assignments
                </div>
                <div id="teacher-assignments-list" style="display: flex; flex-direction: column; gap: 15px; max-height: 550px; overflow-y: auto; padding-right: 5px; flex-grow: 1;">
                    <div style="text-align: center; color: var(--color-text-muted); padding: 4rem;">
                        <i class="fas fa-circle-notch fa-spin fa-2x" style="color: var(--neon-cyan); margin-bottom: 15px;"></i>
                        <p>Loading assignments...</p>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Submissions Modal -->
        <div id="submissions-modal" class="modal" style="display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.85); z-index: 1000; align-items: center; justify-content: center; backdrop-filter: blur(10px);">
            <div class="card animate-fade-in-up" style="width: 100%; max-width: 700px; max-height: 85vh; overflow-y: auto; padding: 0; border: 1px solid var(--neon-cyan); box-shadow: 0 0 40px rgba(0,240,255,0.15);">
                <div style="position: sticky; top: 0; background: var(--glass-bg); backdrop-filter: var(--glass-blur); padding: 20px 25px; border-bottom: 1px solid rgba(255,255,255,0.1); display: flex; justify-content: space-between; align-items: center; z-index: 10;">
                    <h3 id="modal-sub-title" style="color: var(--neon-cyan); margin: 0; font-size: 18px; display: flex; align-items: center; gap: 10px;">
                        <i class="fas fa-inbox"></i> Submissions
                    </h3>
                    <button id="btn-close-subs" class="btn btn-sm btn-outline" style="border-radius: 50%; width: 36px; height: 36px; padding: 0; display: flex; align-items: center; justify-content: center;">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div id="submissions-list" style="padding: 25px; display: flex; flex-direction: column; gap: 15px;">
                    <div style="text-align: center; padding: 4rem;"><i class="fas fa-circle-notch fa-spin fa-2x" style="color: var(--neon-cyan);"></i></div>
                </div>
            </div>
        </div>
    `;

    const studentTemplate = `
        <div class="section-header animate-fade-in-down">
            <div>
                <h2 style="display: flex; align-items: center; gap: 10px;"><i class="fas fa-book-open" style="color: var(--neon-green);"></i> My Assignments</h2>
                <div class="section-subtitle">View your tasks, download materials, and submit solutions</div>
            </div>
        </div>

        <div id="student-assignments-list" class="grid grid-2 stagger-1 animate-fade-in-up" style="gap: 20px;">
            <div style="grid-column: 1 / -1; text-align: center; color: var(--color-text-muted); padding: 4rem; background: var(--glass-bg); border-radius: var(--radius-lg); border: 1px dashed rgba(255,255,255,0.1);">
                <i class="fas fa-circle-notch fa-spin fa-3x" style="color: var(--neon-green); margin-bottom: 20px;"></i>
                <p style="font-size: 16px;">Loading your assignments...</p>
            </div>
        </div>
        
        <!-- Submit Modal -->
        <div id="submit-modal" class="modal" style="display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.85); z-index: 1000; align-items: center; justify-content: center; backdrop-filter: blur(10px);">
            <div class="card animate-fade-in-up" style="width: 100%; max-width: 450px; padding: 30px; border: 1px solid var(--neon-green); box-shadow: 0 0 40px rgba(0,255,135,0.15);">
                <div style="text-align: center; margin-bottom: 25px;">
                    <div style="width: 64px; height: 64px; border-radius: 50%; background: rgba(0,255,135,0.1); display: flex; align-items: center; justify-content: center; margin: 0 auto 15px; color: var(--neon-green); font-size: 24px;">
                        <i class="fas fa-cloud-upload-alt"></i>
                    </div>
                    <h3 id="submit-modal-title" style="margin: 0; color: #FFF; font-size: 20px;">Submit Solution</h3>
                    <p style="color: var(--color-text-muted); margin-top: 8px; font-size: 14px;">Upload your work for review.</p>
                </div>
                
                <div class="form-group">
                    <div style="position: relative; overflow: hidden; display: block; width: 100%; border: 2px dashed rgba(255,255,255,0.2); border-radius: var(--radius-md); padding: 30px 20px; text-align: center; transition: all 0.3s; background: rgba(0,0,0,0.2);" id="submit-dropzone">
                        <i class="fas fa-file-upload fa-3x" style="color: var(--color-text-muted); margin-bottom: 15px;"></i>
                        <p style="margin: 0 0 10px; color: #FFF; font-weight: 500;">Drag & drop your file here</p>
                        <p style="margin: 0 0 15px; color: var(--color-text-muted); font-size: 12px;">or click to browse (Max 2MB)</p>
                        <button class="btn btn-sm btn-outline" style="pointer-events: none;">Browse Files</button>
                        <input type="file" id="submit-file" style="position: absolute; left: 0; top: 0; opacity: 0; cursor: pointer; height: 100%; width: 100%;">
                    </div>
                    <div id="submit-file-name" style="margin-top: 15px; text-align: center; font-size: 13px; color: var(--neon-green); font-weight: 500; display: none; background: rgba(0,255,135,0.1); padding: 8px; border-radius: var(--radius-sm);">
                        <i class="fas fa-check-circle"></i> <span></span>
                    </div>
                </div>

                <div style="display: flex; gap: 15px; justify-content: space-between; margin-top: 30px;">
                    <button id="btn-cancel-submit" class="btn btn-outline" style="flex: 1;">Cancel</button>
                    <button id="btn-confirm-submit" class="btn btn-success" style="flex: 1;">
                        <i class="fas fa-paper-plane"></i> Upload Solution
                    </button>
                </div>
            </div>
        </div>
    `;

    async function init() {
        const { getTeacherClasses, createAssignment, getTeacherAssignments, getAssignmentsByClasses, getStudentEnrollmentsByEmail, submitAssignmentSolution, getAssignmentSubmissions } = await import('../firebase/firestore.js');

        if (isTeacher) {
            // File input label update
            $('#assign-file')?.addEventListener('change', (e) => {
                const text = e.target.files && e.target.files[0] ? e.target.files[0].name : 'Choose a file...';
                const textEl = $('#file-chosen-text');
                if (textEl) {
                    textEl.textContent = text;
                    if (e.target.files && e.target.files[0]) {
                        textEl.style.color = 'var(--neon-cyan)';
                    } else {
                        textEl.style.color = 'inherit';
                    }
                }
            });

            // Load Classes for Dropdown
            try {
                const classes = await getTeacherClasses(user.uid);
                const selectEl = $('#assign-class-select');
                if (selectEl && classes.length > 0) {
                    selectEl.innerHTML = '<option value="">-- Select a Class --</option>';
                    classes.forEach(c => {
                        selectEl.innerHTML += `<option value="${c.id}">${c.name}</option>`;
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
                        listEl.innerHTML = '<div style="text-align: center; color: var(--color-text-muted); padding: 3rem;"><i class="fas fa-box-open fa-3x" style="margin-bottom: 15px; opacity: 0.5;"></i><br>No active assignments.</div>';
                        return;
                    }
                    
                    listEl.innerHTML = assignments.map(a => `
                        <div class="card bg-surface" style="padding: 1.25rem; display: flex; flex-direction: column; gap: 0.75rem; border: 1px solid rgba(255,255,255,0.05); transition: transform 0.2s, box-shadow 0.2s;">
                            <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                                <div>
                                    <h4 style="color: #FFF; margin: 0; font-size: 16px; font-weight: 600;">${a.title}</h4>
                                    <div style="font-size: 12px; color: var(--color-text-muted); margin-top: 4px;">
                                        <i class="far fa-calendar-alt"></i> ${new Date(a.createdAt).toLocaleDateString()} &nbsp;&bull;&nbsp; <i class="fas fa-users"></i> Class: ${a.classId.substring(0,6)}...
                                    </div>
                                </div>
                                <div class="badge badge-success" style="font-size: 10px;"><i class="fas fa-broadcast-tower"></i> Active</div>
                            </div>
                            
                            <div style="font-size: 13px; color: var(--color-text-secondary); background: rgba(0,0,0,0.2); padding: 12px; border-radius: var(--radius-sm); margin-top: 5px; border-left: 2px solid var(--neon-cyan);">
                                ${a.description ? a.description.replace(/\n/g, '<br>') : '<span style="font-style:italic; opacity:0.7;">No description provided.</span>'}
                            </div>
                            
                            ${a.fileName ? `
                                <div style="margin-top: 5px;">
                                    <a href="${a.fileBase64}" download="${a.fileName}" class="btn btn-sm btn-outline" style="border-style: dashed; color: var(--neon-cyan); border-color: rgba(0, 240, 255, 0.3);">
                                        <i class="fas fa-paperclip"></i> ${a.fileName}
                                    </a>
                                </div>
                            ` : ''}
                            
                            <div style="margin-top: 10px; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 15px; display: flex; justify-content: flex-end;">
                                <button class="btn btn-sm btn-primary view-subs-btn" data-id="${a.id}" data-title="${a.title}">
                                    <i class="fas fa-users-cog"></i> View Submissions
                                </button>
                            </div>
                        </div>
                    `).join('');

                    // Bind View Submission buttons
                    document.querySelectorAll('.view-subs-btn').forEach(btn => {
                        btn.addEventListener('click', async (e) => {
                            const btnTarget = e.currentTarget;
                            const assignId = btnTarget.dataset.id;
                            $('#modal-sub-title').innerHTML = '<i class="fas fa-inbox"></i> ' + btnTarget.dataset.title;
                            $('#submissions-modal').style.display = 'flex';
                            $('#submissions-list').innerHTML = '<div style="text-align: center; padding: 4rem;"><i class="fas fa-circle-notch fa-spin fa-2x" style="color: var(--neon-cyan);"></i></div>';
                            
                            try {
                                const subs = await getAssignmentSubmissions(assignId);
                                if (subs.length === 0) {
                                    $('#submissions-list').innerHTML = '<div style="text-align: center; color: var(--color-text-muted); padding: 3rem;"><i class="fas fa-folder-open fa-3x" style="margin-bottom: 15px; opacity: 0.5;"></i><br>No submissions yet.</div>';
                                } else {
                                    $('#submissions-list').innerHTML = subs.map(sub => `
                                        <div style="padding: 15px; border-radius: var(--radius-md); background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.05); display: flex; justify-content: space-between; align-items: center; transition: all 0.2s;">
                                            <div style="display: flex; align-items: center; gap: 15px;">
                                                <div class="avatar" style="width: 40px; height: 40px; font-size: 16px;">
                                                    ${sub.studentName.charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <div style="font-weight: 600; color: #FFF; font-size: 15px;">${sub.studentName}</div>
                                                    <div style="font-size: 12px; color: var(--color-text-muted); margin-top: 2px;">
                                                        <i class="far fa-clock"></i> ${new Date(sub.submittedAt).toLocaleString()}
                                                    </div>
                                                </div>
                                            </div>
                                            <a href="${sub.fileBase64}" download="${sub.fileName}" class="btn btn-sm btn-success" style="display: flex; gap: 8px;">
                                                <i class="fas fa-download"></i> Download
                                            </a>
                                        </div>
                                    `).join('');
                                }
                            } catch(err) {
                                $('#submissions-list').innerHTML = '<div class="alert alert-danger"><i class="fas fa-exclamation-triangle"></i> Failed to load submissions.</div>';
                            }
                        });
                    });
                } catch(e) {
                    listEl.innerHTML = '<div class="alert alert-danger"><i class="fas fa-exclamation-triangle"></i> Failed to load assignments.</div>';
                }
            };

            loadTeacherAssignments();

            // Create Assignment Logic
            $('#btn-create-assignment')?.addEventListener('click', async (e) => {
                const btn = e.currentTarget;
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
                    if (file.size > 1048576 * 2) { // 2MB max
                        showToast('error', 'File too large', 'Max file size is 2MB.');
                        return;
                    }
                    fileName = file.name;
                    fileBase64 = await fileToBase64(file);
                }

                btn.disabled = true;
                btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Publishing...';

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
                    $('#file-chosen-text').textContent = 'Choose a file...';
                    $('#file-chosen-text').style.color = 'inherit';
                    $('#assign-class-select').value = '';
                    
                    loadTeacherAssignments();
                } catch(err) {
                    console.error(err);
                    showToast('error', 'Error', 'Failed to create assignment.');
                } finally {
                    btn.disabled = false;
                    btn.innerHTML = '<i class="fas fa-paper-plane"></i> Publish Assignment';
                }
            });

            $('#btn-close-subs')?.addEventListener('click', () => {
                $('#submissions-modal').style.display = 'none';
            });

        } else {
            // STUDENT LOGIC
            let pendingSubmitAssignmentId = null;

            // Student file input label update
            $('#submit-file')?.addEventListener('change', (e) => {
                const dropzone = $('#submit-dropzone');
                const nameDisplay = $('#submit-file-name');
                if (e.target.files && e.target.files[0]) {
                    if (dropzone) {
                        dropzone.style.borderColor = 'var(--neon-green)';
                        dropzone.style.background = 'rgba(0,255,135,0.05)';
                    }
                    if (nameDisplay) {
                        nameDisplay.style.display = 'block';
                        nameDisplay.querySelector('span').textContent = e.target.files[0].name;
                    }
                } else {
                    if (dropzone) {
                        dropzone.style.borderColor = 'rgba(255,255,255,0.2)';
                        dropzone.style.background = 'rgba(0,0,0,0.2)';
                    }
                    if (nameDisplay) nameDisplay.style.display = 'none';
                }
            });

            const loadStudentAssignments = async () => {
                const listEl = $('#student-assignments-list');
                if (!listEl) return;
                
                try {
                    const enrollments = await getStudentEnrollmentsByEmail(user.email);
                    const classIds = enrollments.map(e => e.classId);
                    
                    if (classIds.length === 0) {
                        listEl.innerHTML = '<div style="grid-column: 1 / -1; text-align: center; color: var(--color-text-muted); padding: 4rem; background: var(--glass-bg); border-radius: var(--radius-lg); border: 1px dashed rgba(255,255,255,0.1);"><i class="fas fa-user-graduate fa-3x" style="margin-bottom: 20px; opacity: 0.5;"></i><p>You are not enrolled in any classes yet.</p></div>';
                        return;
                    }

                    const assignments = await getAssignmentsByClasses(classIds);
                    if (assignments.length === 0) {
                        listEl.innerHTML = '<div style="grid-column: 1 / -1; text-align: center; color: var(--color-text-muted); padding: 4rem; background: var(--glass-bg); border-radius: var(--radius-lg); border: 1px dashed rgba(255,255,255,0.1);"><i class="fas fa-glass-cheers fa-3x" style="margin-bottom: 20px; color: var(--neon-green);"></i><h3 style="color:#FFF;">You are all caught up!</h3><p>No assignments currently due.</p></div>';
                        return;
                    }

                    listEl.innerHTML = assignments.map((a, index) => `
                        <div class="card bg-surface" style="padding: 0; border: 1px solid rgba(0,255,135,0.2); overflow: hidden; display: flex; flex-direction: column; animation-delay: ${index * 0.1}s;">
                            <div style="background: linear-gradient(90deg, rgba(0,255,135,0.1) 0%, transparent 100%); padding: 20px; border-bottom: 1px solid rgba(255,255,255,0.05);">
                                <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                                    <div>
                                        <div class="badge badge-warning" style="margin-bottom: 10px;"><i class="fas fa-exclamation-circle"></i> Pending</div>
                                        <h3 style="margin:0; color: #FFF; font-size: 18px;">${a.title}</h3>
                                        <div style="font-size: 12px; color: var(--color-text-muted); margin-top: 6px;">
                                            <i class="far fa-calendar-plus"></i> Posted: ${new Date(a.createdAt).toLocaleDateString()}
                                        </div>
                                    </div>
                                    <div style="width: 40px; height: 40px; border-radius: 50%; background: rgba(0,255,135,0.1); display: flex; align-items: center; justify-content: center; color: var(--neon-green); box-shadow: 0 0 15px rgba(0,255,135,0.2);">
                                        <i class="fas fa-tasks"></i>
                                    </div>
                                </div>
                            </div>
                            
                            <div style="padding: 20px; flex-grow: 1; display: flex; flex-direction: column;">
                                <div style="color: var(--color-text-secondary); font-size: 14px; line-height: 1.6; margin-bottom: 20px; flex-grow: 1; background: rgba(0,0,0,0.15); padding: 15px; border-radius: var(--radius-sm); border-left: 2px solid var(--neon-gold);">
                                    ${a.description ? a.description.replace(/\n/g, '<br>') : '<span style="font-style:italic; opacity:0.6;">No additional instructions.</span>'}
                                </div>
                                
                                ${a.fileName ? `
                                    <div style="margin-bottom: 20px; background: rgba(0,0,0,0.2); padding: 12px 15px; border-radius: var(--radius-sm); border: 1px dashed rgba(0,240,255,0.3);">
                                        <div style="font-size: 11px; color: var(--color-text-muted); margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600;">Attached Material</div>
                                        <a href="${a.fileBase64}" download="${a.fileName}" class="btn btn-sm w-full" style="justify-content: flex-start; background: rgba(0,240,255,0.05); color: var(--neon-cyan); border-color: transparent;">
                                            <i class="fas fa-file-download fa-lg" style="margin-right: 10px;"></i> 
                                            <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${a.fileName}</span>
                                        </a>
                                    </div>
                                ` : ''}
                                
                                <div style="margin-top: auto;">
                                    <button class="btn btn-success w-full open-submit-modal" data-id="${a.id}" data-title="${a.title}" style="padding: 12px; font-size: 14px;">
                                        <i class="fas fa-cloud-upload-alt"></i> Submit Work
                                    </button>
                                </div>
                            </div>
                        </div>
                    `).join('');

                    document.querySelectorAll('.open-submit-modal').forEach(btn => {
                        btn.addEventListener('click', (e) => {
                            const btnTarget = e.currentTarget;
                            pendingSubmitAssignmentId = btnTarget.dataset.id;
                            $('#submit-modal-title').textContent = 'Submit: ' + btnTarget.dataset.title;
                            $('#submit-modal').style.display = 'flex';
                            
                            // Reset modal state
                            $('#submit-file').value = '';
                            const dropzone = $('#submit-dropzone');
                            if(dropzone) {
                                dropzone.style.borderColor = 'rgba(255,255,255,0.2)';
                                dropzone.style.background = 'rgba(0,0,0,0.2)';
                            }
                            $('#submit-file-name').style.display = 'none';
                        });
                    });

                } catch(e) {
                    console.error(e);
                    listEl.innerHTML = '<div style="grid-column: 1 / -1;"><div class="alert alert-danger" style="justify-content: center;"><i class="fas fa-exclamation-triangle"></i> Failed to load assignments. Please try again later.</div></div>';
                }
            };

            loadStudentAssignments();

            $('#btn-cancel-submit')?.addEventListener('click', () => {
                $('#submit-modal').style.display = 'none';
                pendingSubmitAssignmentId = null;
                $('#submit-file').value = '';
                $('#submit-file-name').style.display = 'none';
            });

            $('#btn-confirm-submit')?.addEventListener('click', async (e) => {
                if (!pendingSubmitAssignmentId) return;
                const fileInput = $('#submit-file');
                
                if (!fileInput.files || !fileInput.files[0]) {
                    showToast('warning', 'No file', 'Please select a file to submit.');
                    return;
                }

                const file = fileInput.files[0];
                if (file.size > 1048576 * 2) {
                    showToast('error', 'File too large', 'Max file size is 2MB.');
                    return;
                }

                const btn = e.currentTarget;
                btn.disabled = true;
                btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Uploading...';

                try {
                    const fileBase64 = await fileToBase64(file);
                    
                    await submitAssignmentSolution({
                        assignmentId: pendingSubmitAssignmentId,
                        studentId: user.uid,
                        studentName: user.displayName,
                        fileName: file.name,
                        fileBase64: fileBase64
                    });
                    
                    showToast('success', 'Submitted!', 'Your solution has been uploaded successfully.');
                    $('#submit-modal').style.display = 'none';
                    $('#submit-file').value = '';
                } catch(err) {
                    console.error(err);
                    showToast('error', 'Error', 'Failed to upload solution.');
                } finally {
                    btn.disabled = false;
                    btn.innerHTML = '<i class="fas fa-paper-plane"></i> Upload Solution';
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
