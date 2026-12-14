import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import { AUTH } from '../../../data/credentials'

// VOP_KNOWN_IBAN: KER40014's EUR IBAN (another of our test accounts). It is added under a made-up name, taken to the
// SMS code screen, and left with Back. No code is typed, so nothing can be saved; Pay is checked afterwards.
describe('[TC6057] Back on the add-beneficiary code screen', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))

  it('[TC6057] Back on the SMS code screen leaves without saving the beneficiary', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    const iban = (process.env.VOP_KNOWN_IBAN || '').replace(/\s/g, '')
    if (!/^MT\d{2}[A-Z0-9]{20,}$/.test(iban)) throw new Error('TEST_PRECONDITION: TC6057 needs VOP_KNOWN_IBAN (a Moneybase IBAN of another test account)')
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await new AddBeneficiaryPage().verifyBackOnOtpDoesNotSaveIOS({ name: 'Backout', surname: 'Check', iban, bic: 'CCUHMTMTXXX', country: 'Malta' })
  })
})
