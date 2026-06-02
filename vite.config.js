import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  root: '.',
  publicDir: 'assets',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        admin: resolve(__dirname, 'admin.html'),
        analytics: resolve(__dirname, 'analytics.html'),
        assignments: resolve(__dirname, 'assignments.html'),
        attendance: resolve(__dirname, 'attendance.html'),
        leaderboard: resolve(__dirname, 'leaderboard.html'),
        quiz: resolve(__dirname, 'quiz.html'),
        student: resolve(__dirname, 'student.html'),
        teacher: resolve(__dirname, 'teacher.html')
      }
    }
  },
  server: {
    port: 3000,
    open: true
  }
});
