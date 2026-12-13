import { $, browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import VopPage from '../../../pages/VopPage'
import { AUTH } from '../../../data/credentials'

// A published example IBAN (La Banque Postale) has no account holder to verify, so the name check is unavailable.
// The flow stops on Review Beneficiary and is closed before the SMS code; nothing is saved.
const PAYEE = { name: 'Automation', surname: 'Unverifiable', iban: 'FR1420041010050500013M02606', bic: 'PSSTFRPPPAR', country: 'France' }

describe('[TC5822] VOP — verification unavailable', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))

  it('[TC5822] An unverifiable payee shows Verification is Unavailable when adding a beneficiary', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await new AddBeneficiaryPage().navigateBeneficiaryToVopIOS(PAYEE)
    await VopPage.waitForVopScreen(30000)
    const unavailable = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Verification is Unavailable"')
    const progress = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label BEGINSWITH "Verification in progress"')
    await browser.waitUntil(async () => (await unavailable.isExisting().catch(() => false)) && !(await progress.isExisting().catch(() => false)), {
      timeout: 45000, interval: 1000, timeoutMsg: 'TC5822: Review Beneficiary did not settle on "Verification is Unavailable" (iOS)',
    })
    const src = String(await browser.getPageSource())
    const labels = [...src.matchAll(/<XCUIElementTypeStaticText [^>]*label="([^"]{2,120})"/g)].map((m) => m[1].replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>'))
    console.log(`[TC5822] iOS review: ${labels.slice(0, 20).join(' | ')}`)
    for (const bad of ['Match', 'Close Match', 'No Match']) {
      if (labels.includes(bad)) throw new Error(`TC5822: an unverifiable payee also shows "${bad}" (iOS)`)
    }
    if (!labels.some((l) => l.includes('Automation Unverifiable') || l === 'Automation')) throw new Error('TC5822: Review Beneficiary does not show the entered payee name (iOS)')
    await VopPage.close()
  })
})
