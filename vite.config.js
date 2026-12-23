import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// בפיתוח: הממשק רץ על 5173, וכל קריאה ל-/api מועברת לשרת הדמה על 3001
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
    proxy: { '/api': 'http://localhost:3001' }
  }
});
