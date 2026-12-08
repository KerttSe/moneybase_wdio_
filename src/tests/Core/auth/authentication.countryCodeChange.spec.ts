import { browser, expect } from '@wdio/globals'
import { authenticationPage } from '../../../pages/AuthenticationPage'
import { loginPage } from '../../../pages/LoginPage'

// Android only: the iOS 2.26 country code button exposes no text, so the shown code cannot be read.
// Signed out; read-only (no number entered, no login). loginFlow selects its own country, so nothing leaks.
describe('Lead [TC5634] Country code change on the mobile number screen', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  before(function () {
    if (!browser.isAndroid) this.skip()
  })

  it('[TC5634] Picking another country changes the code shown on the mobile number screen', async function () {
    await authenticationPage.restartToLoginScreen()

    await loginPage.selectCountry('Germany')
    await browser.waitUntil(async () => (await loginPage.countryCodeText()).includes('49'), {
      timeout: 10000, interval: 500, timeoutMsg: 'TC5634: picking Germany should show +49 on the mobile number screen',
    })
    expect(await loginPage.isCountryPickerOpen()).toBe(false)

    await loginPage.selectCountry('Malta')
    await browser.waitUntil(async () => (await loginPage.countryCodeText()).includes('356'), {
      timeout: 10000, interval: 500, timeoutMsg: 'TC5634: picking Malta again should show +356',
    })
  })
})
