// js/views/quizView.js
import { AI } from '../ai.js';
import { QuizEngine } from '../quiz.js';
import { showToast, $, $$ } from '../utils.js';
import { QUESTIONS as DEMO_QUIZ_QUESTIONS } from '../data.js';

export default async function QuizView() {
    const user = window.appState?.user;
    if (!user) return { template: '' };

    const isTeacher = user.role === 'teacher' || user.role === 'admin';

    const teacherTemplate = `
        <div class="section-header animate-fade-in-down">
            <div>
                <h2>Quiz Management</h2>
                <div class="section-subtitle">Create and manage real-time adaptive quizzes</div>
            </div>
        </div>

        <div class="grid grid-2 stagger-1 animate-fade-in-up">
            <!-- AI Generator -->
            <div class="card ai-generation-card">
                <div class="section-header">
                    <h2>✨ AI Quiz Generator</h2>
                </div>
                <div class="create-form">
                    <div class="form-group">
                        <label class="form-label">Topic</label>
                        <input type="text" id="ai-topic" class="form-input" placeholder="e.g. Fourier Series, Machine Learning...">
                    </div>
                    
                    <div class="form-group mt-2">
                        <label class="form-label">Specific Instructions (Optional)</label>
                        <textarea id="ai-context" class="form-input" placeholder="e.g. Include trick questions, focus on chapter 1" rows="2"></textarea>
                    </div>
                    
                    <div class="grid grid-2 mt-2" style="gap: var(--space-3);">
                        <div class="form-group">
                            <label class="form-label">Base Difficulty</label>
                            <select id="ai-difficulty" class="form-input">
                                <option value="1">1 - Easy</option>
                                <option value="2" selected>2 - Medium</option>
                                <option value="3">3 - Hard</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Question Count</label>
                            <input type="number" id="ai-count" class="form-input" value="5" min="1" max="20">
                        </div>
                    </div>
                    
                    <button id="generate-quiz-btn" class="btn btn-primary w-full mt-4">
                        Generate with Gemini
                    </button>
                    
                    <div id="ai-loading" class="hidden mt-4 text-center">
                        <div class="spinner" style="margin: 0 auto;"></div>
                        <p class="text-sm mt-2 ai-generating">Generating high-quality questions...</p>
                    </div>
                </div>
            </div>

            <!-- Active / Draft Quizzes -->
            <div class="card">
                <div class="section-header">
                    <h2>Your Quizzes</h2>
                    <button class="btn btn-outline btn-sm" id="btn-toggle-manual-quiz">Create Manual</button>
                </div>
                
                <!-- Manual Builder (Hidden by default) -->
                <div id="manual-quiz-builder" class="hidden mb-6" style="background: rgba(0, 240, 255, 0.05); padding: 20px; border-radius: var(--radius-md); border: 1px solid rgba(0,240,255,0.2);">
                    <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px;">
                        <h3 style="margin: 0; font-size: 16px; color: var(--neon-cyan);">Manual Quiz Builder</h3>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Quiz Title</label>
                        <input type="text" id="manual-quiz-title" class="form-input" placeholder="e.g. Data Structures Midterm">
                    </div>
                    
                    <div class="grid grid-2 mt-2" style="gap: var(--space-3);">
                        <div class="form-group">
                            <label class="form-label">Time Limit (minutes)</label>
                            <input type="number" id="manual-quiz-time" class="form-input" placeholder="e.g. 30 (Optional)">
                        </div>
                        <div class="form-group">
                            <label class="form-label">Scheduled Time (Optional)</label>
                            <input type="datetime-local" id="manual-quiz-scheduled" class="form-input">
                        </div>
                    </div>
                    
                    <div id="manual-questions-container">
                        <!-- Questions will be added here dynamically -->
                    </div>
                    
                    <button id="btn-add-manual-q" class="btn btn-sm btn-outline mt-2 w-full" style="border-style: dashed;">+ Add Question</button>
                    <button id="btn-save-manual-quiz" class="btn btn-sm btn-primary mt-4 w-full">Save Quiz</button>
                </div>
                
                <div id="quiz-list" class="flex flex-col gap-3">
                    <!-- Quizzes will be loaded here -->
                </div>
            </div>
        </div>

        <!-- Class Selector Modal (Quiz) -->
        <div id="quiz-class-modal" class="modal" style="display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.8); z-index: 1000; align-items: center; justify-content: center; backdrop-filter: blur(10px);">
            <div class="card" style="width: 100%; max-width: 400px; padding: 2rem; border: 1px solid var(--neon-cyan); box-shadow: 0 0 30px rgba(0,240,255,0.2);">
                <h3 style="margin-bottom: 1rem; color: var(--neon-cyan);">Assign to Class</h3>
                <p style="color: var(--color-text-muted); margin-bottom: 1.5rem;">Select which class should receive this live quiz.</p>
                <select id="quiz-class-select" class="form-input" style="width: 100%; margin-bottom: 2rem;" size="4">
                    <option value="" disabled>Select a class...</option>
                </select>
                <div style="display: flex; gap: 1rem; justify-content: flex-end;">
                    <button id="btn-cancel-quiz-live" class="btn btn-outline">Cancel</button>
                    <button id="btn-confirm-quiz-live" class="btn btn-primary">Start Live Quiz</button>
                </div>
            </div>
        </div>
    `;

    const studentTemplate = `
        <div class="section-header animate-fade-in-down">
            <div>
                <h2>Live Quiz</h2>
                <div class="section-subtitle">Adaptive assessment in progress</div>
            </div>
        </div>

        <div id="quiz-waiting" class="card text-center animate-fade-in-up" style="max-width: 500px; margin: 4rem auto; padding: 4rem 2rem;">
            <div style="font-size: 4rem; margin-bottom: 1rem; animation: pulse 2s infinite;">⏳</div>
            <h2 style="margin-bottom: 0.5rem;">Waiting for Teacher</h2>
            <p class="text-muted mb-6">The quiz will appear here automatically when the teacher starts it.</p>
            
            <button id="demo-start-quiz" class="btn btn-primary">Simulate Quiz Start (Demo)</button>
        </div>

        <div id="quiz-ready" class="card text-center animate-fade-in-up hidden" style="max-width: 500px; margin: 4rem auto; padding: 4rem 2rem;">
            <div style="font-size: 4rem; margin-bottom: 1rem;">🎯</div>
            <h2 id="ready-quiz-title" style="margin-bottom: 0.5rem;">Ready to Start?</h2>
            <div id="ready-quiz-meta" class="text-muted mb-6"></div>
            
            <button id="btn-start-quiz" class="btn btn-primary btn-lg">Start Quiz Now</button>
        </div>

        <div id="quiz-active" class="quiz-live-view hidden">
            <div class="quiz-header">
                <div class="quiz-progress">
                    Question <span id="q-current">1</span> of <span id="q-total">5</span>
                    <div class="badge badge-warning ml-2" id="q-difficulty">Medium</div>
                </div>
                
                <!-- Timer Ring placeholder -->
                <div id="timer-container"></div>
            </div>
            
            <div class="progress-bar mb-6">
                <div id="quiz-progress-bar" class="progress-fill" style="width: 20%;"></div>
            </div>

            <div class="quiz-question-card animate-fade-in-right" id="question-card">
                <div class="quiz-question-text" id="q-text">Loading question...</div>
                
                <div class="quiz-options" id="q-options">
                    <!-- Options injected here -->
                </div>
                
                <div id="q-explanation" class="quiz-explanation hidden"></div>

                <div class="quiz-actions">
                    <button id="submit-answer-btn" class="btn btn-primary btn-lg w-full mt-4" disabled>Submit Answer</button>
                </div>
            </div>
        </div>

        <div id="quiz-results" class="quiz-results hidden">
            <div class="card" style="max-width: 600px; margin: 0 auto; padding: 3rem;">
                <h2>Quiz Complete!</h2>
                <div class="results-score" id="res-score">0%</div>
                <div class="results-label">Your Score</div>
                
                <div class="results-breakdown">
                    <div class="results-stat">
                        <div class="value text-success" id="res-correct">0</div>
                        <div class="label">Correct</div>
                    </div>
                    <div class="results-stat">
                        <div class="value text-danger" id="res-wrong">0</div>
                        <div class="label">Incorrect</div>
                    </div>
                    <div class="results-stat">
                        <div class="value text-warning" id="res-points">0</div>
                        <div class="label">Points Earned</div>
                    </div>
                </div>
                
                <a href="#/student" class="btn btn-primary mt-8">Return to Dashboard</a>
            </div>
        </div>
    `;

    async function init() {
        if (isTeacher) {
            const { createQuiz, getTeacherQuizzes, updateQuiz, getTeacherClasses } = await import('../firebase/firestore.js');
            const genBtn = $('#generate-quiz-btn');
            const loading = $('#ai-loading');
            
            // Load classes for the modal
            let teacherClasses = [];
            try {
                teacherClasses = await getTeacherClasses(user.uid);
                const selectEl = $('#quiz-class-select');
                if (selectEl) {
                    teacherClasses.forEach(c => {
                        const opt = document.createElement('option');
                        opt.value = c.id;
                        opt.textContent = c.name;
                        selectEl.appendChild(opt);
                    });
                }
            } catch(e) {}
            
            let pendingQuizToLive = null;
            
            $('#btn-cancel-quiz-live')?.addEventListener('click', () => {
                $('#quiz-class-modal').style.display = 'none';
                pendingQuizToLive = null;
            });
            
            $('#btn-confirm-quiz-live')?.addEventListener('click', async () => {
                if (!pendingQuizToLive) return;
                const classId = $('#quiz-class-select').value;
                if (!classId) {
                    showToast('warning', 'Select Class', 'You must select a class first.');
                    return;
                }
                $('#quiz-class-modal').style.display = 'none';
                
                try {
                    await updateQuiz(pendingQuizToLive, { isLive: true, classId: classId });
                    showToast('success', 'Quiz Live', 'Quiz is now live for the selected class!');
                    loadQuizzes();
                } catch(e) {
                    showToast('error', 'Error', 'Failed to update quiz status');
                }
                pendingQuizToLive = null;
            });
            
            const populateManualBuilder = (title, questions) => {
                $('#manual-quiz-title').value = title;
                questionsContainer.innerHTML = '';
                manualQCount = 0;
                
                questions.forEach((q) => {
                    manualQCount++;
                    const qDiv = document.createElement('div');
                    qDiv.className = 'manual-q-block mt-3 p-3';
                    qDiv.style.background = 'rgba(0,0,0,0.2)';
                    qDiv.style.borderRadius = 'var(--radius-sm)';
                    
                    const optsHtml = q.options.map((opt, oIdx) => `
                        <div class="form-group mb-0"><input type="text" class="form-input q-opt" placeholder="Option ${String.fromCharCode(65+oIdx)}" value="${opt}"></div>
                    `).join('');
                    
                    const correctSelectHtml = q.options.map((opt, oIdx) => `
                        <option value="${oIdx}" ${q.correctAnswers[0] === oIdx ? 'selected' : ''}>Correct Answer: Option ${String.fromCharCode(65+oIdx)}</option>
                    `).join('');

                    qDiv.innerHTML = `
                        <div style="font-size: 14px; font-weight: bold; margin-bottom: 10px; color: var(--neon-purple);">Question ${manualQCount}</div>
                        <div class="form-group">
                            <input type="text" class="form-input q-text w-full" placeholder="Question text..." value="${q.question}">
                        </div>
                        <div class="grid grid-2 mb-2" style="gap: var(--space-3);">
                            ${optsHtml}
                        </div>
                        <div class="form-group mt-3">
                            <select class="form-input q-correct w-full">
                                ${correctSelectHtml}
                            </select>
                        </div>
                    `;
                    questionsContainer.appendChild(qDiv);
                });
                
                manualBuilder.classList.remove('hidden');
                manualBuilder.scrollIntoView({ behavior: 'smooth' });
                showToast('info', 'Review Quiz', 'Please review the generated questions, set optional limits, and click Save Quiz.');
            };

            genBtn?.addEventListener('click', async () => {
                const topic = $('#ai-topic').value;
                const context = $('#ai-context').value;
                const difficulty = parseInt($('#ai-difficulty').value);
                const count = parseInt($('#ai-count').value);
                
                if (!topic) {
                    showToast('warning', 'Missing Info', 'Please enter a topic first.');
                    return;
                }
                
                genBtn.disabled = true;
                loading.classList.remove('hidden');
                
                try {
                    // Demo Mode Bypass
                    if (window.appState?.isDemoMode) {
                        await new Promise(r => setTimeout(r, 2000));
                        showToast('success', 'Quiz Generated', `Generated ${count} questions for ${topic}`);
                        
                        const mockQuestions = [];
                        for(let i=0; i<count; i++) {
                            mockQuestions.push({
                                id: 'mq' + i, type: 'mcq', difficulty,
                                question: `Demo AI Question ${i+1} for ${topic}`,
                                options: ['Option A', 'Option B', 'Option C', 'Option D'],
                                correctAnswers: [0], explanation: 'Mock explanation'
                            });
                        }
                        populateManualBuilder(topic + ' (Demo AI Generated)', mockQuestions);
                        
                    } else {
                        // Real Gemini Call
                        const quizData = await AI.generateQuiz(topic, difficulty, count, context);
                        populateManualBuilder(quizData.title || topic, quizData.questions);
                    }
                } catch (err) {
                    console.error(err);
                    if (err.message.includes('429') || err.message.includes('Quota') || err.message.includes('exhausted') || err.message.includes('API key')) {
                        showToast('info', 'AI Fallback', 'API quota exceeded. Using smart mock generation instead.');
                        
                        const mockQuestions = [];
                        const lowerTopic = topic.toLowerCase();
                        const lowerContext = context.toLowerCase();
                        
                        if (lowerTopic.includes('database') && lowerContext.includes('normalisation')) {
                            const dbQuestions = [
                                { q: "What is the primary goal of database normalisation?", opts: ["Increase data redundancy", "Eliminate data anomalies and reduce redundancy", "Improve query execution speed", "Store more data in less space"], a: 1, exp: "Normalisation reduces redundancy and prevents insertion, update, and deletion anomalies." },
                                { q: "Which normal form deals with removing partial dependencies?", opts: ["First Normal Form (1NF)", "Second Normal Form (2NF)", "Third Normal Form (3NF)", "Boyce-Codd Normal Form (BCNF)"], a: 1, exp: "2NF requires that all non-key attributes are fully functionally dependent on the primary key, eliminating partial dependencies." },
                                { q: "A relation is in 3NF if and only if it is in 2NF and...", opts: ["It has no composite primary keys", "Every non-prime attribute is non-transitively dependent on the primary key", "It has no multi-valued attributes", "Every determinant is a candidate key"], a: 1, exp: "3NF ensures there are no transitive dependencies between non-prime attributes." },
                                { q: "Which normal form requires that every determinant must be a candidate key?", opts: ["1NF", "2NF", "3NF", "BCNF"], a: 3, exp: "Boyce-Codd Normal Form (BCNF) is a stricter version of 3NF where every determinant must be a candidate key." },
                                { q: "What anomaly occurs when you cannot add a new record because another piece of data is missing?", opts: ["Insertion Anomaly", "Deletion Anomaly", "Update Anomaly", "Redundancy Anomaly"], a: 0, exp: "An insertion anomaly happens when certain attributes cannot be inserted into the database without the presence of other attributes." }
                            ];
                            
                            for(let i=0; i<count; i++) {
                                const dbQ = dbQuestions[i % dbQuestions.length];
                                mockQuestions.push({
                                    id: 'mq' + i, type: 'mcq', difficulty,
                                    question: dbQ.q,
                                    options: dbQ.opts,
                                    correctAnswers: [dbQ.a], explanation: dbQ.exp
                                });
                            }
                        } else {
                            for(let i=0; i<count; i++) {
                                mockQuestions.push({
                                    id: 'mq' + i, type: 'mcq', difficulty,
                                    question: `Mock Question ${i+1} about ${topic}${context ? ` (Focus: ${context})` : ''}`,
                                    options: ['Option A', 'Option B', 'Option C', 'Option D'],
                                    correctAnswers: [0], explanation: 'Mock explanation generated due to API limit.'
                                });
                            }
                        }
                        
                        populateManualBuilder(topic + ' (Smart Generated)', mockQuestions);
                    } else {
                        showToast('error', 'Generation Failed', err.message);
                    }
                } finally {
                    genBtn.disabled = false;
                    loading.classList.add('hidden');
                }
            });

            // Manual Quiz Builder Logic
            const toggleManualBtn = $('#btn-toggle-manual-quiz');
            const manualBuilder = $('#manual-quiz-builder');
            const questionsContainer = $('#manual-questions-container');
            let manualQCount = 0;

            toggleManualBtn?.addEventListener('click', () => {
                manualBuilder.classList.toggle('hidden');
                if (manualQCount === 0) addManualQuestion();
            });

            const addManualQuestion = () => {
                manualQCount++;
                const qDiv = document.createElement('div');
                qDiv.className = 'manual-q-block mt-3 p-3';
                qDiv.style.background = 'rgba(0,0,0,0.2)';
                qDiv.style.borderRadius = 'var(--radius-sm)';
                qDiv.innerHTML = `
                    <div style="font-size: 14px; font-weight: bold; margin-bottom: 10px; color: var(--neon-purple);">Question ${manualQCount}</div>
                    <div class="form-group">
                        <input type="text" class="form-input q-text w-full" placeholder="Question text...">
                    </div>
                    <div class="grid grid-2 mb-2" style="gap: var(--space-3);">
                        <div class="form-group mb-0"><input type="text" class="form-input q-opt" placeholder="Option A"></div>
                        <div class="form-group mb-0"><input type="text" class="form-input q-opt" placeholder="Option B"></div>
                        <div class="form-group mb-0"><input type="text" class="form-input q-opt" placeholder="Option C"></div>
                        <div class="form-group mb-0"><input type="text" class="form-input q-opt" placeholder="Option D"></div>
                    </div>
                    <div class="form-group mt-3">
                        <select class="form-input q-correct w-full">
                            <option value="0">Correct Answer: Option A</option>
                            <option value="1">Correct Answer: Option B</option>
                            <option value="2">Correct Answer: Option C</option>
                            <option value="3">Correct Answer: Option D</option>
                        </select>
                    </div>
                `;
                questionsContainer.appendChild(qDiv);
            };

            $('#btn-add-manual-q')?.addEventListener('click', addManualQuestion);

            $('#btn-save-manual-quiz')?.addEventListener('click', async () => {
                const title = $('#manual-quiz-title').value;
                if(!title) {
                    showToast('warning', 'Missing Info', 'Please enter a quiz title.');
                    return;
                }

                const blocks = $$('.manual-q-block');
                const questions = [];
                let valid = true;

                blocks.forEach((block, idx) => {
                    const text = block.querySelector('.q-text').value;
                    const opts = Array.from(block.querySelectorAll('.q-opt')).map(inp => inp.value);
                    const correctIndex = parseInt(block.querySelector('.q-correct').value);

                    if(!text || opts.some(o => !o)) valid = false;

                    questions.push({
                        id: 'mq_' + idx,
                        type: 'mcq',
                        question: text,
                        options: opts,
                        correctAnswers: [correctIndex],
                        difficulty: 2, // default
                        explanation: 'Manually authored question.'
                    });
                });

                if(!valid) {
                    showToast('warning', 'Incomplete', 'Please fill out all questions and options.');
                    return;
                }

                try {
                    const timeLimitVal = $('#manual-quiz-time').value;
                    const scheduledVal = $('#manual-quiz-scheduled').value;
                    
                    await createQuiz({
                        title: title,
                        questions: questions,
                        teacherId: user.uid,
                        isLive: false,
                        isAiGenerated: title.includes('Generated'),
                        timeLimit: timeLimitVal ? parseInt(timeLimitVal) : null,
                        scheduledTime: scheduledVal ? new Date(scheduledVal).getTime() : null
                    });
                    
                    showToast('success', 'Quiz Saved', 'Your quiz has been saved successfully.');
                    
                    // Reset
                    $('#manual-quiz-title').value = '';
                    $('#manual-quiz-time').value = '';
                    $('#manual-quiz-scheduled').value = '';
                    questionsContainer.innerHTML = '';
                    manualQCount = 0;
                    manualBuilder.classList.add('hidden');
                    
                    loadQuizzes();
                } catch (err) {
                    showToast('error', 'Error', 'Failed to save quiz.');
                }
            });

            async function loadQuizzes() {
                const list = $('#quiz-list');
                if (!list) return;
                
                list.innerHTML = '<div style="padding:1rem;text-align:center;color:var(--color-text-muted);">Loading quizzes...</div>';
                try {
                    const quizzes = await getTeacherQuizzes(user.uid);
                    list.innerHTML = '';
                    if (quizzes.length === 0) {
                        list.innerHTML = '<div style="padding:1rem;text-align:center;color:var(--color-text-muted);">No quizzes found. Generate or create one!</div>';
                        return;
                    }
                    quizzes.forEach(quiz => {
                        const div = document.createElement('div');
                        div.className = 'card bg-surface flex items-center justify-between animate-fade-in-down';
                        div.style.padding = '1rem';
                        const isLive = quiz.isLive;
                        div.innerHTML = `
                            <div>
                                <h4 style="font-size: 14px; margin-bottom: 2px;">${quiz.title} ${isLive ? '<span class="badge badge-success">LIVE</span>' : ''}</h4>
                                <div style="font-size: 11px; color: var(--color-text-muted);">
                                    ${quiz.questions?.length || 0} Questions ${quiz.isAiGenerated ? '• AI Generated' : '• Manual'}
                                    ${quiz.timeLimit ? `• ${quiz.timeLimit}m` : ''}
                                    ${quiz.scheduledTime ? `• Scheduled: ${new Date(quiz.scheduledTime).toLocaleString([], {month:'short', day:'numeric', hour:'2-digit', minute:'2-digit'})}` : ''}
                                </div>
                            </div>
                            <button class="btn btn-sm ${isLive ? 'btn-danger' : 'btn-accent'} toggle-live-btn">${isLive ? 'End Live' : 'Start Live'}</button>
                        `;
                        
                        const toggleBtn = div.querySelector('.toggle-live-btn');
                        toggleBtn.addEventListener('click', async () => {
                            if (!isLive) {
                                pendingQuizToLive = quiz.id;
                                $('#quiz-class-modal').style.display = 'flex';
                            } else {
                                try {
                                    await updateQuiz(quiz.id, { isLive: false, classId: null });
                                    showToast('success', 'Quiz Ended', 'Quiz ended.');
                                    loadQuizzes();
                                } catch(e) {
                                    showToast('error', 'Error', 'Failed to update quiz status');
                                }
                            }
                        });
                        list.appendChild(div);
                    });
                } catch(e) {
                    list.innerHTML = '<div style="padding:1rem;text-align:center;color:var(--neon-magenta);">Failed to load quizzes</div>';
                }
            }
            
            // Initial load
            loadQuizzes();

        } else {
            // Student View Logic
            const demoBtn = $('#demo-start-quiz');
            let currentQuestionIndex = 0;
            let questions = [...DEMO_QUIZ_QUESTIONS].slice(0, 5); // Take 5 for demo
            let selectedOption = null;
            let score = 0;
            let activeQuizId = null;
            let activeQuizTitle = 'Demo Quiz';
            
            // Listen for Live Quizzes
            import('../firebase/firestore.js').then(async ({ onLiveQuizzes, getStudentEnrollmentsByEmail }) => {
                let classIds = [];
                try {
                    const enrollments = await getStudentEnrollmentsByEmail(user.email);
                    classIds = enrollments.map(e => e.classId);
                } catch(e) {}
                
                onLiveQuizzes(classIds, quizzes => {
                    if (quizzes.length > 0) {
                        const liveQuiz = quizzes[0];
                        if (activeQuizId === liveQuiz.id) return; // Already playing
                        
                        activeQuizId = liveQuiz.id;
                        activeQuizTitle = liveQuiz.title || 'General';
                        questions = liveQuiz.questions || [];
                        currentQuestionIndex = 0;
                        score = 0;
                        selectedOption = null;
                        
                        $('#quiz-waiting').classList.add('hidden');
                        $('#quiz-results').classList.add('hidden');
                        $('#quiz-active').classList.add('hidden');
                        $('#quiz-ready').classList.remove('hidden');
                        
                        $('#ready-quiz-title').textContent = activeQuizTitle;
                        $('#ready-quiz-meta').innerHTML = `${questions.length} Questions ${liveQuiz.timeLimit ? `• Time Limit: ${liveQuiz.timeLimit} minutes` : ''}`;
                        window.currentQuizTimeLimit = liveQuiz.timeLimit;
                    } else {
                        // If quiz was ended remotely
                        if (activeQuizId && !$('#quiz-results').classList.contains('hidden') === false) {
                            $('#quiz-waiting').classList.remove('hidden');
                            $('#quiz-ready').classList.add('hidden');
                            $('#quiz-active').classList.add('hidden');
                            activeQuizId = null;
                        }
                    }
                });
            }).catch(e => console.error("Error loading live quizzes:", e));
            
            demoBtn?.addEventListener('click', () => {
                activeQuizTitle = 'Demo Quiz';
                window.currentQuizTimeLimit = 2; // Demo 2 mins
                $('#quiz-waiting').classList.add('hidden');
                $('#quiz-ready').classList.remove('hidden');
                $('#ready-quiz-title').textContent = activeQuizTitle;
                $('#ready-quiz-meta').innerHTML = `5 Questions • Time Limit: 2 minutes`;
            });

            $('#btn-start-quiz')?.addEventListener('click', async () => {
                $('#quiz-ready').classList.add('hidden');
                $('#quiz-active').classList.remove('hidden');
                showToast('info', 'Live Quiz Started', activeQuizTitle + ' has begun!');
                
                // Initialize timer if applicable
                const timeLimit = window.currentQuizTimeLimit;
                if (timeLimit) {
                    const { Timer } = await import('../timer.js');
                    $('#timer-container').innerHTML = Timer.buildHTML();
                    Timer.start(timeLimit * 60, 
                        (sec, frac) => Timer.renderRing($('#timer-ring'), sec, frac),
                        () => {
                            showToast('warning', 'Time Up!', 'The time limit for this quiz has expired.');
                            showResults(); // auto submit
                        }
                    );
                } else {
                    $('#timer-container').innerHTML = ''; // no timer
                }
                
                renderQuestion();
            });
            
            function renderQuestion() {
                if (currentQuestionIndex >= questions.length) {
                    showResults();
                    return;
                }
                
                const q = questions[currentQuestionIndex];
                selectedOption = null;
                
                $('#q-current').textContent = currentQuestionIndex + 1;
                $('#q-total').textContent = questions.length;
                $('#quiz-progress-bar').style.width = `${((currentQuestionIndex) / questions.length) * 100}%`;
                $('#q-text').textContent = q.question;
                
                const diffLabels = ['Easy', 'Medium', 'Hard'];
                const diffColors = ['var(--color-success)', 'var(--color-warning)', 'var(--color-danger)'];
                $('#q-difficulty').textContent = diffLabels[q.difficulty - 1];
                $('#q-difficulty').style.color = diffColors[q.difficulty - 1];
                
                $('#q-explanation').classList.add('hidden');
                $('#submit-answer-btn').disabled = true;
                $('#submit-answer-btn').textContent = 'Submit Answer';
                
                // Render options
                const letters = ['A', 'B', 'C', 'D', 'E'];
                const optionsHtml = q.options.map((opt, idx) => `
                    <div class="quiz-option" data-idx="${idx}">
                        <div class="option-letter">${letters[idx]}</div>
                        <div class="option-text">${opt}</div>
                    </div>
                `).join('');
                
                $('#q-options').innerHTML = optionsHtml;
                
                // Add click handlers
                $$('.quiz-option').forEach(el => {
                    el.addEventListener('click', () => {
                        // For MCQ single correct
                        $$('.quiz-option').forEach(opt => opt.classList.remove('selected'));
                        el.classList.add('selected');
                        selectedOption = parseInt(el.dataset.idx);
                        $('#submit-answer-btn').disabled = false;
                    });
                });
                
                // Reset animation
                const card = $('#question-card');
                card.style.animation = 'none';
                card.offsetHeight; // trigger reflow
                card.style.animation = null;
            }
            
            $('#submit-answer-btn')?.addEventListener('click', (e) => {
                const q = questions[currentQuestionIndex];
                const btn = e.target;
                
                if (btn.textContent === 'Next Question') {
                    currentQuestionIndex++;
                    renderQuestion();
                    return;
                }
                
                // Evaluate
                const isCorrect = q.correctAnswers.includes(selectedOption);
                if (isCorrect) score++;
                
                // Visual feedback
                $$('.quiz-option').forEach(opt => {
                    const idx = parseInt(opt.dataset.idx);
                    opt.style.pointerEvents = 'none'; // disable clicks
                    
                    if (q.correctAnswers.includes(idx)) {
                        opt.classList.add('correct');
                    } else if (idx === selectedOption && !isCorrect) {
                        opt.classList.add('incorrect');
                    }
                });
                
                // Show explanation
                $('#q-explanation').innerHTML = `<strong>${isCorrect ? 'Correct!' : 'Incorrect.'}</strong> ${q.explanation}`;
                $('#q-explanation').classList.remove('hidden');
                
                btn.textContent = 'Next Question';
            });
            
            async function showResults() {
                try {
                    const { Timer } = await import('../timer.js');
                    Timer.stop();
                } catch(e) {}
                
                $('#quiz-active').classList.add('hidden');
                $('#quiz-results').classList.remove('hidden');
                
                const pct = Math.round((score / questions.length) * 100);
                $('#res-score').textContent = `${pct}%`;
                $('#res-correct').textContent = score;
                $('#res-wrong').textContent = questions.length - score;
                
                const pts = 10 + (score * 2); // gamification
                $('#res-points').textContent = `+${pts}`;
                
                import('../gamification.js').then(m => m.GamificationEngine.awardPoints(user.uid, pts));
                import('../firebase/firestore.js').then(async (m) => {
                    await m.saveAttempt({
                        studentId: user.uid,
                        quizId: activeQuizId || 'demo',
                        topic: activeQuizTitle,
                        score: pct
                    });

                    // Automatically mark attendance for taking the quiz
                    await m.markAttendance({
                        sessionId: activeQuizId || 'quiz_' + Date.now(),
                        studentId: user.uid,
                        studentName: user.displayName,
                        className: activeQuizTitle,
                        method: 'Quiz Completion',
                        status: 'present'
                    });
                });
                showConfetti();
            }
        }
    }

    return { template: isTeacher ? teacherTemplate : studentTemplate, init };
}
