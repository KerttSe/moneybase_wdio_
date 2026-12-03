import { browser } from '@wdio/globals'
import { inflateSync } from 'node:zlib'

/**
 * The iOS 2.26 Auto Top-Up amount chips expose no selected/checked state or Selected trait in the accessibility
 * tree, so the selected chip is found by colour: it is filled, the others are outlined. Each chip is captured with
 * an element screenshot and compared by mean colour; a chip whose colour stands apart from the rest is selected.
 */

/** Mean RGB of an 8-bit RGB/RGBA PNG (the format Appium element screenshots use). */
export function pngMeanRgb(base64: string): [number, number, number] {
  const buf = Buffer.from(base64, 'base64')
  let pos = 8
  let width = 0
  let height = 0
  let colorType = 0
  const idat: Buffer[] = []
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos)
    const type = buf.toString('ascii', pos + 4, pos + 8)
    const data = buf.subarray(pos + 8, pos + 8 + len)
    if (type === 'IHDR') {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      if (data[8] !== 8 || data[12] !== 0) throw new Error('pngMeanRgb: only 8-bit non-interlaced PNGs are supported')
      colorType = data[9]
    } else if (type === 'IDAT') idat.push(data)
    else if (type === 'IEND') break
    pos += 12 + len
  }
  const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : 0
  if (!bpp) throw new Error(`pngMeanRgb: unsupported PNG colour type ${colorType}`)
  const raw = inflateSync(Buffer.concat(idat))
  const stride = width * bpp
  const prev = Buffer.alloc(stride)
  const cur = Buffer.alloc(stride)
  const sum = [0, 0, 0]
  for (let y = 0; y < height; y++) {
    const off = y * (stride + 1)
    const filter = raw[off]
    for (let x = 0; x < stride; x++) {
      const v = raw[off + 1 + x]
      const a = x >= bpp ? cur[x - bpp] : 0
      const b = prev[x]
      const c = x >= bpp ? prev[x - bpp] : 0
      let out = v
      if (filter === 1) out = v + a
      else if (filter === 2) out = v + b
      else if (filter === 3) out = v + ((a + b) >> 1)
      else if (filter === 4) {
        const p = a + b - c
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
        out = v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)
      }
      cur[x] = out & 0xff
    }
    for (let x = 0; x < width; x++) for (let k = 0; k < 3; k++) sum[k] += cur[x * bpp + k]
    cur.copy(prev)
  }
  const n = width * height || 1
  return [sum[0] / n, sum[1] / n, sum[2] / n]
}

/** Index of the chip whose colour stands apart from the others, or -1 when all chips look alike. */
export async function selectedChipIndexByColour(chips: WebdriverIO.Element[], minDistance = 35) {
  const means: Array<[number, number, number]> = []
  for (const chip of chips) means.push(pngMeanRgb(await browser.takeElementScreenshot(await chip.elementId)))
  if (means.length < 2) return -1
  const dist = (p: number[], q: number[]) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
  // Distance of each chip to the closest other chip: the selected one is far from all the rest.
  const isolation = means.map((m, i) => Math.min(...means.filter((_, j) => j !== i).map((o) => dist(m, o))))
  const best = isolation.indexOf(Math.max(...isolation))
  const others = isolation.filter((_, i) => i !== best)
  console.log(`[chipSelection] mean colours ${means.map((m) => m.map(Math.round).join('/')).join(' | ')}; isolation ${isolation.map(Math.round).join(',')}`)
  return isolation[best] >= minDistance && others.every((d) => d < minDistance) ? best : -1
}
