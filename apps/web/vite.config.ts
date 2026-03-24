import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

const pkg = (name: string) => path.resolve(__dirname, `../../packages/${name}/src`)

export default defineConfig({
  plugins: [react(), tailwindcss()],
  optimizeDeps: {
    // Ensure workspace packages' deps are resolved from app's node_modules
    include: ['lucide-react', 'react', 'react-dom', 'react-router-dom', '@tanstack/react-query', 'recharts'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      // Explicit sub-path aliases (must come before the base alias)
      '@grc/shared/ui': path.resolve(pkg('shared'), 'components/ui/index.ts'),
      '@grc/shared/lib': path.resolve(pkg('shared'), 'lib'),
      '@grc/shared/types': path.resolve(pkg('shared'), 'types'),
      '@grc/shared': pkg('shared'),
      '@grc/assets': pkg('assets'),
      '@grc/risks': pkg('risks'),
      '@grc/measures': pkg('measures'),
      '@grc/dora': pkg('dora'),
      '@grc/bcm': pkg('bcm'),
      '@grc/dashboard': pkg('dashboard'),
      '@grc/audit': pkg('audit'),
      '@grc/bsi': pkg('bsi'),
    },
  },
})
