import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Escreve no HTML a lista dos arquivos de cada tela. O service worker (public/sw.js) lê esta lista
// para guardar o app inteiro no aparelho, inclusive telas ainda não abertas. O xlsx fica de fora: o backup exige internet.
const listaDeTelas = {
  name: 'raiz-lista-de-telas',
  transformIndexHtml: {
    order: 'post',
    handler(html, { bundle }) {
      if (!bundle) return html
      const files = Object.keys(bundle).filter(f => /\.(js|css)$/.test(f) && !/xlsx/.test(f)).map(f => '/' + f)
      return html.replace('</head>', `  <meta name="raiz-assets" content="${files.join(' ')}" />\n  </head>`)
    },
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), listaDeTelas],
})
