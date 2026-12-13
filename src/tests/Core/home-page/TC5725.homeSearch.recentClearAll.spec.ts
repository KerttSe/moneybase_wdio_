import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import HomeScreenPage from '../../../pages/HomeScreenPage'
import HomeSearchPage from '../../../pages/HomeSearchPage'

// LAZ's payee "Sengali Manta" (bankTransfer.p2p.individual pays it). Only the app's local search history changes.
const QUERY = process.env.HOME_SEARCH_RECENT_QUERY || 'Sengali'

describe('[TC5725] Home search Recent and Clear All', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 400000))

  it('[TC5725] A picked result is added to Recent and Clear All empties it', async function () {
    // iOS 2.26 first; the Android branch is still to be written.
    if (!browser.isIOS) return this.skip()
    await loginPage.loginFlow(AUTH)
    await HomeScreenPage.ensureIndividualAccount()
    await HomeScreenPage.waitForHomeLoaded()
    await new HomeSearchPage().verifyRecentSearchesIOS(QUERY)
  })
})
