import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'

// Read-only: opens More > About Us.
describe('Lead [TC5455] About Us', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  it('[TC5455] About Us shows the legal and licensing text', async function () {
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await home.verifyAboutUsLegalText()
  })
})
