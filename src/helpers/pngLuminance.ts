import { inflateSync } from 'zlib'

/**
 * Mean luminance (0 = black .. 255 = white) of an 8-bit RGB or RGBA PNG, skipping the top `skipTopFraction` of rows
 * (the status bar). Dependency-free: decodes the PNG with zlib and undoes the per-row filters.
 */
export function pngMeanLuminance(png: Buffer, skipTopFraction = 0.12): number {
  if (png.readUInt32BE(0) !== 0x89504e47) throw new Error('pngMeanLuminance: not a PNG')
  let pos = 8
  let width = 0
  let height = 0
  let colorType = 0
  let bitDepth = 0
  const idat: Buffer[] = []
  while (pos < png.length) {
    const len = png.readUInt32BE(pos)
    const type = png.toString('ascii', pos + 4, pos + 8)
    const data = png.subarray(pos + 8, pos + 8 + len)
    if (type === 'IHDR') {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      bitDepth = data[8]
      colorType = data[9]
    } else if (type === 'IDAT') idat.push(data)
    else if (type === 'IEND') break
    pos += 12 + len
  }
  const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : 0
  if (bitDepth !== 8 || !bpp) throw new Error(`pngMeanLuminance: unsupported PNG (bit depth ${bitDepth}, colour type ${colorType})`)
  const raw = inflateSync(Buffer.concat(idat))
  const stride = width * bpp
  let prev = Buffer.alloc(stride)
  let cur = Buffer.alloc(stride)
  const startRow = Math.floor(height * skipTopFraction)
  let sum = 0
  let count = 0
  for (let y = 0; y < height; y++) {
    const off = y * (stride + 1)
    const filter = raw[off]
    for (let i = 0; i < stride; i++) {
      const x = raw[off + 1 + i]
      const a = i >= bpp ? cur[i - bpp] : 0
      const b = prev[i]
      const c = i >= bpp ? prev[i - bpp] : 0
      let v = x
      if (filter === 1) v = x + a
      else if (filter === 2) v = x + b
      else if (filter === 3) v = x + ((a + b) >> 1)
      else if (filter === 4) {
        const p = a + b - c
        const pa = Math.abs(p - a)
        const pb = Math.abs(p - b)
        const pc = Math.abs(p - c)
        v = x + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)
      }
      cur[i] = v & 0xff
    }
    if (y >= startRow) {
      // Sample every 4th pixel: plenty for a mean.
      for (let px = 0; px < width; px += 4) {
        const i = px * bpp
        sum += 0.2126 * cur[i] + 0.7152 * cur[i + 1] + 0.0722 * cur[i + 2]
        count++
      }
    }
    const t = prev
    prev = cur
    cur = t
  }
  return Math.round(sum / Math.max(count, 1))
}
