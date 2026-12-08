import { expect } from '@wdio/globals'
import { authenticationPage } from '../../../pages/AuthenticationPage'
import { loginPage } from '../../../pages/LoginPage'

// Signed out; read-only (no number entered, no login).
describe('Lead [TC5690] Country code picker with no match', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  it('[TC5690] A search with no match lists no countries, and closing without a selection keeps the country code', async function () {
    await authenticationPage.restartToLoginScreen()
    const before = await loginPage.countryCodeText()
    await loginPage.openCountryPicker()

    await loginPage.searchCountryPicker('zzqx')
    expect(await loginPage.countryPickerResults()).toEqual([])
    expect(await loginPage.countryItem('Malta').isExisting().catch(() => false)).toBe(false)

    await loginPage.closeCountryPicker()
    expect(await loginPage.isCountryPickerOpen()).toBe(false)
    await expect(loginPage.countryCodeBtn).toBeExisting()
    const after = await loginPage.countryCodeText()
    console.log(`[TC5690] country code before "${before}" after "${after}"`)
    if (before) expect(after).toBe(before)
  })
})
