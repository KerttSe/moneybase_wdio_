import { $, browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import VopPage from '../../../pages/VopPage'
import { AUTH } from '../../../data/credentials'

// VOP_KNOWN_IBAN / VOP_KNOWN_NAME: a Moneybase IBAN of another of our test accounts and its holder name (KER40014's
// EUR account, read from its Home "Deposit details"). It is added here under an unrelated name; the flow stops on
// Review Beneficiary and is closed before the SMS code, so nothing is saved.
describe('[TC5821] VOP — no match', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))

  it('[TC5821] A different name shows No Match when adding a beneficiary', async function () {
    const iban = (process.env.VOP_KNOWN_IBAN || '').replace(/\s/g, '')
    if (!/^MT\d{2}[A-Z0-9]{20,}$/.test(iban)) throw new Error('TEST_PRECONDITION: TC5821 needs VOP_KNOWN_IBAN (a Moneybase IBAN of another test account)')
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    if (browser.isAndroid) {
      const { result, texts } = await new AddBeneficiaryPage().readVopResultAndroid({ name: 'Automation', surname: 'Mismatch', iban, bic: 'CCUHMTMTXXX', country: 'Malta' })
      if (texts.some((l) => /already|own account/i.test(l))) throw new Error('TEST_PRECONDITION: TC5821: the known IBAN cannot be added as a beneficiary on this login (Android)')
      if (result !== 'No Match') throw new Error(`TC5821: a different payee name does not show No Match (Android): "${result}"`)
      await VopPage.close()
      return
    }
    await new AddBeneficiaryPage().navigateBeneficiaryToVopIOS({ name: 'Automation', surname: 'Mismatch', iban, bic: 'CCUHMTMTXXX', country: 'Malta' })
    const refusal = $('-ios predicate string:label CONTAINS[c] "already" OR label CONTAINS[c] "own account" OR label CONTAINS[c] "your own"')
    const result = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label IN {"Match", "Close Match", "No Match", "Verification is Unavailable"} OR label BEGINSWITH "Name does not match" OR label BEGINSWITH "Name matches")')
    const progress = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label BEGINSWITH "Verification in progress"')
    await browser.waitUntil(async () => (await refusal.isExisting().catch(() => false)) || (await browser.getAlertText().catch(() => '')) !== ''
      || ((await result.isExisting().catch(() => false)) && !(await progress.isExisting().catch(() => false))), { timeout: 45000, interval: 1000 }).catch(() => {})
    const alert = await browser.getAlertText().catch(() => '')
    const src = String(await browser.getPageSource())
    const labels = [...src.matchAll(/<XCUIElementTypeStaticText [^>]*label="([^"]{2,160})"/g)].map((m) => m[1].replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>'))
    console.log(`[TC5821] iOS known IBAN ${iban.slice(0, 4)}…${iban.slice(-4)}; alert="${alert}"; review: ${labels.slice(0, 24).join(' | ')}`)
    if (alert || (await refusal.isExisting().catch(() => false))) {
      await browser.acceptAlert().catch(() => {})
      throw new Error(`TEST_PRECONDITION: TC5821: the known IBAN cannot be added as a beneficiary on this login (iOS): ${alert || 'refused'}`)
    }
    if (!labels.some((l) => l === 'No Match' || l.startsWith('Name does not match'))) throw new Error(`TC5821: a different payee name does not show No Match (iOS): ${labels.filter((l) => /match|verification/i.test(l)).join(' | ')}`)
    await VopPage.close()
  })
})
