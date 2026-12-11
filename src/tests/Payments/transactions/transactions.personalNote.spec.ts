import { browser } from '@wdio/globals'
import { stopAfterFailedStep } from '../../../helpers/sequentialSmoke.helper'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import TransactionsPage from '../../../pages/TransactionsPage'
import { AUTH } from '../../../data/credentials'

// Types a long personal note and leaves without saving it.
describe('[TC5445] [TC5738] Transaction personal note', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))
  const step = stopAfterFailedStep()
  const page = new TransactionsPage()

  before(async function () {
    if (!(browser.isAndroid || browser.isIOS)) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
  })

  it('Personal note accepts more than 1000 characters [TC3334]', step(async function () {
    if (browser.isIOS) await page.verifyPersonalNoteHasNoLimitIOS()
    else await page.verifyPersonalNoteHasNoLimitAndroid()
  }))
})
