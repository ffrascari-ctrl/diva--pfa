import { lightDirectory } from './acesso-leve.mjs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const envyLesson = {
  id: 'pfa-video-028',
  title: 'Inveja e inconsciente',
  summary: 'Como a inveja pode agir sem que a pessoa a reconheça em si.',
  content: '',
  video: 'https://www.youtube.com/watch?v=a77RQd0VQ8k',
  pdf: '',
  duration: '8min08s',
  pages: [],
  origin: 'aulas-gravadas',
  thumbnail: '/inveja-e-inconsciente.webp',
}

const shortId = '_YxFBCVyAIA'
const shortLesson = {
  id: 'pfa-video-029',
  title: 'O orgulho de ser vítima',
  summary: 'Quando o apego ao papel de vítima passa a proteger a imagem que fazemos de nós mesmos? Após a entrevista, Fernando Frascari relaciona essa questão ao conceito de núcleo neurótico na PFA.',
  content: '',
  video: `https://www.youtube.com/shorts/${shortId}`,
  pdf: '',
  duration: '2min12s',
  pages: [],
  origin: 'aulas-gravadas',
}

export default defineConfig({
  plugins: [
    react(),
    lightDirectory([envyLesson, shortLesson]),
    {
      name: 'apresentacao-do-curso-pfa',
      transformIndexHtml(html) {
        return html
          .replace('"image":"/curso-introducao-pfa.webp"', '"image":"/curso-introducao-pfa.webp","video":"/curso-introducao-pfa.mp4"')
          .replace("item.category==='apostilas'?'da apostila':'do livro'", "{apostilas:'da apostila',cursos:'do curso',livros:'do livro'}[item.category]")
      },
    },
    {
      name: 'aulas-gravadas',
      transformIndexHtml(html) {
        const catalog = 'let catalog=load(STORAGE.course,null);'
        const addLessons = `CORE_COURSE.modules.find(m=>m.id===VIDEO_MODULE_ID).lessons.push(...${JSON.stringify([envyLesson, shortLesson])});`
        // As aulas sobre vícios e inveja compartilhavam o código 027 em catálogos antigos.
        const savedLessons = `
          const original = [];
          const seenVideos = new Set();
          for (const saved of module.lessons) {
            const vid = videoId(saved.video);
            if (saved.id === 'pfa-video-027' && vid === 'a77RQd0VQ8k') {
              saved.id = '${envyLesson.id}';
            }
            if ((saved.id === 'pfa-video-027' && vid === '0F6ZgsYbIhw') ||
                (saved.id === '${envyLesson.id}' && vid === 'a77RQd0VQ8k')) {
              if (seenVideos.has(vid)) continue;
              seenVideos.add(vid);
            }
            original.push(saved);
          }`
        return html
          .replace('const original=module.lessons;', savedLessons)
          .replace(catalog, addLessons + '\n' + catalog)
          .replace('</head>', `<style>
            .video-lesson-block .video[src$="/${shortId}"] {
              aspect-ratio: 9 / 16;
              max-width: clamp(200px, 45vh, 405px);
              margin-inline: auto;
            }
          </style></head>`)
          .replace('thumb=vid?', 'thumb=l.thumbnail?escapeHtml(l.thumbnail):vid?')
      },
    },
  ],
})
