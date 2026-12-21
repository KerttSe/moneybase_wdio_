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
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    if (browser.isAndroid) {
      // Android 2.28: the same French payee up to the VOP step; texts are read from the UI tree.
      await new AddBeneficiaryPage().navigateBeneficiaryToVopAndroid(PAYEE)
      await VopPage.waitForVopScreen(30000)
      let texts: string[] = []
      await browser.waitUntil(async () => {
        texts = [...String(await browser.getPageSource()).matchAll(/(?:text|content-desc)="([^"]{2,120})"/g)].map((m) => m[1].replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>'))
        return texts.some((l) => /Verification is Unavailable/i.test(l)) && !texts.some((l) => /^Verification in progress/i.test(l))
      }, { timeout: 45000, interval: 1000 }).catch(() => {})
      console.log(`[TC5822] Android review: ${[...new Set(texts)].slice(0, 24).join(' | ')}`)
      if (!texts.some((l) => /Verification is Unavailable/i.test(l))) throw new Error('TC5822: Review Beneficiary did not settle on "Verification is Unavailable" (Android)')
      for (const bad of ['Match', 'Close Match', 'No Match']) {
        if (texts.includes(bad)) throw new Error(`TC5822: an unverifiable payee also shows "${bad}" (Android)`)
      }
      if (!texts.some((l) => l.includes('Automation Unverifiable') || l === 'Automation')) throw new Error('TC5822: Review Beneficiary does not show the entered payee name (Android)')
      await VopPage.close()
      return
    }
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
