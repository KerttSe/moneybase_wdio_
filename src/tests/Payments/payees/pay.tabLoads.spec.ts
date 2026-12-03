import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import home from '../../../pages/HomeScreenPage'

describe('Lead [TC5791] Pay tab loads', function () {
  it('Shows search, recent payees and New with Add Beneficiary', async function () {
    if (!browser.isAndroid) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await new AddBeneficiaryPage().verifyPayTabLoadsAndroid()
  })
})
