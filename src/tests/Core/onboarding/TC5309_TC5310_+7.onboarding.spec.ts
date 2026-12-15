import { stopAfterFailedStep } from '../../../helpers/sequentialSmoke.helper'
import { browser } from '@wdio/globals'
import OnboardingPage from '../../../pages/OnboardingPage'

describe('[TC5309] [TC5310] [TC5341] [TC5635] [TC5657] [TC5658] [TC5660] [TC5661] [TC5662] [TC5346] Onboarding - account creation', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  const onboardingPage = new OnboardingPage()

  const smokeStep = stopAfterFailedStep()

  let context: Awaited<ReturnType<typeof onboardingPage.prepareSmokeOnboarding>>

  const platform = browser.isAndroid ? 'Android' : browser.isIOS ? 'iOS' : undefined

  if (platform) {
    it(`OB-1.1 Enter phone number and continue (${platform})`, smokeStep(async function () {
      context = await onboardingPage.prepareSmokeOnboarding()
    }))

    it(`OB-1.1a [TC3138/TC3139] Passcode screen rejects prohibited codes and warns on an easy one (${platform})`, smokeStep(async function () {
      await onboardingPage.verifyPasscodeRulesOnPasscodeScreen()
    }))

    it(`OB-1.2 Enter PIN and complete OTP verification (${platform})`, smokeStep(async function () {
      await onboardingPage.verifySmokeOnboardingMobile(context)
    }))

    it(`OB-1.3 Fill personal details — name and surname (${platform})`, smokeStep(async function () {
      await onboardingPage.fillSmokeOnboardingPersonalDetails(context)
    }))

    it(`OB-1.4 Fill address and employment details (${platform})`, smokeStep(async function () {
      await onboardingPage.fillSmokeOnboardingAddress(context)
    }))

    it(`OB-1.5 [TC5346] Enter email, accept terms, see the Verification is required screen (Verify Now), close it and reach Home (${platform})`, smokeStep(async function () {
      await onboardingPage.finishSmokeOnboarding(context)
    }))
  }
})
