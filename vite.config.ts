import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages では /rubima-editor/ 配下で配信されるため、CI 時のみ base を切り替える
export default defineConfig({
  plugins: [react()],
  base: process.env.GITHUB_ACTIONS ? '/rubima-editor/' : '/',
});
