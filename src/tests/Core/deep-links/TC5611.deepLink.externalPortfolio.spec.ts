import { browser } from '@wdio/globals'
import page from '../../../pages/DeepLinkPage'

describe('[TC5611] External moneybase://portfolio link', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  it('[TC5611] moneybase://portfolio opened outside Storyly only brings the app forward', async function () {
    // Android 2.28 QA build. Signed out it must stay on Welcome; logged in (TC5611_LOGIN=true) it must stay on Home.
    if (process.env.TC5611_LOGIN === 'true') {
      const { loginPage } = await import('../../../pages/LoginPage')
      const { AUTH } = await import('../../../data/credentials')
      await loginPage.loginFlow(AUTH)
    }
    if (browser.isIOS) await page.verifyExternalPortfolioLinkDoesNothingIOS()
    else await page.verifyExternalPortfolioLinkDoesNothingAndroid()
  })
})
