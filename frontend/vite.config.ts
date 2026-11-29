import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Configuração do Vite com plugin oficial do Tailwind CSS v4 e React.
export default defineConfig({
  plugins: [react(), tailwindcss()],
})
