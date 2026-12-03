import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import page from '../../../pages/CardManagementPage'

describe("Lead [TC5937] 'Select a Card' options", function () {
  it('Add New Card offers physical, virtual and link options without creating a card', async function () {
    if (!browser.isAndroid) return this.skip()
    await loginPage.loginFlow(AUTH)
    await page.ensureIndividualAccount()
    await page.verifySelectACardOptionsAndroid()
  })
})
