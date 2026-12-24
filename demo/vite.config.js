import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// The original game uses classic script globals. Export just the chapter data
// and tuning without changing the original entry point or booting its canvas.
export default {
  plugins: [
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
        return source.join('\n') + '\nexport {CONFIG, LevelData}'
      },
    },
  ],
}
