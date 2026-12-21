import { browser } from '@wdio/globals'
import { LoginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import VopPage from '../../../pages/VopPage'
import { AUTH } from '../../../data/credentials'

// VOP_KNOWN_IBAN / VOP_KNOWN_NAME: a Moneybase IBAN of another of our test accounts and its holder name. The surname
// is misspelt by its last letter; the VOP sheet is closed before the SMS code, nothing is saved.
describe('[TC5820] VOP - near-matching name', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC5820] A near-matching name shows Close Match with the name held by the bank', async function () {
    const iban = (process.env.VOP_KNOWN_IBAN || '').replace(/\s/g, '')
    const holder = (process.env.VOP_KNOWN_NAME || '').trim()
    const [first, ...rest] = holder.split(/\s+/)
    const last = rest.join(' ')
    if (!/^MT\d{2}[A-Z0-9]{20,}$/.test(iban) || !first || last.length < 3) throw new Error('TEST_PRECONDITION: TC5820 needs VOP_KNOWN_IBAN and a two-word VOP_KNOWN_NAME')
    const near = `${last.slice(0, -1)}${last.slice(-1) === 'i' ? 'y' : 'i'}`
    await new LoginPage().loginFlow(AUTH)
    await home.ensureIndividualAccount()
    if (browser.isAndroid) {
      const { result, texts } = await new AddBeneficiaryPage().readVopResultAndroid({ name: first, surname: near, iban, bic: 'CCUHMTMTXXX', country: 'Malta' })
      if (result !== 'Close Match') throw new Error(`TC5820: expected Close Match for a misspelt surname, got "${result}" (Android)`)
      if (!texts.some((l) => l.toLowerCase().includes(holder.toLowerCase()))) throw new Error('TC5820: Close Match does not show the name held by the bank (Android)')
      await VopPage.close()
      return
    }
    await new AddBeneficiaryPage().navigateBeneficiaryToVopIOS({ name: first, surname: near, iban, bic: 'CCUHMTMTXXX', country: 'Malta' })
    await VopPage.waitForVopScreen(30000)
    let result = ''
    await browser.waitUntil(async () => { result = await VopPage.getVopResult().catch(() => ''); return Boolean(result) }, { timeout: 45000, interval: 1500 }).catch(() => {})
    const labels = [...String(await browser.getPageSource().catch(() => '')).matchAll(/<XCUIElementTypeStaticText [^>]*?label="([^"]{2,120})"/g)].map((m) => m[1].replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>'))
    console.log(`[TC5820] iOS VOP for "${first} ${near}": result "${result}"; ${[...new Set(labels)].slice(0, 20).join(' | ')}`)
    if (result !== 'Close Match') throw new Error(`TC5820: expected Close Match for a misspelt surname, got "${result}"`)
    if (!labels.some((l) => l.toLowerCase().includes(holder.toLowerCase()))) throw new Error('TC5820: Close Match does not show the name held by the bank')
    await VopPage.close()
  })
})
