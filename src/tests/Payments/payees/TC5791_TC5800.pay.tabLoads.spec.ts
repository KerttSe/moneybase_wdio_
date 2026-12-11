import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import home from '../../../pages/HomeScreenPage'

describe('[TC5791] [TC5800] [TC5791/TC5800] Pay tab and New Transfer', function () {
  const page = new AddBeneficiaryPage()

  before(async function () {
    if (!browser.isAndroid) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
  })

  it('Shows search, recent payees and New with Add Beneficiary', async function () {
    await page.verifyPayTabLoadsAndroid()
  })

  it('[TC5800] New Transfer lists recipients by group, bank accounts with their IBAN', async function () {
    await page.verifyNewTransferGroupsAndroid()
  })
})
