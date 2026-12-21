import { stopAfterFailedStep } from '../../../helpers/sequentialSmoke.helper'
import { browser } from '@wdio/globals'
import { LoginPage } from '../../../pages/LoginPage'
import AddFundsPage from '../../../pages/AddFunds'
import { AUTH } from '../../../data/credentials'

describe('[TC5706] [TC5757] Add Funds — card deposit with 3DS', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  const loginPage = new LoginPage()
  const addFundsPage = new AddFundsPage()

  const smokeStep = stopAfterFailedStep()

  before(smokeStep(async function () {
    await loginPage.loginFlow(AUTH)
  }))

  it('AF-1.1 Open Add Funds from Home', smokeStep(async function () {
    if (!(browser.isAndroid || browser.isIOS)) return this.skip()
    await addFundsPage.openFromHome()
  }))

  it('AF-1.2 Go to card top up', smokeStep(async function () {
    if (!(browser.isAndroid || browser.isIOS)) return this.skip()
    await addFundsPage.goToTopUp()
  }))

  it('AF-1.3 Enter amount 11', smokeStep(async function () {
    if (!(browser.isAndroid || browser.isIOS)) return this.skip()
    await addFundsPage.enterAmount(11)
  }))

  it('AF-1.4 [TC5757] Pay by card through 3DS and see the deposit approved', smokeStep(async function () {
    if (!(browser.isAndroid || browser.isIOS)) return this.skip()
    await addFundsPage.continueTo3DS()
  }))
})
