import { $ } from '@wdio/globals'
import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import PortfolioPage from '../../../pages/PortfolioPage'

describe('[INV05] WEB-018 [TC2904] Invest account context', function () {
  it('[TC2904] Invest shows the business name for a business account and the personal context otherwise', async function () {
    // Android 2.28 and iOS 2.26; MUM has an individual (MUM40001) and a business (XER00247) account.
    const individual = AUTH.individualAccountCode || 'MUM40001'
    const business = AUTH.businessAccountCode || 'XER00247'
    await loginPage.loginFlow(AUTH)
    const invest = new PortfolioPage()
    const open = async () => (browser.isIOS ? invest.openInvestTabIOS() : invest.openInvestOverviewAndroid())
    const context = async (type: 'Individual' | 'Business', code: string) => (browser.isIOS
      ? invest.verifyInvestAccountContextIOS(type, code)
      : invest.verifyInvestAccountContextAndroid(type, code))
    await home.ensureIndividualAccount()
    await open()
    const person = await context('Individual', individual)
    await (browser.isIOS
      ? $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Home"')
      : $('//*[contains(@resource-id,"navigation_button_home")]')).click()
    await home.ensureBusinessAccount()
    await open()
    const company = await context('Business', business)
    if (company === person) throw new Error(`TC2904: the business Invest shows the personal name "${person}" instead of the business name`)
  })
})
