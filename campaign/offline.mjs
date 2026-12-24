// Inline the Vite output for file:// or the existing repo-root Pages site.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
const pages = process.argv.includes('--pages')
const read = (p) => readFileSync(p, 'utf8')
const assets = (p) => read((pages ? 'dist/pages/' : 'dist/') + p)
const license = read('node_modules/three/LICENSE')
const html = assets('index.html')
  .replace(/<link rel="stylesheet"[^>]* href="(.+?\.css)">/, (_, p) => '<style>' + assets(p) + '</style>')
  .replace(
    /<script type="module"[^>]* src="(.+?\.js)"><\/script>/,
    (_, p) =>
      '<script type="module">\n/* Three.js\n' +
      license +
      ' */\n' +
      assets(p).replaceAll('</script', '<\\/script') +
      '\n</script>',
  )
if (html.includes('./assets/') || !html.includes(license)) throw Error('Expected single inline entry')
if (pages) {
  for (const file of readdirSync('src/audio').filter((name) => name.endsWith('.mp3'))) {
    if (!html.includes('../campaign/src/audio/' + file)) throw Error('Missing Pages audio link: ' + file)
  }
  mkdirSync('../play', { recursive: true })
  writeFileSync('../play/index.html', html)
} else {
  writeFileSync('dist/FRACTURE.html', html)
}
