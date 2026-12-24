import { cpSync, readFileSync, writeFileSync } from 'node:fs'
// Preserve the original entry byte for byte. The extra launcher only selects a scene.
const jump = `<script>
 document.addEventListener('DOMContentLoaded',()=>{
   const n=Number(location.hash.match(/^#chapter=([1-5])$/)?.[1])
   if(!n)return
   document.getElementById('title-screen').classList.remove('active')
   Game.scanUnlocked=n>2
   Game.memoryReplayUnlocked=n>3
   Game.loadScene(n,1)
 })
</script>`
const chapter = readFileSync('../index.html', 'utf8').replace('</body>', jump + '\n</body>')
if (process.argv.includes('--pages')) {
  writeFileSync('../play/classic.html', chapter.replace('<head>', '<head>\n    <base href="../">'))
} else {
  const out = 'dist/compare'
  cpSync('compare', out, { recursive: true })
  cpSync('dist/FRACTURE.html', out + '/new.html')
  for (const path of ['index.html', 'about.html', 'js', 'css'])
    cpSync('../' + path, out + '/old/' + path, { recursive: true })
  writeFileSync(out + '/old/chapter.html', chapter)
  const local = readFileSync('compare/index.html', 'utf8')
    .replace('../../index.html', 'old/index.html')
    .replace('../../play/classic.html', 'old/chapter.html')
    .replaceAll('../../play/', 'new.html')
  writeFileSync(out + '/index.html', local)
}
