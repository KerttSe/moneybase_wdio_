import { browser } from '@wdio/globals'
import { authenticationPage } from '../../../pages/AuthenticationPage'
import { AUTH_POOL } from '../../../data/credentials'
import { lockoutAuth } from '../../../data/lockoutAuth'

describe('[TC5312] Authentication - Security', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 300000))

  const [primaryAccount, secondaryAccount] = AUTH_POOL
  // A fresh onboarded account per run (falls back to AUTH_SECURITY when the pool is empty).
  const lockout = lockoutAuth('passcodeLockout', { consume: true })
  const phone = lockout.phone
  const pin = lockout.pin
  const otpPhone =
    lockout.otpPhone ||
    (phone ? `+356 ${phone.slice(0, 4)} ${phone.slice(4)}` : '')
  if (!phone) throw new Error('AUTH_SECURITY_MB_PHONE is not set')
  if (phone === primaryAccount.phone || phone === '99011190') {
    throw new Error('Authentication security specs must use a secondary/security account, not primary')
  }
  if (phone === secondaryAccount.phone) {
    throw new Error('Authentication security specs must not use the secondary smoke account')
  }

  beforeEach(async function () {
    if (!(browser.isAndroid || browser.isIOS)) this.skip()
    await authenticationPage.restartToLoginScreen()
    await authenticationPage.navigateToPasscodeScreen(phone)
  })

  afterEach(async function () {
    // Unlock account via OTP so subsequent test runs can use the account
    await authenticationPage.unlockViaOtp(otpPhone).catch(() => {})
  })

  it('AUTH-1.2 App locks after 3 invalid passcode attempts (TC200/TC3134)', async function () {
    const wrongPin = pin === '1111' ? '2222' : '1111'

    await authenticationPage.enterPin(wrongPin)
    await authenticationPage.waitForPasscodeError()

    await authenticationPage.enterPin(wrongPin)
    await authenticationPage.waitForPasscodeError()

    await authenticationPage.enterPin(wrongPin)
    await authenticationPage.waitForAccountLocked()
    await authenticationPage.verifyLockoutCountdownDecreases()
  })
})
