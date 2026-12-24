import { readFileSync } from 'node:fs'
import { basename } from 'node:path'
import { fileURLToPath } from 'node:url'

// The original game uses classic script globals. Export just the chapter data
// and tuning without changing the original entry point or booting its canvas.
export default {
  resolve: { dedupe: ['three'] },
  server: {
    fs: {
      allow: [
        fileURLToPath(new URL('.', import.meta.url)),
        fileURLToPath(new URL('../demo/src/', import.meta.url)),
      ],
    },
  },
  plugins: [
    {
      // The existing Pages site serves the repo root. Reuse the MP3s there,
      // leaving the standalone build fully embedded for offline playback.
      name: 'fracture-pages-audio',
      apply: (_, env) => env.command === 'build' && env.mode === 'pages',
      enforce: 'pre',
      load(id) {
        const [path, query] = id.split('?')
        if (query !== 'inline' || !path.endsWith('.mp3')) return
        return 'export default ' + JSON.stringify('../campaign/src/audio/' + basename(path))
      },
    },
    {
      name: 'fracture-chapter',
      resolveId(id) {
        if (id === 'fracture:original') return '\0' + id
      },
      load(id) {
        if (id !== '\0fracture:original') return
        const source = ['config', 'story'].map((name) => {
          const path = fileURLToPath(new URL('../js/' + name + '.js', import.meta.url))
          this.addWatchFile(path)
          return readFileSync(path, 'utf8')
        })
        return source.join('\n') + '\nexport {CONFIG, LevelData, StoryData}'
      },
    },
  ],
}
