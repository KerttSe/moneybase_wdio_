#!/usr/bin/env node
/**
 * Turn a run's allure-results into "matrix view" results: one Allure test per row of the lead's
 * Test Automation Matrix (src/data/leadMatrixMap.json), so the report totals match the workbook.
 *
 *   node scripts/allureMatrixReport.cjs <allure-results> <out-dir>
 *   npx allure-commandline@2 generate <out-dir> -o allure-report --clean
 *
 * A case's tests are every test from the spec files the matrix names for it, on the platforms the
 * matrix row lists. Its status is the worst of them (failed > broken > passed > skipped); the
 * underlying tests appear as its steps. A case with no test in this run is reported as skipped,
 * so the total is always the number of matrix rows and gaps stay visible. Tests outside the
 * matrix are not part of this report; the technical report keeps them.
 */
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const [inDir, outDir] = process.argv.slice(2)
if (!inDir || !outDir) {
  console.error('Usage: node scripts/allureMatrixReport.cjs <allure-results> <out-dir>')
  process.exit(2)
}
const map = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'data', 'leadMatrixMap.json'), 'utf8'))

const RANK = { failed: 3, broken: 2, passed: 1, skipped: 0 }
const worst = statuses => statuses.reduce((a, b) => (RANK[b] > RANK[a] ? b : a), 'skipped')
const label = (result, name) => (result.labels || []).find(l => l.name === name)?.value
const platformsFor = os => (os === 'iOS' ? ['iOS'] : os === 'Android' ? ['Android'] : ['iOS', 'Android'])

fs.rmSync(outDir, { recursive: true, force: true })
fs.mkdirSync(outDir, { recursive: true })

// Index the run's finished tests by spec file name and platform.
const bySpec = new Map()
let runTests = 0
for (const file of fs.readdirSync(inDir)) {
  const src = path.join(inDir, file)
  if (!fs.statSync(src).isFile()) continue
  if (file.endsWith('-result.json')) {
    const result = JSON.parse(fs.readFileSync(src, 'utf8'))
    if (!result.status) continue // unfinished (session crashed mid-test)
    runTests++
    const spec = path.basename(String(result.fullName || '').split('#')[0])
    const platform = /ios/i.test(label(result, 'platform') || '') ? 'iOS' : 'Android'
    const key = `${spec}|${platform}`
    if (!bySpec.has(key)) bySpec.set(key, [])
    bySpec.get(key).push(result)
  } else if (!file.endsWith('-container.json')) {
    // Attachments, environment.properties, executor.json, categories.json keep their names,
    // so steps copied from the original tests still find their screenshots and logs.
    fs.copyFileSync(src, path.join(outDir, file))
  }
}

const counts = { passed: 0, failed: 0, broken: 0, skipped: 0 }
for (const c of map.cases) {
  const platforms = platformsFor(c.os)
  const tests = c.specs.flatMap(spec => platforms.flatMap(p =>
    (bySpec.get(`${spec}|${p}`) || []).map(t => ({ t, p, spec }))))
  const ran = tests.filter(({ t }) => t.status !== 'skipped')
  const status = ran.length ? worst(ran.map(({ t }) => t.status)) : 'skipped'
  counts[status]++

  const starts = tests.map(({ t }) => t.start).filter(Boolean)
  const stops = tests.map(({ t }) => t.stop).filter(Boolean)
  const firstBad = ran.find(({ t }) => t.status === status && status !== 'passed')
  const id = crypto.createHash('md5').update(`lead-matrix:${c.id}`).digest('hex')
  const result = {
    uuid: crypto.randomUUID(),
    historyId: id,
    testCaseId: id,
    name: `${c.id} ${c.title}`,
    fullName: `lead-matrix#${c.id}`,
    status,
    statusDetails: firstBad
      ? { message: `[${firstBad.p}] ${firstBad.t.name}: ${firstBad.t.statusDetails?.message || status}`, trace: firstBad.t.statusDetails?.trace }
      : tests.length ? {} : { message: `Not run in this build (specs: ${c.specs.join(', ')}; ${platforms.join(' & ')})` },
    stage: 'finished',
    description: `${c.status} (${c.os}). Specs: ${c.specs.join(', ')}`,
    start: starts.length ? Math.min(...starts) : Date.now(),
    stop: stops.length ? Math.max(...stops) : Date.now(),
    labels: [
      { name: 'parentSuite', value: c.section || 'Other' },
      { name: 'suite', value: c.module || c.section || 'Other' },
      { name: 'feature', value: c.section || 'Other' },
      { name: 'story', value: c.module || c.section || 'Other' },
      { name: 'tag', value: c.status },
      { name: 'tag', value: c.os },
      { name: 'severity', value: c.status === 'Automated' ? 'normal' : 'minor' },
    ],
    links: [],
    parameters: [],
    steps: tests.map(({ t, p, spec }) => ({
      name: `[${p}] ${spec} › ${t.name}`,
      status: t.status,
      statusDetails: t.statusDetails || {},
      stage: 'finished',
      start: t.start,
      stop: t.stop,
      steps: t.steps || [],
      attachments: t.attachments || [],
      parameters: [],
    })),
    attachments: [],
  }
  fs.writeFileSync(path.join(outDir, `${result.uuid}-result.json`), JSON.stringify(result))
}

// Put the matrix totals next to the run's own environment info.
const envFile = path.join(outDir, 'environment.properties')
const env = fs.existsSync(envFile) ? fs.readFileSync(envFile, 'utf8').replace(/\n*$/, '\n') : ''
fs.writeFileSync(envFile, env +
  `Matrix.Source=${map.source}\n` +
  `Matrix.Cases=${map.cases.length} (Automated ${map.cases.filter(c => c.status === 'Automated').length}, Partially ${map.cases.filter(c => c.status !== 'Automated').length})\n` +
  `Matrix.Passed=${counts.passed}\nMatrix.Failed=${counts.failed + counts.broken}\nMatrix.NotRun=${counts.skipped}\n` +
  `Run.Tests=${runTests}\n`)

console.log(`[matrix] ${map.cases.length} cases from ${runTests} run tests: passed ${counts.passed}, failed ${counts.failed}, broken ${counts.broken}, not run ${counts.skipped}`)
