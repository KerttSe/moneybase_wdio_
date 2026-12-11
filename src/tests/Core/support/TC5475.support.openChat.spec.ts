import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'

describe('[TC5475] SUPPORT-004 [TC2859] Open Support chat', function () {
  it('Opens the Freshchat support screen', async function () {
    await loginPage.loginFlow(AUTH)
    await home.verifySupportOpensChat()
  })
})
