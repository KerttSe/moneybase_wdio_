import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import PortfolioPage from '../../../pages/PortfolioPage'

describe('[INV06] WEB-008 [TC2894] Invest state across tabs', function () {
  it('[TC2894] Leaving Invest for Home and coming back keeps the page that was open', async function () {
    // Android 2.28 Invest web ids; iOS 2.26 native labels.
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    const invest = new PortfolioPage()
    if (browser.isIOS) {
      await invest.openInvestTabIOS()
      await invest.verifyInvestStateKeptAcrossTabsIOS()
    } else {
      await invest.openInvestOverviewAndroid()
      await invest.verifyInvestStateKeptAcrossTabsAndroid()
    }
  })
})
