import { browser } from '@wdio/globals'
import { stopAfterFailedStep } from '../../../helpers/sequentialSmoke.helper'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import more from '../../../pages/MoreMenuPage'
import { AUTH } from '../../../data/credentials'

// Read-only checks on the More menu of an individual account. Call Us leaves the app, so it runs last.
describe('[TC5415] [TC5417] [TC5419] [TC5429] [TC5430] [TC5431] [TC5473] [TC5477] More menu', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))
  const step = stopAfterFailedStep()

  before(async function () {
    if (!(browser.isAndroid || browser.isIOS)) return this.skip()
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
  })

  it('More has no Fixed Deposits row [TC2959]', step(async function () {
    await more.verifyNoFixedDepositsRow()
  }))

  it('Documents lists the identity and proof of address documents with their status [TC2982]', step(async function () {
    await more.verifyDocumentsList()
  }))

  it('Explore Moneybase Club Benefits opens the tier carousel on the current tier [TC2992]', step(async function () {
    await more.verifyClubBenefitsCarousel(process.env.MB_TIER || 'Starter')
  }))

  it('Moneybase Club shows the current tier, its progress and Join for a user below the next tier [TC5415/TC5417]', step(async function () {
    if (browser.isIOS) await more.verifyClubTierAndJoinIOS(process.env.MB_TIER || 'Starter')
    else await more.verifyClubTierAndJoinAndroid(process.env.MB_TIER || 'Starter')
  }))

  it('Settings shows the fingerprint sign-in row on a fingerprint device [TC2971]', step(async function () {
    // BrowserStack devices (iPhone and Android) have no enrolled biometrics, so there is no fingerprint/Face ID row
    // to check; the check runs on a local device with a fingerprint (Samsung).
    if (browser.isIOS || process.env.BROWSERSTACK === 'true') return this.skip()
    await more.verifyFingerprintRow()
  }))

  it('Invite a Friend opens the referral screen with its reward terms [TC3064]', step(async function () {
    await more.verifyReferAFriendFlow()
  }))

  it('Invite friends opens the share sheet with the referral link [TC5431]', step(async function () {
    await more.verifyInviteShareSheet()
  }))

  it('Support > Call Us opens the phone dialer [TC2866]', step(async function () {
    // On iOS the call prompt would be auto-accepted by BS and place a real call; not run on iOS.
    if (browser.isIOS) return this.skip()
    await more.verifyCallUsOpensDialer()
  }))
})
