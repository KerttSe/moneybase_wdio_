import { expect } from '@wdio/globals'
import { authenticationPage } from '../../../pages/AuthenticationPage'
import { loginPage } from '../../../pages/LoginPage'

// Signed out; read-only (no number entered, no login).
describe('Lead [TC5678] Country code picker search', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  it('[TC5678] Searching the country code picker by name and by dial code finds the country', async function () {
    await authenticationPage.restartToLoginScreen()
    await loginPage.openCountryPicker()

    await loginPage.searchCountryPicker('Malta')
    expect(await loginPage.countryPickerShows('Malta', '356')).toBe(true)

    await loginPage.searchCountryPicker('356')
    expect(await loginPage.countryPickerShows('Malta', '356')).toBe(true)

    await loginPage.closeCountryPicker()
  })
})
