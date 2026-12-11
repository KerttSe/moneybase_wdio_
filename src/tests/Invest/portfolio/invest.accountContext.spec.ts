import { $ } from '@wdio/globals'
import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import PortfolioPage from '../../../pages/PortfolioPage'

describe('WEB-018 [TC2904] Invest account context', function () {
  it('[TC2904] Invest shows the business name for a business account and the personal context otherwise', async function () {
    // Android 2.28; MUM has an individual (MUM40001) and a business (XER00247) account.
    if (!browser.isAndroid) return this.skip()
    const individual = AUTH.individualAccountCode || 'MUM40001'
    const business = AUTH.businessAccountCode || 'XER00247'
    await loginPage.loginFlow(AUTH)
    const invest = new PortfolioPage()
    await home.ensureIndividualAccount()
    await invest.openInvestOverviewAndroid()
    const person = await invest.verifyInvestAccountContextAndroid('Individual', individual)
    await $('//*[contains(@resource-id,"navigation_button_home")]').click()
    await home.ensureBusinessAccount()
    await invest.openInvestOverviewAndroid()
    const company = await invest.verifyInvestAccountContextAndroid('Business', business)
    if (company === person) throw new Error(`TC2904: the business Invest shows the personal name "${person}" instead of the business name`)
  })
})
