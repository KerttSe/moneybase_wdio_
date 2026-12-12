import { browser } from '@wdio/globals'
import page from '../../../pages/DeepLinkPage'

describe('[TC5602] Instrument link with an unknown code', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  it('[TC5602] An instrument link with an unknown code is handled without a crash', async function () {
    // Android 2.28 QA build. Signed out it stays on Welcome; logged in (TC5602_LOGIN=true) Home or an error message.
    if (process.env.TC5602_LOGIN === 'true') {
      const { loginPage } = await import('../../../pages/LoginPage')
      const { AUTH } = await import('../../../data/credentials')
      await loginPage.loginFlow(AUTH)
    }
    if (browser.isIOS) await page.verifyUnknownInstrumentLinkHandledIOS()
    else await page.verifyUnknownInstrumentLinkHandledAndroid()
  })
})
