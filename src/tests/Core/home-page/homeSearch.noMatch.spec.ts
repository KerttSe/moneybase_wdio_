import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import HomeScreenPage from '../../../pages/HomeScreenPage'
import HomeSearchPage from '../../../pages/HomeSearchPage'

// Read-only: types queries into Home search.
describe('Lead [TC5726] Home search with no matches', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  it('[TC5726] A search with no matches shows no result groups', async function () {
    await loginPage.loginFlow(AUTH)
    await HomeScreenPage.ensureIndividualAccount()
    await HomeScreenPage.waitForHomeLoaded()
    await new HomeSearchPage().verifyNoMatchSearchShowsNoGroups()
  })
})
