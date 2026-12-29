// Only the standalone trial uses sessionStorage. The story stores its feed in the chapter save.
const slot = 'fracture.trial.power.v1'
export const feeds = {
  service: { letter: 'A', name: '红外检修', path: [6, 7, 11], effect: '关闭前方第一道光束，放弃监控残片。' },
  camera: { letter: 'B', name: '第二机位', path: [9, 13, 14], effect: '恢复走廊监控，保留两道红外。' },
}
export const isPowerBranch = (id) => typeof id === 'string' && Object.hasOwn(feeds, id)

export function readTrial() {
  try {
    const data = JSON.parse(sessionStorage.getItem(slot))
    if (isPowerBranch(data?.branch) && [4, 5, 6].includes(data.cp)) return data
  } catch {
    // Storage may be unavailable for offline files.
  }
  return null
}
export function storeTrial(branch, cp, pending = false) {
  try {
    if (branch) sessionStorage.setItem(slot, JSON.stringify({ branch, cp, pending }))
    else sessionStorage.removeItem(slot)
  } catch {
    // Movement and retries still use the current Sector.
  }
}

export class Wiring {
  branch = ''
  connected = 0
  get path() {
    return feeds[this.branch]?.path || []
  }
  get ready() {
    return this.connected === 3
  }
  tap(index) {
    const branch = Object.keys(feeds).find((id) => feeds[id].path[0] === index)
    if (branch && this.branch !== branch) {
      this.branch = branch
      this.connected = 1
    } else if (Number.isInteger(index) && this.path[this.connected] === index) {
      this.connected++
    } else if (index === 15 && this.ready) {
      return this.branch
    } else return false
    return true
  }
  undo() {
    if (this.connected > 0) this.connected--
    if (!this.connected) this.branch = ''
  }
}
