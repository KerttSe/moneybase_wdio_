import { browser } from '@wdio/globals'
import { loginPage } from '../../../pages/LoginPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import { AUTH } from '../../../data/credentials'

// Form only: picks a currency on the beneficiary country step and goes back; nothing is typed or saved.
describe('[TC5682] PAY-068 [TC3339] Currency picker single tap', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC3339] One tap on a currency closes the picker and applies it, with no confirm button', async function () {
    // Android 2.28 addBeneficiaryCountrySelection_* ids; iOS is not mapped yet.
    await loginPage.loginFlow(AUTH)
    if (browser.isIOS) await new AddBeneficiaryPage().verifyCurrencyPickerSingleTapIOS()
    else await new AddBeneficiaryPage().verifyCurrencyPickerSingleTapAndroid()
  })
})
