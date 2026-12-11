import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import PortfolioPage from '../../../pages/PortfolioPage'
import { setBrowserStackNetwork } from '../../../helpers/browserstack.helper'

describe('[TC5673] WEB-009 [TC2895] Invest offline overlay', function () {
  after(async function () {
    await setBrowserStackNetwork('reset').catch(() => {})
  })

  it('[TC2895] Going offline on Invest shows the offline overlay without a retry button', async function () {
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    const invest = new PortfolioPage()
    if (browser.isIOS) await invest.openInvestTabIOS()
    else await invest.openInvestOverviewAndroid()
    await setBrowserStackNetwork('no-network')
    if (browser.isIOS) await invest.verifyInvestOfflineOverlayIOS()
    else await invest.verifyInvestOfflineOverlayAndroid()
  })
})
