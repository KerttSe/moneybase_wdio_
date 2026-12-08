import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import { authenticationPage as settings } from '../../../pages/AuthenticationPage'
import { AUTH } from '../../../data/credentials'

// Changes the theme and restores the original one.
describe('Lead [TC5684] Radio list single selection', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5684] The Theme radio list keeps a single option selected', async function () {
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await settings.verifyThemeRadioSingleSelection()
  })
})
