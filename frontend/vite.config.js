import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

function servePlaylistMime({ middlewares }) {
  middlewares.use((request, response, next) => {
    if (request.url?.split('?')[0].endsWith('.m3u8')) {
      response.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
    }
    next();
  });
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), {
    name: 'harstream-playlist-mime',
    configureServer: servePlaylistMime,
    configurePreviewServer: servePlaylistMime,
  }],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Core React runtime — always needed
          if (id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/react-router-dom/') ||
              id.includes('node_modules/react-hot-toast/')) {
            return 'vendor-react';
          }
          // Animation & icons — loaded on all pages but separatable
          if (id.includes('node_modules/framer-motion/') ||
              id.includes('node_modules/react-icons/') ||
              id.includes('node_modules/@mui/')) {
            return 'vendor-ui';
          }
          // HLS / video player — heavy, only needed on /watch route
          if (id.includes('node_modules/hls.js/') ||
              id.includes('node_modules/react-player/')) {
            return 'vendor-media';
          }
          // Redux toolkit (used in some slices)
          if (id.includes('node_modules/@reduxjs/') ||
              id.includes('node_modules/react-redux/')) {
            return 'vendor-redux';
          }
          // Particle effects — used only on landing/intro
          if (id.includes('node_modules/tsparticles') ||
              id.includes('node_modules/@tsparticles') ||
              id.includes('node_modules/react-tsparticles')) {
            return 'vendor-particles';
          }
          // MUI icons are especially heavy — isolate them
          if (id.includes('node_modules/@mui/icons-material')) {
            return 'vendor-mui-icons';
          }
        }
      }
    }
  }
})
