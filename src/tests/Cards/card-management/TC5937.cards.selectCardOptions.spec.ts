import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import page from '../../../pages/CardManagementPage'

describe("[TC5937] 'Select a Card' options", function () {
  it('Add New Card offers physical, virtual and link options without creating a card', async function () {
    await loginPage.loginFlow(AUTH)
    await page.ensureIndividualAccount()
    if (browser.isIOS) await page.verifySelectACardOptionsIOS()
    else await page.verifySelectACardOptionsAndroid()
  })
})
