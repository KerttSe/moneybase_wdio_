import { inflateSync } from 'zlib'

/**
 * Mean R, G, B of an 8-bit, non-interlaced RGB or RGBA PNG (what Appium screenshots are), using only Node's zlib.
 * Samples every `step`-th pixel of every `step`-th row.
 */
export function pngMeanRgb(png: Buffer, step = 4): [number, number, number] {
  if (png.readUInt32BE(0) !== 0x89504e47) throw new Error('pngMeanRgb: not a PNG')
  let width = 0, height = 0, bitDepth = 0, colorType = 0, interlace = 0
  const idat: Buffer[] = []
  for (let at = 8; at < png.length;) {
    const len = png.readUInt32BE(at)
    const type = png.toString('ascii', at + 4, at + 8)
    const data = png.subarray(at + 8, at + 8 + len)
    if (type === 'IHDR') {
      width = data.readUInt32BE(0); height = data.readUInt32BE(4)
      bitDepth = data[8]; colorType = data[9]; interlace = data[12]
    } else if (type === 'IDAT') idat.push(data)
    else if (type === 'IEND') break
    at += 12 + len
  }
  if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6) || interlace !== 0) {
    throw new Error(`pngMeanRgb: unsupported PNG (bit depth ${bitDepth}, colour type ${colorType}, interlace ${interlace})`)
  }
  const bpp = colorType === 6 ? 4 : 3
  const stride = width * bpp
  const raw = inflateSync(Buffer.concat(idat))
  let prev = Buffer.alloc(stride)
  const sums = [0, 0, 0]
  let n = 0
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]
    const line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)))
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? line[i - bpp] : 0
      const b = prev[i]
      const c = i >= bpp ? prev[i - bpp] : 0
      let add = 0
      if (filter === 1) add = a
      else if (filter === 2) add = b
      else if (filter === 3) add = (a + b) >> 1
      else if (filter === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
        add = pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      }
      line[i] = (line[i] + add) & 0xff
    }
    if (y % step === 0) {
      for (let x = 0; x < width; x += step) {
        sums[0] += line[x * bpp]; sums[1] += line[x * bpp + 1]; sums[2] += line[x * bpp + 2]; n++
      }
    }
    prev = line
  }
  return [sums[0] / n, sums[1] / n, sums[2] / n]
}
