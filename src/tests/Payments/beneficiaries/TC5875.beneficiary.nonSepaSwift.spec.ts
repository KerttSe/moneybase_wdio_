import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import { AUTH } from '../../../data/credentials'

// Published Turkish example IBAN (Turkey is outside SEPA). Stops on Review Beneficiary and leaves with Back; nothing saved.
const PAYEE = { country: 'Turkey', iban: 'TR330006100519786457841326', bic: 'ISBKTRISXXX', name: 'Automation', surname: 'NonSepa', bankName: 'Turkiye Is Bankasi' }

describe('[TC5875] IBAN beneficiary outside SEPA goes by SWIFT', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 500000))

  it('[TC5875] A non-SEPA IBAN beneficiary asks for the SWIFT address and reaches Review Beneficiary', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await new AddBeneficiaryPage().verifyNonSepaIbanUsesSwiftIOS(PAYEE)
  })
})
