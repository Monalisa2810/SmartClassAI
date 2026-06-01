// js/views/login.js
import { loginWithGoogle } from '../firebase/auth.js';

export default function LoginView() {
    const template = `
        <div style="min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 2rem; background: radial-gradient(circle at top right, rgba(0, 240, 255, 0.05), transparent 40%), radial-gradient(circle at bottom left, rgba(157, 0, 255, 0.05), transparent 40%);">
            <div class="card animate-fade-in-up" style="max-width: 450px; width: 100%; padding: 3rem 2.5rem; text-align: center; border-color: rgba(0,240,255,0.3); box-shadow: 0 0 40px rgba(0,0,0,0.8), 0 0 20px rgba(0,240,255,0.1);">
                <div style="font-size: 48px; margin-bottom: 1rem; filter: drop-shadow(0 0 10px var(--neon-cyan));">🎓</div>
                <h1 style="font-family: var(--font-display); font-size: 32px; font-weight: 800; color: #FFF; margin-bottom: 0.5rem; text-shadow: 0 0 15px rgba(255,255,255,0.2);">SmartClass <span class="text-gradient">AI</span></h1>
                <p style="color: var(--color-text-secondary); font-size: 14px; line-height: 1.5; margin-bottom: 2rem;">AI-Powered Attendance, Assessment & Personalized Learning Platform</p>
                
                <button id="google-login-btn" class="btn btn-primary w-full" style="width: 100%; padding: 14px; font-size: 16px; margin-bottom: 2rem; display: flex; justify-content: center; gap: 12px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.2); color: #FFF; text-transform: none; letter-spacing: normal;">
                    <svg viewBox="0 0 24 24" width="24" height="24" xmlns="http://www.w3.org/2000/svg">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                    </svg>
                    Continue with VIT Google
                </button>
                
                <div style="display: flex; align-items: center; margin-bottom: 2rem;">
                    <div style="flex: 1; height: 1px; background: rgba(255,255,255,0.1);"></div>
                    <div style="padding: 0 1rem; font-size: 12px; color: var(--color-text-muted); text-transform: uppercase; letter-spacing: 0.1em;">Organizational Access Only</div>
                    <div style="flex: 1; height: 1px; background: rgba(255,255,255,0.1);"></div>
                </div>
                
                <div style="text-align: left; display: flex; flex-direction: column; gap: 14px; margin-bottom: 2rem;">
                    <div style="display: flex; align-items: center; gap: 12px; color: #FFF; font-size: 14px; font-weight: 500;">
                        <div style="width: 10px; height: 10px; border-radius: 50%; background: var(--neon-cyan); box-shadow: 0 0 10px var(--neon-cyan);"></div>
                        Secure QR Attendance
                    </div>
                    <div style="display: flex; align-items: center; gap: 12px; color: #FFF; font-size: 14px; font-weight: 500;">
                        <div style="width: 10px; height: 10px; border-radius: 50%; background: var(--neon-purple); box-shadow: 0 0 10px var(--neon-purple);"></div>
                        AI Quiz Generation
                    </div>
                    <div style="display: flex; align-items: center; gap: 12px; color: #FFF; font-size: 14px; font-weight: 500;">
                        <div style="width: 10px; height: 10px; border-radius: 50%; background: var(--neon-green); box-shadow: 0 0 10px var(--neon-green);"></div>
                        Adaptive Learning Paths
                    </div>
                    <div style="display: flex; align-items: center; gap: 12px; color: #FFF; font-size: 14px; font-weight: 500;">
                        <div style="width: 10px; height: 10px; border-radius: 50%; background: var(--neon-gold); box-shadow: 0 0 10px var(--neon-gold);"></div>
                        Topic Weakness Analytics
                    </div>
                </div>
                
                <div style="font-size: 12px; color: var(--color-text-muted); background: rgba(0,0,0,0.3); padding: 12px; border-radius: var(--radius-sm); border: 1px solid rgba(255,255,255,0.05);">
                    Use <strong>@vitstudent.ac.in</strong> or <strong>@vit.ac.in</strong>
                </div>
            </div>
        </div>
    `;

    async function init() {
        const btn = document.getElementById('google-login-btn');
        const defaultText = btn.innerHTML;
        
        btn.addEventListener('click', async () => {
            try {
                btn.innerHTML = '<div class="spinner" style="margin: 0 auto;"></div>';
                btn.disabled = true;
                
                const user = await loginWithGoogle();
                if (user) {
                    // Router handles redirect based on auth state change observer
                } else {
                    // Popup closed
                    btn.innerHTML = defaultText;
                    btn.disabled = false;
                }
            } catch (err) {
                console.error(err);
                btn.innerHTML = defaultText;
                btn.disabled = false;
                
                const msg = err.message || 'Login failed';
                alert(msg);
            }
        });
    }

    return { template, init };
}
