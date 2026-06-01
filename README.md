# SmartClass AI 🎓✨

SmartClass AI is an intelligent, real-time educational platform that bridges the gap between traditional teaching and AI-driven adaptive learning. Built with modern web technologies, it features role-based dashboards, live video classrooms, dynamic QR attendance, class-specific assignments, and a powerful AI engine to personalize the learning experience for every student.

## 🚀 Key Features & Research Contributions

The platform implements state-of-the-art educational tech research features to ensure maximum student engagement and academic success:

- **🤖 AI-Generated Quizzes**: Automatically generate context-aware, topic-specific quizzes using the Google Gemini 2.0 API. Includes a smart builder allowing for strict manual review, time limits, scheduling, and explicit class assignments.
- **📚 Class-Specific Assignments**: A fully-fledged assignment system allowing teachers to assign tasks and upload instructional documents to specific classes. Students receive filtered feeds and submit file solutions encoded locally.
- **📈 At-Risk Student Prediction**: An intelligent predictive model that actively monitors student performance and attendance, automatically flagging students who may need intervention before they fall behind.
- **🧠 Personalized Learning Path**: Dynamically generates tailored curriculum and learning steps for students based on their historical quiz performance and detected weaknesses.
- **📊 Topic Weakness Detection**: Deep analytics and visual heatmaps that allow teachers to identify class-wide knowledge gaps at a glance.
- **📡 Offline Mode + Sync**: Full Firebase offline persistence ensures the app functions seamlessly without internet connectivity, syncing all data securely when back online.
- **✅ Global Attendance Tracking**: Fully automated attendance logging directly linked to live Video Sessions, QR Scans, and *even Quiz Completions*. Includes personal student logs and a global teacher dashboard timeline.
- **🎮 Gamification & Engagement**: Students earn points, levels, and dynamic badges. Features a live competitive leaderboard to drive engagement.
- **🔔 Smart Notifications & Class Broadcasting**: Real-time push alerts and targeted session broadcasting for live quizzes, QR sessions, and new class invites.
- **🎥 Live Video Classrooms**: Fully integrated live video sessions with real-time controls and class-specific targeting.
- **📱 QR Code Attendance**: Frictionless, secure classroom attendance tracking using dynamically broadcasted QR codes.

## 🛠️ Tech Stack

- **Frontend Core**: HTML5, Vanilla JavaScript (ES6+), CSS3
- **Design System**: Modern Glassmorphism, tailored HSL color palettes, Micro-animations, CSS Grid/Flexbox
- **Build Tool**: Vite
- **Backend/Database**: Firebase (Firestore, Authentication)
- **File Storage**: Base64 local encoding pushed directly to Firestore (Prototype Optimized)
- **AI Integration**: Google Gemini API (gemini-1.5-flash / gemini-2.0-flash)
- **Data Visualization**: Chart.js
- **QR Utilities**: html5-qrcode, qrcode

## 🔒 Security & Access Control

Security is a primary focus of this architecture. Strict access controls ensure data integrity, API cost-optimization, and privacy across the platform:

1. **Role-Based Access Control (RBAC)**: 
   - Secure routing restricts access based on three strictly enforced roles: `Student`, `Teacher`, and `Admin`.
   - Roles are automatically determined by secure institutional email domain mapping (e.g., `@vit.ac.in` vs `@vitstudent.ac.in`), with strict hardcoded admin overrides.
2. **Firestore Security Rules (Implicit Design)**:
   - Deep client-side filtering and robust data schemas prevent unintentional data leakage between non-enrolled classes.
   - Students can only submit attempts for *active* live quizzes assigned explicitly to them.
   - Teachers have scoped access bounded to their created classes, sessions, and quizzes.
3. **API Cost Optimization & Protection**:
   - Client-side token gatekeeping for external AI APIs. No Gemini API tokens are consumed until explicit user action (e.g. hitting "Generate") occurs, preventing idle token drain.

## ⚙️ Local Development Setup

1. **Clone the repository**
2. **Install dependencies**:
   ```bash
   npm install
   ```
3. **Configure Environment Variables**:
   Create a `.env` file in the root directory and add your keys:
   ```env
   VITE_FIREBASE_API_KEY="your-key"
   VITE_FIREBASE_AUTH_DOMAIN="your-domain"
   VITE_FIREBASE_PROJECT_ID="your-project-id"
   VITE_FIREBASE_STORAGE_BUCKET="your-bucket"
   VITE_FIREBASE_MESSAGING_SENDER_ID="your-sender-id"
   VITE_FIREBASE_APP_ID="your-app-id"
   VITE_GEMINI_API_KEY="your-gemini-key"
   ```
4. **Run the development server**:
   ```bash
   npm run dev
   ```

## 🌐 Deployment to Render (or Vercel)

This project is fully optimized for static site deployment on platforms like Render, Vercel, or Netlify.

### Steps for Render:
1. Create a new **Static Site** on Render.com.
2. Connect this GitHub repository.
3. **Build Command**: `npm install && npm run build`
4. **Publish Directory**: `dist`
5. **Environment Variables**: Add all variables from your local `.env` file (e.g., `VITE_FIREBASE_API_KEY`, `VITE_GEMINI_API_KEY`) into the Render Environment Variables dashboard.
6. Click **Deploy**! Render will handle the Vite build process and serve the optimized static assets automatically.
