/* ============================================================
   qr.js — QR code generation and scanning logic
   ============================================================ */

export const QRManager = (() => {

    // 7×7 finder pattern (top-left corner of a real QR code)
    const FINDER = [
        1, 1, 1, 1, 1, 1, 1,
        1, 0, 0, 0, 0, 0, 1,
        1, 0, 1, 1, 1, 0, 1,
        1, 0, 1, 1, 1, 0, 1,
        1, 0, 1, 1, 1, 0, 1,
        1, 0, 0, 0, 0, 0, 1,
        1, 1, 1, 1, 1, 1, 1,
    ];

    let currentStream = null;
    let scanInterval = null;

    /**
     * Generate a 21×21 SVG QR representation seeded from a session code.
     * @param {string} code   — session code string used to seed the data modules
     * @param {number} size   — output SVG size in px (default 140)
     * @returns {string}      — SVG element as a string
     */
    function generate(code, size = 140) {
        const modules = 21;
        const cellSize = size / modules;
        const grid = buildGrid(code, modules);

        let cells = '';
        for (let row = 0; row < modules; row++) {
            for (let col = 0; col < modules; col++) {
                if (grid[row][col]) {
                    const x = (col * cellSize).toFixed(2);
                    const y = (row * cellSize).toFixed(2);
                    const w = (cellSize - 0.6).toFixed(2);
                    cells += `<rect x="${x}" y="${y}" width="${w}" height="${w}" rx="1"/>`;
                }
            }
        }

        // Quick helper for escaping (mocked for this context)
        const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

        return `<svg
      xmlns="http://www.w3.org/2000/svg"
      width="${size}" height="${size}"
      viewBox="0 0 ${size} ${size}"
      role="img"
      aria-label="QR code for session ${esc(code)}">
      <title>Session QR Code: ${esc(code)}</title>
      <rect width="${size}" height="${size}" fill="white"/>
      <g fill="#1A1A18">${cells}</g>
    </svg>`;
    }

    function buildGrid(code, n) {
        const grid = Array.from({ length: n }, () => new Array(n).fill(0));
        placeFinder(grid, 0, 0);
        placeFinder(grid, 0, n - 7);
        placeFinder(grid, n - 7, 0);
        const reserved = buildReservedMask(grid, n);

        const hash = simpleHash(code);
        let h = hash;
        for (let r = 0; r < n; r++) {
            for (let c = 0; c < n; c++) {
                if (!reserved[r][c]) {
                    h = lcg(h);
                    grid[r][c] = (h % 2 === 0) ? 1 : 0;
                }
            }
        }
        return grid;
    }

    function placeFinder(grid, r0, c0) {
        for (let r = 0; r < 7; r++) {
            for (let c = 0; c < 7; c++) {
                grid[r0 + r][c0 + c] = FINDER[r * 7 + c];
            }
        }
    }

    function buildReservedMask(grid, n) {
        const m = Array.from({ length: n }, () => new Array(n).fill(false));
        for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) m[r][c] = true;
        for (let r = 0; r < 9; r++) for (let c = n - 8; c < n; c++) m[r][c] = true;
        for (let r = n - 8; r < n; r++) for (let c = 0; c < 9; c++) m[r][c] = true;
        for (let i = 0; i < n; i++) { m[6][i] = true; m[i][6] = true; }
        return m;
    }

    function simpleHash(str) {
        let h = 2166136261;
        for (let i = 0; i < str.length; i++) {
            h ^= str.charCodeAt(i);
            h = Math.imul(h, 16777619) >>> 0;
        }
        return h;
    }

    function lcg(seed) {
        return (Math.imul(1664525, seed) + 1013904223) >>> 0;
    }
    
    // --- Session & Scanner Additions ---
    
    async function startSession(uid, elementId, durationSeconds, onTick) {
        const el = document.getElementById(elementId);
        if(!el) return;
        
        let timeLeft = durationSeconds;
        
        // Initial render
        el.innerHTML = generate(`SESSION_${uid}_${Date.now()}`, 250);
        if(onTick) onTick(timeLeft);
        
        scanInterval = setInterval(() => {
            timeLeft--;
            if(onTick) onTick(timeLeft);
            
            if(timeLeft <= 0) {
                // Refresh QR code periodically
                el.innerHTML = generate(`SESSION_${uid}_${Date.now()}`, 250);
                timeLeft = durationSeconds;
            }
        }, 1000);
    }
    
    async function stopSession() {
        if(scanInterval) clearInterval(scanInterval);
    }

    async function startScanner(uid, elementId, onSuccess, onError) {
        const container = document.getElementById(elementId);
        if (!container) return;

        container.style.position = 'relative';
        container.style.overflow = 'hidden';
        container.style.borderRadius = 'var(--radius-lg)';

        try {
            // Request camera access
            const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
            currentStream = stream;

            // Create and append video element
            const video = document.createElement('video');
            video.srcObject = stream;
            video.setAttribute('playsinline', true); // Required for iOS
            video.style.width = '100%';
            video.style.height = '100%';
            video.style.objectFit = 'cover';
            video.autoplay = true;
            
            // Create simulate button
            const simBtn = document.createElement('button');
            simBtn.className = 'btn btn-primary';
            simBtn.textContent = 'Simulate Scan Success';
            simBtn.style.position = 'absolute';
            simBtn.style.bottom = '20px';
            simBtn.style.left = '50%';
            simBtn.style.transform = 'translateX(-50%)';
            simBtn.style.zIndex = '10';
            simBtn.style.boxShadow = '0 4px 15px rgba(0,0,0,0.5)';
            
            simBtn.onclick = () => {
                stopScanner();
                if(onSuccess) onSuccess("MOCK_QR_DATA_SUCCESS");
            };

            container.innerHTML = '';
            container.appendChild(video);
            container.appendChild(simBtn);
            
            // Add scanner overlay UI (corners)
            const overlay = document.createElement('div');
            overlay.innerHTML = `
                <div style="position:absolute; top:10%; left:10%; right:10%; bottom:10%; border: 2px dashed rgba(0, 240, 255, 0.5); border-radius: 20px; pointer-events: none;">
                    <div style="position:absolute; top:-2px; left:-2px; width:40px; height:40px; border-top:4px solid var(--neon-cyan); border-left:4px solid var(--neon-cyan); border-top-left-radius:20px;"></div>
                    <div style="position:absolute; top:-2px; right:-2px; width:40px; height:40px; border-top:4px solid var(--neon-cyan); border-right:4px solid var(--neon-cyan); border-top-right-radius:20px;"></div>
                    <div style="position:absolute; bottom:-2px; left:-2px; width:40px; height:40px; border-bottom:4px solid var(--neon-cyan); border-left:4px solid var(--neon-cyan); border-bottom-left-radius:20px;"></div>
                    <div style="position:absolute; bottom:-2px; right:-2px; width:40px; height:40px; border-bottom:4px solid var(--neon-cyan); border-right:4px solid var(--neon-cyan); border-bottom-right-radius:20px;"></div>
                </div>
            `;
            container.appendChild(overlay);

        } catch (err) {
            console.error("Error accessing camera: ", err);
            container.innerHTML = `
                <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; padding:20px; color:var(--color-danger);">
                    <i class="fas fa-camera-slash mb-2" style="font-size:32px;"></i>
                    <p>Camera access denied or unavailable.</p>
                </div>
            `;
            
            // Still add mock button for testing even if camera fails
            const simBtn = document.createElement('button');
            simBtn.className = 'btn btn-primary mt-4';
            simBtn.textContent = 'Simulate Scan Success Anyway';
            simBtn.onclick = () => {
                stopScanner();
                if(onSuccess) onSuccess("MOCK_QR_DATA_SUCCESS");
            };
            container.appendChild(simBtn);
            
            if (onError) onError("Camera access denied");
        }
    }

    async function stopScanner() {
        if (currentStream) {
            currentStream.getTracks().forEach(track => track.stop());
            currentStream = null;
        }
    }

    return { generate, startScanner, stopScanner, startSession, stopSession };
})();