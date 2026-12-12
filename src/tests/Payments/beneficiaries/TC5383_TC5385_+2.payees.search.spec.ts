import { browser } from '@wdio/globals'
import { stopAfterFailedStep } from '../../../helpers/sequentialSmoke.helper'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import payees from '../../../pages/PayeesSearchPage'
import { AUTH } from '../../../data/credentials'

describe('[TC5383] [TC5385] [TC5799] [TC5869] Pay search filters', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))
  const step = stopAfterFailedStep()

  before(async function () {
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
  })

  it('A selected filter resets to All after leaving and re-entering search [TC3297]', step(async function () {
    if (browser.isIOS) await payees.verifyFilterResetsOnReentryIOS()
    else await payees.verifyFilterResetsOnReentry()
  }))

  it('A Pay search with no matches lists no payees [TC5799]', step(async function () {
    if (browser.isIOS) await payees.verifyNoMatchSearchShowsNoResultsIOS()
    else await payees.verifyNoMatchSearchShowsNoResults()
  }))

  it('A phone contact without Moneybase opens an SMS invite, not a payment [TC3292]', step(async function () {
    // iOS: the invite opens the Messages app, outside the app under test; not ported.
    if (browser.isIOS) return this.skip()
    await payees.verifyNonMoneybaseContactOpensInvite()
  }))
})
