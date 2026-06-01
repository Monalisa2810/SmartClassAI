// js/views/attendanceView.js
import { QRManager } from '../qr.js';
import { showToast, generateSessionCode } from '../utils.js';

export default async function AttendanceView() {
    const user = window.appState?.user;
    if (!user) return { template: '' };

    const isTeacher = user.role === 'teacher' || user.role === 'admin';

    const teacherTemplate = `
        <div class="section-header animate-fade-in-down">
            <div>
                <h2>QR Attendance Session</h2>
                <div class="section-subtitle">Generate a secure, rotating QR code for students to scan</div>
            </div>
        </div>

        <div class="card card-solid animate-fade-in-up">
            <div id="session-setup">
                <div class="create-form" style="max-width: 600px; margin: 0 auto;">
                    <div class="form-row">
                        <div class="input-group">
                            <label>Course / Topic</label>
                            <input type="text" id="session-topic" class="input" value="Machine Learning Lab" placeholder="e.g. CSE3001 AI">
                        </div>
                        <div class="input-group">
                            <label>Duration</label>
                            <select id="session-duration" class="input">
                                <option value="15">15 Minutes</option>
                                <option value="30">30 Minutes</option>
                                <option value="60" selected>1 Hour</option>
                                <option value="120">2 Hours</option>
                            </select>
                        </div>
                    </div>
                    <button id="start-session-btn" class="btn btn-primary btn-lg w-full" style="width: 100%; margin-top: 1rem;">
                        Start Session & Generate QR
                    </button>
                </div>
            </div>

            <div id="active-session" class="hidden">
                <div class="attendance-session">
                    <div class="attendance-qr-panel">
                        <div class="qr-container" style="margin-bottom: 2rem;">
                            <div id="qr-render-area"></div>
                            
                            <!-- Timer overlay -->
                            <div class="qr-timer-overlay">
                                <div class="badge badge-primary" style="font-size: 14px; padding: 4px 12px; box-shadow: var(--shadow-md);">
                                    Refreshes in <span id="qr-refresh-timer" style="font-weight: 800; margin-left: 4px; width: 24px; display: inline-block;">30</span>s
                                </div>
                            </div>
                        </div>
                        
                        <h3 style="font-size: 1.5rem; margin-bottom: 0.5rem;" id="display-topic">Session Active</h3>
                        <p class="text-muted" style="margin-bottom: 2rem;">Code: <span id="display-code" style="font-family: var(--font-mono); font-weight: bold; color: #fff;">...</span></p>
                        
                        <button id="end-session-btn" class="btn btn-danger">End Session Early</button>
                    </div>
                    
                    <div class="attendance-list-panel">
                        <div class="card" style="height: 100%;">
                            <div class="section-header" style="margin-bottom: 1rem;">
                                <h3>Live Attendance</h3>
                                <div class="badge badge-success"><span id="live-count">0</span> Present</div>
                            </div>
                            <div class="table-wrapper" style="max-height: 400px; overflow-y: auto;">
                                <table id="live-attendance-table">
                                    <thead>
                                        <tr>
                                            <th>Student ID</th>
                                            <th>Time</th>
                                        </tr>
                                    </thead>
                                    <tbody id="attendance-list-body">
                                        <tr><td colspan="2" class="text-center text-muted" style="padding: 2rem;">Waiting for scans...</td></tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    const studentTemplate = `
        <div class="section-header animate-fade-in-down">
            <div>
                <h2>Mark Attendance</h2>
                <div class="section-subtitle">Scan the QR code displayed by your teacher</div>
            </div>
        </div>

        <div class="card card-solid text-center animate-fade-in-up" style="max-width: 600px; margin: 0 auto; padding: 3rem 2rem;">
            
            <div id="scanner-ui">
                <div class="qr-scanner-region mb-6" id="reader" style="aspect-ratio: 1; background: #000;"></div>
                
                <p class="text-muted mb-6">Position the QR code within the frame to scan.</p>
                
                <div class="flex justify-center gap-4">
                    <button id="start-scan-btn" class="btn btn-primary">Start Camera</button>
                    <button id="stop-scan-btn" class="btn btn-outline hidden">Stop</button>
                </div>
            </div>

            <div id="success-ui" class="hidden">
                <div style="font-size: 5rem; animation: scale-bounce 0.6s var(--ease-spring);">✅</div>
                <h2 style="font-size: 2rem; margin: 1rem 0;">Attendance Marked!</h2>
                <p class="text-muted mb-6">You have been recorded as present.</p>
                
                <div class="card bg-surface mb-6 text-left">
                    <div style="font-size: 12px; color: var(--color-text-muted);">Session Details</div>
                    <div style="font-weight: 600; font-size: 18px;" id="success-topic">Loading...</div>
                    <div style="font-size: 14px; margin-top: 4px;" id="success-time">Time: ...</div>
                </div>

                <a href="#/student" class="btn btn-primary w-full" style="width: 100%;">Return to Dashboard</a>
            </div>

        </div>
    `;

    async function init() {
        if (isTeacher) {
            const startBtn = document.getElementById('start-session-btn');
            const endBtn = document.getElementById('end-session-btn');
            const setupDiv = document.getElementById('session-setup');
            const activeDiv = document.getElementById('active-session');
            const timerSpan = document.getElementById('qr-refresh-timer');
            
            let simulatedCount = 0;
            let simInterval;
            let activeQrSessionId = null;

            // Extract classId and className from URL hash
            const hashParts = window.location.hash.split('?');
            let classId = null;
            if (hashParts.length > 1) {
                const params = new URLSearchParams(hashParts[1]);
                classId = params.get('classId');
                const className = params.get('className');
                if (className) {
                    document.getElementById('session-topic').value = className;
                }
            }

            startBtn?.addEventListener('click', async () => {
                setupDiv.classList.add('hidden');
                activeDiv.classList.remove('hidden');
                
                const topic = document.getElementById('session-topic').value;
                document.getElementById('display-topic').textContent = topic;
                document.getElementById('display-code').textContent = generateSessionCode();

                await QRManager.startSession(user.uid, 'qr-render-area', 60, (timeLeft) => {
                    timerSpan.textContent = timeLeft;
                });

                if (classId) {
                    const { createQRSession } = await import('../firebase/firestore.js');
                    try {
                        activeQrSessionId = await createQRSession({
                            classId: classId,
                            className: topic,
                            teacherId: user.uid,
                            teacherName: user.displayName
                        });
                    } catch (e) {
                        console.error('Failed to broadcast QR session', e);
                    }
                }

                showToast('success', 'Session Started', 'QR code is live. Students can now scan.');

                // Simulate live attendance arriving (for demo)
                if (window.appState?.isDemoMode) {
                    const tbody = document.getElementById('attendance-list-body');
                    tbody.innerHTML = '';
                    
                    simInterval = setInterval(() => {
                        if (simulatedCount >= 45) {
                            clearInterval(simInterval);
                            return;
                        }
                        
                        simulatedCount++;
                        document.getElementById('live-count').textContent = simulatedCount;
                        
                        const tr = document.createElement('tr');
                        tr.className = 'animate-fade-in-left';
                        const id = `22BCE${Math.floor(1000 + Math.random() * 9000)}`;
                        const time = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                        
                        tr.innerHTML = `
                            <td style="font-family: var(--font-mono);">${id}</td>
                            <td class="text-muted">${time}</td>
                        `;
                        
                        tbody.insertBefore(tr, tbody.firstChild);
                    }, 2000 + Math.random() * 3000); // Random delay between 2-5s
                }
            });

            endBtn?.addEventListener('click', async () => {
                await QRManager.stopSession();
                if (simInterval) clearInterval(simInterval);
                
                if (activeQrSessionId) {
                    const { endQRSession } = await import('../firebase/firestore.js');
                    try {
                        await endQRSession(activeQrSessionId);
                        activeQrSessionId = null;
                    } catch (e) {
                        console.error('Failed to end broadcast QR session', e);
                    }
                }
                
                activeDiv.classList.add('hidden');
                setupDiv.classList.remove('hidden');
                showToast('info', 'Session Ended', 'Attendance recording stopped.');
            });

        } else {
            // Student View
            const startBtn = document.getElementById('start-scan-btn');
            const stopBtn = document.getElementById('stop-scan-btn');
            const scannerUI = document.getElementById('scanner-ui');
            const successUI = document.getElementById('success-ui');

            startBtn?.addEventListener('click', async () => {
                startBtn.classList.add('hidden');
                stopBtn.classList.remove('hidden');
                
                await QRManager.startScanner(
                    user.uid, 
                    'reader',
                    (data) => {
                        // Success callback
                        scannerUI.classList.add('hidden');
                        successUI.classList.remove('hidden');
                        
                        document.getElementById('success-time').textContent = `Time: ${new Date().toLocaleTimeString()}`;
                        
                        // Fake delay for demo topic fetch
                        setTimeout(() => {
                            document.getElementById('success-topic').textContent = 'Machine Learning Lab';
                        }, 500);
                        
                        // Gamification hook
                        if (!window.appState?.isDemoMode) {
                            import('../gamification.js').then(m => m.GamificationEngine.awardPoints(user.uid, 5));
                        }
                    },
                    (errorMsg) => {
                        // Error callback (only show to user if it's not a generic scan fail)
                        if (errorMsg.includes("expired") || errorMsg.includes("active")) {
                            showToast('error', 'Scan Failed', errorMsg);
                            QRManager.stopScanner();
                            startBtn.classList.remove('hidden');
                            stopBtn.classList.add('hidden');
                        }
                    }
                );
            });

            stopBtn?.addEventListener('click', async () => {
                await QRManager.stopScanner();
                stopBtn.classList.add('hidden');
                startBtn.classList.remove('hidden');
            });
        }
    }

    return { template: isTeacher ? teacherTemplate : studentTemplate, init };
}
