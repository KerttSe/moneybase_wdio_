import { browser } from '@wdio/globals'
import { LoginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import VopPage from '../../../pages/VopPage'
import { AUTH } from '../../../data/credentials'

// VOP_KNOWN_IBAN / VOP_KNOWN_NAME: a Moneybase IBAN of another of our test accounts and its holder name, so the payee is
// a P2P bank transfer beneficiary (Bank Name Moneybase Ltd.). Entered with the exact name; the VOP sheet is closed
// before the SMS code, nothing is saved.
describe('[TC5828] VOP - P2P bank transfer beneficiary', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC5828] A Moneybase IBAN payee gets a name check, and the exact holder name shows Match', async function () {
    const iban = (process.env.VOP_KNOWN_IBAN || '').replace(/\s/g, '')
    const holder = (process.env.VOP_KNOWN_NAME || '').trim()
    const [first, ...rest] = holder.split(/\s+/)
    const last = rest.join(' ')
    if (!/^MT\d{2}[A-Z0-9]{20,}$/.test(iban) || !first || !last) throw new Error('TEST_PRECONDITION: TC5828 needs VOP_KNOWN_IBAN and a two-word VOP_KNOWN_NAME')
    await new LoginPage().loginFlow(AUTH)
    await home.ensureIndividualAccount()
    if (browser.isAndroid) {
      const { result, texts } = await new AddBeneficiaryPage().readVopResultAndroid({ name: first, surname: last, iban, bic: 'CCUHMTMTXXX', country: 'Malta' })
      if (!texts.includes('Moneybase Ltd.')) throw new Error('TC5828: the payee is not shown as a Moneybase (P2P bank transfer) beneficiary (Android)')
      if (result !== 'Match') throw new Error(`TC5828: expected Match for the exact holder name, got "${result}" (Android)`)
      await VopPage.close()
      return
    }
    await new AddBeneficiaryPage().navigateBeneficiaryToVopIOS({ name: first, surname: last, iban, bic: 'CCUHMTMTXXX', country: 'Malta' })
    await VopPage.waitForVopScreen(30000)
    let result = ''
    await browser.waitUntil(async () => { result = await VopPage.getVopResult().catch(() => ''); return Boolean(result) }, { timeout: 45000, interval: 1500 }).catch(() => {})
    const labels = [...String(await browser.getPageSource().catch(() => '')).matchAll(/<XCUIElementTypeStaticText [^>]*?label="([^"]{2,120})"/g)].map((m) => m[1].replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>'))
    console.log(`[TC5828] iOS VOP for the exact holder name: result "${result}"; ${[...new Set(labels)].slice(0, 22).join(' | ')}`)
    if (!labels.includes('Moneybase Ltd.')) throw new Error('TC5828: the payee is not shown as a Moneybase (P2P bank transfer) beneficiary')
    if (result !== 'Match') throw new Error(`TC5828: expected Match for the exact holder name, got "${result}"`)
    await VopPage.close()
  })
})
