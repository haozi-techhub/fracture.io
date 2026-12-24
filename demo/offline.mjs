// Everything is modelled/rendered locally. Inline the Vite output for file://.
import { readFileSync, writeFileSync } from 'node:fs'
const read = (p) => readFileSync(p, 'utf8')
const assets = (p) => read('dist/' + p)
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
writeFileSync('dist/FRACTURE.html', html)
