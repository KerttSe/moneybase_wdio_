import { inflateSync } from 'zlib'

/**
 * Mean R, G, B of an 8-bit, non-interlaced RGB or RGBA PNG (what Appium screenshots are), using only Node's zlib.
 * Samples every `step`-th pixel of every `step`-th row.
 */
export function pngMeanRgb(png: Buffer, step = 4): [number, number, number] {
  return pngRegionStats(png, step).mean
}

/**
 * Mean R, G, B and the share of near-white pixels (all channels >= 220) inside a region given as fractions of the
 * width and height ([left, top, right, bottom], default the whole image).
 */
export function pngRegionStats(png: Buffer, step = 4, region: [number, number, number, number] = [0, 0, 1, 1]): { mean: [number, number, number]; white: number } {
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
  let n = 0, white = 0
  const [x0, y0, x1, y1] = [Math.floor(region[0] * width), Math.floor(region[1] * height), Math.ceil(region[2] * width), Math.ceil(region[3] * height)]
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
    if (y % step === 0 && y >= y0 && y < y1) {
      for (let x = x0 - (x0 % step); x < x1; x += step) {
        if (x < x0) continue
        const r = line[x * bpp], g = line[x * bpp + 1], b = line[x * bpp + 2]
        sums[0] += r; sums[1] += g; sums[2] += b; n++
        if (r >= 220 && g >= 220 && b >= 220) white++
      }
    }
    prev = line
  }
  return { mean: [sums[0] / n, sums[1] / n, sums[2] / n], white: white / n }
}
