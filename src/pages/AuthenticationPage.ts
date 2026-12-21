import { $, browser, driver } from '@wdio/globals'
import type { ChainablePromiseElement } from 'webdriverio'
import BasePage from './BasePage'
import homeScreenPage from './HomeScreenPage'
import { loginPage } from './LoginPage'
import OtpHelper from '../helpers/otp.helper'
import { pngMeanLuminance } from '../helpers/pngLuminance'
import { dismissTooEasyPasscodeWarning } from '../helpers/passcodeWarning.helper'

type Theme = 'Light' | 'Dark' | 'System'

export default class AuthenticationPage extends BasePage {
  private readonly androidAppPackage = process.env.BS_ANDROID_APP_PACKAGE || 'com.moneybase.qa'
  private readonly androidAppActivity =
    process.env.BS_ANDROID_APP_ACTIVITY || 'com.moneybase.views.activities.LoginActivity'
  private readonly iosBundleId = 'com.moneybase.quality'

  // ── Passcode screen ──────────────────────────────────────────────────────

  private androidId(id: string) {
    return $(`(//*[@resource-id="com.moneybase.qa:id/${id}"] | //*[@resource-id="${id}"] | //*[contains(@resource-id,"${id}")])[1]`)
  }

  private keypadDigitAndroid(d: string) {
    // The in-app passcode keypads (pin_screen, Reset Passcode's pinKeyboardView) have digit texts but no keypad_text_* ids.
    return $(`(//*[@resource-id="com.moneybase.qa:id/keypad_text_${d}"] | //*[contains(@resource-id,"keypad_text_${d}")] | //*[contains(@resource-id,"pin_screen") or contains(@resource-id,"pinKeyboardView")]//*[@text="${d}" or @content-desc="${d}"])[1]`)
  }

  private keypadDigitIOS(d: string) {
    // App 2.26+ spells the digit out (loginKeyPad_one); older builds use the digit (loginKeyPad_1).
    const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
    const word = /^\d$/.test(String(d)) ? words[Number(d)] : String(d)
    return $(`-ios predicate string:type == "XCUIElementTypeOther" AND name IN {"loginKeyPad_${d}", "loginKeyPad_${word}"}`)
  }

  private async tapElementCenterIOS(el: ChainablePromiseElement) {
    await el.waitForExist({ timeout: 5000 })
    const location = await el.getLocation()
    const size = await el.getSize()
    await browser.execute('mobile: tap', {
      x: Math.round(location.x + size.width / 2),
      y: Math.round(location.y + size.height / 2),
    })
  }

  private async tapKeypadDigit(d: string) {
    if (browser.isIOS) {
      const container = this.keypadDigitIOS(d)
      if (await container.isExisting().catch(() => false)) {
        await this.tapElementCenterIOS(container)
        return
      }

      const label = $(`~${d}`)
      await this.tapElementCenterIOS(label)
      return
    }
    const el = this.keypadDigitAndroid(d)
    await el.waitForExist({ timeout: 5000 })
    await el.click()
  }

  private async waitForPasscodeScreen(timeout = 30000) {
    if (browser.isIOS) {
      await browser.waitUntil(
        async () =>
          (await $('~moneybase.AuthenticationLoginView').isDisplayed().catch(() => false)) ||
          (await $('~loginNewMobile_screen').isDisplayed().catch(() => false)) ||
          (await this.keypadDigitIOS('1').isExisting().catch(() => false)),
        { timeout, interval: 500, timeoutMsg: 'iOS passcode screen did not appear' },
      )
      return
    }
    await browser.waitUntil(
      async () =>
        (await this.keypadDigitAndroid('1').isExisting().catch(() => false)) ||
        (await this.androidId('login_screen').isExisting().catch(() => false)) ||
        (await this.androidId('composeViewRegistrationConfirmPasscode').isExisting().catch(() => false)) ||
        (await $('//*[contains(@text,"passcode") or contains(@text,"Passcode") or contains(@text,"Welcome back") or contains(@content-desc,"passcode") or contains(@content-desc,"Passcode")]').isExisting().catch(() => false)),
      { timeout, interval: 500, timeoutMsg: 'Android passcode screen did not appear' },
    )
  }

  // ── Passcode error / lock ────────────────────────────────────────────────

  get passcodeErrorAndroid() {
    return this.androidId('tvLoginError')
  }

  get passcodeErrorIOS() {
    return $('-ios predicate string:(type == "XCUIElementTypeStaticText" OR type == "XCUIElementTypeTextView") AND (name CONTAINS[c] "wrong" OR label CONTAINS[c] "wrong" OR name CONTAINS[c] "incorrect" OR label CONTAINS[c] "incorrect" OR name CONTAINS[c] "invalid" OR label CONTAINS[c] "invalid" OR name CONTAINS[c] "remaining" OR label CONTAINS[c] "remaining" OR name CONTAINS[c] "attempt" OR label CONTAINS[c] "attempt" OR name CONTAINS[c] "too many" OR label CONTAINS[c] "too many" OR name CONTAINS[c] "locked" OR label CONTAINS[c] "locked" OR name CONTAINS[c] "temporarily" OR label CONTAINS[c] "temporarily" OR name CONTAINS[c] "try again" OR label CONTAINS[c] "try again")')
  }

  get accountLockedAndroid() {
    return $('//*[contains(@text,"locked") or contains(@text,"Locked") or contains(@text,"too many") or contains(@text,"Too many") or contains(@text,"suspended") or contains(@text,"Suspended") or contains(@content-desc,"locked") or contains(@content-desc,"too many") or contains(@content-desc,"suspended")]')
  }

  get accountLockedIOS() {
    return $('-ios predicate string:(type == "XCUIElementTypeStaticText" OR type == "XCUIElementTypeTextView") AND (name CONTAINS[c] "locked" OR label CONTAINS[c] "locked" OR name CONTAINS[c] "blocked" OR label CONTAINS[c] "blocked" OR name CONTAINS[c] "suspended" OR label CONTAINS[c] "suspended" OR name CONTAINS[c] "too many" OR label CONTAINS[c] "too many" OR name CONTAINS[c] "temporarily" OR label CONTAINS[c] "temporarily" OR name CONTAINS[c] "try again later" OR label CONTAINS[c] "try again later")')
  }

  private async iosSourceHasPasscodeError() {
    const source = await browser.getPageSource().catch(() => '')
    return /wrong passcode|incorrect|invalid|remaining|too many attempts|temporarily locked|try again/i.test(source)
  }

  private async iosSourceHasAccountLocked() {
    const source = await browser.getPageSource().catch(() => '')
    return /too many attempts|temporarily locked|locked|blocked|suspended|try again later/i.test(source)
  }

  private get passcodeErrorAndroidCandidates() {
    return [
      this.passcodeErrorAndroid,
      this.androidId('text_wrongPasscode_line1'),
      this.androidId('text_wrongPasscode_line2'),
      this.androidId('tvMobileVerificationError'),
      $('//*[contains(@text,"wrong") or contains(@text,"incorrect") or contains(@text,"invalid") or contains(@text,"remaining") or contains(@text,"attempt") or contains(@text,"too many") or contains(@text,"locked") or contains(@text,"try again") or contains(@text,"contact support") or contains(@content-desc,"wrong") or contains(@content-desc,"incorrect") or contains(@content-desc,"locked")]'),
    ]
  }

  private async androidSourceHasPasscodeError() {
    const source = await browser.getPageSource().catch(() => '')
    return /wrong|incorrect|invalid|remaining|attempt|too many|temporarily locked|locked|try again|contact support/i.test(source)
  }

  private async androidSourceHasAccountLocked() {
    const source = await browser.getPageSource().catch(() => '')
    return /too many attempts|temporarily locked|locked|blocked|suspended|try again later|contact support/i.test(source)
  }

  private async firstExisting(candidates: ChainablePromiseElement[]) {
    for (const candidate of candidates) {
      if (await candidate.isExisting().catch(() => false)) return candidate
    }
    return undefined
  }

  private async hasAndroidAccountLockedMessage() {
    const candidates = [
      this.accountLockedAndroid,
      this.androidId('text_wrongPasscode_line1'),
      this.androidId('text_wrongPasscode_line2'),
      this.androidId('tvMobileVerificationError'),
    ]

    for (const candidate of candidates) {
      if (!(await candidate.isExisting().catch(() => false))) continue
      const text = String(await candidate.getText().catch(() => '')).trim()
      if (/too many|temporarily locked|locked|blocked|suspended|try again later|contact support/i.test(text)) {
        return true
      }
    }

    return this.androidSourceHasAccountLocked()
  }

  async waitForPasscodeError(timeout = 10000) {
    const el = browser.isIOS ? this.passcodeErrorIOS : this.passcodeErrorAndroid
    if (!browser.isIOS) {
      await browser.waitUntil(
        async () =>
          Boolean(await this.firstExisting(this.passcodeErrorAndroidCandidates)) ||
          (await this.androidSourceHasPasscodeError()),
        { timeout, interval: 500, timeoutMsg: 'Expected passcode error message after wrong PIN' },
      )
      return (await this.firstExisting(this.passcodeErrorAndroidCandidates)) || el
    }

    await browser.waitUntil(
      async () =>
        (await el.isExisting().catch(() => false)) ||
        (await this.iosSourceHasPasscodeError()),
      { timeout, interval: 750, timeoutMsg: 'Expected passcode error message after wrong PIN' },
    )
    return el
  }

  // The passcode check can spin a loader for several seconds before the remaining-attempts message.
  async waitForRemainingPasscodeAttempts(timeout = 30000) {
    // iOS 2.26 splits it into "You have entered the wrong passcode." and "You have 3 remaining".
    const remainingIOS = $('-ios predicate string:(type == "XCUIElementTypeStaticText" OR type == "XCUIElementTypeTextView") AND label CONTAINS[c] "remaining"')
    const candidates = browser.isIOS ? [remainingIOS, this.passcodeErrorIOS] : this.passcodeErrorAndroidCandidates
    const remainingAttempts = /\byou have\s+[1-9]\d*\s+remaining\b|\b[1-9]\d*\s+(?:(?:remaining|more)\s+)?(?:attempts?|(?:re)?tries)\s*(?:left|remaining)\b|\b(?:remaining\s+(?:attempts?|(?:re)?tries)|(?:attempts?|(?:re)?tries)\s+(?:left|remaining))\s*:?\s*[1-9]\d*\b|\b[1-9]\d*\s+(?:remaining|more)\s+(?:attempts?|(?:re)?tries)\b/i
    await browser.waitUntil(async () => {
      for (const candidate of candidates) {
        if (!(await candidate.isDisplayed().catch(() => false))) continue
        // The iOS TextView has no value, so its text is read from the label.
        const text = browser.isIOS ? String(await candidate.getAttribute('label').catch(() => '')) : await candidate.getText()
        if (remainingAttempts.test(text)) return true
      }
      return false
    }, { timeout, interval: 500, timeoutMsg: 'Expected a remaining-attempt count after an incorrect passcode' })
  }

  async verifyLockoutCountdownDecreases(timeout = 15000) {
    const countdown = browser.isIOS
      ? $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label MATCHES[c] ".*try again in.*[0-9]+:[0-9]{2}.*"')
      : $('//*[contains(translate(@text,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"try again in")]')
    let initialSeconds: number | undefined

    await browser.waitUntil(async () => {
      if (!(await countdown.isDisplayed())) return false
      const time = (await countdown.getText()).match(/\b(\d+):([0-5]\d)\b/)
      if (!time) return false
      const seconds = Number(time[1]) * 60 + Number(time[2])
      initialSeconds ??= seconds
      return seconds < initialSeconds
    }, { timeout, interval: 500, timeoutMsg: 'Expected the passcode lockout countdown to decrease' })
  }

  /**
   * Enters a wrong passcode and waits for the app's answer to change: a new "You have N more retry/retries" line or a
   * lock. The check can spin a loader for several seconds, and digits typed meanwhile are lost, so the next attempt
   * starts only after this answer. Returns "locked" or the retry line.
   */
  async enterWrongPinAndReadAnswer(pin: string, previous: string, timeout = 30000): Promise<string> {
    await this.enterPin(pin)
    let answer = ''
    await browser.waitUntil(async () => {
      const locked = browser.isIOS ? await this.iosSourceHasAccountLocked() : await this.hasAndroidAccountLockedMessage()
      if (locked) { answer = 'locked'; return true }
      const source = String(await browser.getPageSource().catch(() => ''))
      const retry = source.match(/You have \d+ more (?:re)?tr(?:y|ies)/i)?.[0] ?? ''
      if (retry && retry !== previous) { answer = retry; return true }
      return false
    }, { timeout, interval: 700, timeoutMsg: `No new answer to a wrong passcode (last: "${previous || 'none'}")` })
    return answer
  }

  async waitForAccountLocked(timeout = 15000) {
    const locked = browser.isIOS ? this.accountLockedIOS : this.accountLockedAndroid
    await browser.waitUntil(
      async () =>
        browser.isIOS
          ? ((await locked.isExisting().catch(() => false)) || (await this.iosSourceHasAccountLocked()))
          : (await this.hasAndroidAccountLockedMessage()),
      { timeout, interval: 500, timeoutMsg: 'Expected account locked message after repeated wrong passcodes' },
    )
  }

  // ── OTP screen ──────────────────────────────────────────────────────────

  get otpCountdownAndroid() {
    // 2.27.0 also shows "A code was recently sent. Please try again in m:ss" (tvMobileVerificationLockCountdown)
    // after a resend; that lock countdown is the resend cooldown too.
    return $('(//*[contains(@resource-id,"tvOtpCountdown")] | //*[contains(@resource-id,"tvResendTimer")] | //*[contains(@resource-id,"otp_countdown")] | //*[contains(@resource-id,"otpCountdown")] | //*[contains(@resource-id,"tvMobileVerificationLockCountdown")])[1]')
  }

  get otpCountdownIOS() {
    return $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label BEGINSWITH[c] "You can resend your code" OR label BEGINSWITH[c] "Resend in" OR label CONTAINS[c] "seconds")')
  }

  get otpResendBtnAndroid() {
    return this.androidId('otp_resendButton')
  }

  get otpResendBtnIOS() {
    return $('-ios predicate string:name == "otp_resendButton" OR (type == "XCUIElementTypeButton" AND label IN {"Resend", "Resend code", "Resend Code"})')
  }

  private get otpResendBtnAndroidCandidates() {
    return [
      this.otpResendBtnAndroid,
      $('//*[contains(@text,"Resend") or contains(@text,"resend") or contains(@content-desc,"Resend") or contains(@content-desc,"resend")]'),
    ]
  }

  async waitForOtpCountdownShown(timeout = 45000) {
    if (browser.isIOS) {
      await browser.waitUntil(
        async () => {
          // countdown text visible (e.g. "Resend in 00:30")
          if (await this.otpCountdownIOS.isExisting().catch(() => false)) return true
          // OR resend button exists but is disabled (countdown active)
          const resendBtn = this.otpResendBtnIOS
          if (await resendBtn.isExisting().catch(() => false)) {
            const enabled = await resendBtn.getAttribute('enabled').catch(() => 'true')
            return enabled === 'false'
          }
          return false
        },
        { timeout, interval: 300, timeoutMsg: 'OTP countdown was not shown on iOS' },
      )
      return
    }
    await browser.waitUntil(
      async () => {
        if (await this.otpCountdownAndroid.isDisplayed().catch(() => false)) return true
        const resendEl = await this.firstExisting(this.otpResendBtnAndroidCandidates)
        if (!resendEl) return false
        if (!(await resendEl.isDisplayed().catch(() => false))) return false
        const text = await resendEl.getText().catch(() => '')
        return /\d+/.test(text)
      },
      { timeout, interval: 500, timeoutMsg: 'OTP countdown was not shown on Android' },
    )
  }

  async waitForResendEnabled(timeout = 120000) {
    await browser.waitUntil(
      async () => {
        const resendBtn = browser.isIOS ? this.otpResendBtnIOS : await this.firstExisting(this.otpResendBtnAndroidCandidates)
        if (!resendBtn) return false
        if (!(await resendBtn.isExisting().catch(() => false))) return false
        const enabled = await resendBtn.getAttribute('enabled').catch(() => 'true')
        const text = await resendBtn.getText().catch(() => '')
        return enabled !== 'false' && !/\d+/.test(text)
      },
      { timeout, interval: 1000, timeoutMsg: 'Resend OTP button did not become active within timeout' },
    )
  }

  // ── App restart helpers ──────────────────────────────────────────────────

  private async waitForLoginEntryScreen(timeout = 30000) {
    await browser.waitUntil(
      async () => {
        await browser.switchContext('NATIVE_APP').catch(() => {})
        return (
          (await loginPage.registerScreen.isExisting().catch(() => false)) ||
          (await $('~loginNewMobile_screen').isExisting().catch(() => false)) ||
          (await loginPage.countryCodeBtn.isExisting().catch(() => false)) ||
          (await loginPage.mobileInput.isExisting().catch(() => false)) ||
          (await $('//*[contains(@resource-id,"loginNewMobile_screen") or contains(@resource-id,"register_button_countryCode") or contains(@resource-id,"register_input_mobileNumber")]').isExisting().catch(() => false))
        )
      },
      {
        timeout,
        interval: 500,
        timeoutMsg: 'Login entry screen did not appear after app restart',
      },
    )
  }

  /**
   * Lead TC5632 (Android 2.28): once a mobile number has been used on the device (logged in), closing and reopening
   * the app goes straight to the passcode login — the Welcome carousel is not shown again.
   */
  /** Lead TC5632 (iOS 2.26): after a login, relaunching the app skips Welcome and asks for the passcode. */
  async verifyWelcomeSkippedAfterLoginIOS(bundleId = 'com.moneybase.quality') {
    await browser.execute('mobile: terminateApp', { bundleId })
    await browser.pause(1500)
    await browser.execute('mobile: activateApp', { bundleId })
    const welcome = $('-ios predicate string:name == "welcomeToMoneybase_screen" OR name == "welcomeToMoneybase_button_signIn"')
    const passcode = $('-ios predicate string:name == "loginKeyPad_1" OR label == "Please enter your passcode" OR label == "Welcome Back"')
    await browser.waitUntil(async () => (await welcome.isExisting().catch(() => false)) || (await passcode.isExisting().catch(() => false)), {
      timeout: 40000, interval: 1000, timeoutMsg: 'TC5632: after reopening the app neither Welcome nor the passcode login appeared (iOS)',
    })
    if (await welcome.isExisting().catch(() => false)) throw new Error('TC5632: Welcome came back after a mobile number had been used on the device (iOS)')
    console.log('[TC5632] iOS reopened app went straight to the passcode login')
  }

  async verifyWelcomeSkippedAfterLoginAndroid() {
    await driver.terminateApp(this.androidAppPackage)
    await browser.pause(1500)
    await driver.activateApp(this.androidAppPackage)
    const welcome = $('//*[contains(@resource-id,"welcomeToMoneybase_screen") or contains(@resource-id,"welcomeToMoneybase_button")]')
    const passcode = $('//*[contains(@resource-id,"pin_screen") or contains(@resource-id,"keypad_text_1") or contains(@resource-id,"loginKeyPad") or @text="Please enter your passcode" or @text="Welcome Back"]')
    await browser.waitUntil(async () => (await welcome.isExisting().catch(() => false)) || (await passcode.isExisting().catch(() => false)), {
      timeout: 40000, interval: 1000, timeoutMsg: 'TC5632: after reopening the app neither Welcome nor the passcode login appeared',
    })
    if (await welcome.isExisting().catch(() => false)) throw new Error('TC5632: the Welcome carousel came back after a mobile number had been used on the device')
    console.log('[TC5632] reopened app went straight to the passcode login')
  }

  /**
   * Lead TC5629 (Android 2.28): on the Welcome screen the "Terms" and "Privacy Policy" parts of "By continuing you agree
   * to our Terms & Privacy Policy." each open a browser sheet over the app; Back returns to Welcome. Needs a fresh
   * install (BrowserStack) so Welcome is shown. The links are spans of one text, so the tap points are tried along it.
   */
  /** Lead TC5629 (iOS 2.26): "Terms" and "Privacy Policy" in the Welcome text each open a browser sheet; closing it returns to Welcome. */
  async verifyWelcomeTermsAndPrivacyLinksIOS(bundleId = 'com.moneybase.quality') {
    const welcome = $('~welcomeToMoneybase_screen')
    await welcome.waitForExist({ timeout: 40000, timeoutMsg: 'TEST_PRECONDITION: Welcome is not shown (iOS)' })
    const agree = $('-ios predicate string:label CONTAINS "By continuing you agree"')
    await agree.waitForExist({ timeout: 10000, timeoutMsg: 'TEST_PRECONDITION: Welcome has no Terms & Privacy text (iOS)' })
    const text = String(await agree.getAttribute('label'))
    const rect = await browser.getElementRect((await agree.getElement()).elementId)
    console.log(`[TC5629] iOS "${text}" rect ${JSON.stringify(rect)}`)
    const opened = async () => {
      if (Number(await browser.execute('mobile: queryAppState', { bundleId: 'com.apple.mobilesafari' }).catch(() => 0)) === 4) return 'Safari'
      const sheet = $('-ios predicate string:type == "XCUIElementTypeWebView" OR (type == "XCUIElementTypeButton" AND label IN {"Done", "Close"})')
      return (await sheet.isExisting().catch(() => false)) && !(await agree.isDisplayed().catch(() => false)) ? 'in-app browser sheet' : ''
    }
    const closeSheet = async () => {
      const done = $('-ios predicate string:type == "XCUIElementTypeButton" AND label IN {"Done", "Close"}')
      if (await done.isExisting().catch(() => false)) await done.click()
      else await browser.execute('mobile: activateApp', { bundleId })
      await browser.pause(2000)
      await agree.waitForExist({ timeout: 15000, timeoutMsg: 'TC5629: closing the sheet did not return to Welcome (iOS)' })
    }
    const tryLink = async (word: string) => {
      const link = $(`-ios predicate string:type == "XCUIElementTypeLink" AND label CONTAINS[c] "${word.split(' ')[0]}"`)
      if (await link.isExisting().catch(() => false)) {
        await link.click()
        await browser.pause(3000)
        const how = await opened()
        if (how) { console.log(`[TC5629] iOS ${word} link opened ${how}`); await closeSheet(); return }
      }
      const k = text.indexOf(word.split(' ')[0])
      const lines = Math.max(1, Math.round(rect.height / 18))
      for (const line of [...Array(lines).keys()].reverse()) {
        for (const r of [(k + word.length / 2) / text.length, (k + 1) / text.length]) {
          const x = Math.round(rect.x + rect.width * Math.min(0.97, r * (lines > 1 ? lines : 1) % 1 || r))
          const y = Math.round(rect.y + (rect.height / lines) * (line + 0.5))
          await browser.action('pointer', { parameters: { pointerType: 'touch' } }).move({ x, y }).down().pause(80).up().perform()
          await browser.pause(3000)
          const how = await opened()
          if (how) { console.log(`[TC5629] iOS ${word} at (${x},${y}) opened ${how}`); await closeSheet(); return }
        }
      }
      throw new Error(`TC5629: tapping "${word}" in the Welcome text opened no browser sheet (iOS)`)
    }
    await tryLink('Terms')
    await tryLink('Privacy Policy')
  }

  async verifyWelcomeTermsAndPrivacyLinksAndroid() {
    const terms = $('//*[contains(@text,"By continuing you agree")]')
    await terms.waitForDisplayed({ timeout: 40000, timeoutMsg: 'TEST_PRECONDITION: Welcome with the Terms & Privacy text is not shown' })
    const text = String(await terms.getText())
    const rect = await browser.getElementRect((await terms.getElement()).elementId)
    console.log(`[TC5629] "${text}" rect ${JSON.stringify(rect)}`)
    const opened = async () => {
      const pkg = String(await driver.getCurrentPackage().catch(() => ''))
      if (pkg && pkg !== this.androidAppPackage) return `package ${pkg}`
      const web = $('//android.webkit.WebView')
      return (await web.isExisting().catch(() => false)) ? 'in-app WebView' : ''
    }
    const tryLink = async (word: string, ratios: number[]) => {
      const lines = Math.max(1, Math.round(rect.height / 50))
      for (const line of [...Array(lines).keys()].reverse()) {
        for (const r of ratios) {
          const x = Math.round(rect.x + rect.width * r)
          const y = Math.round(rect.y + (rect.height / lines) * (line + 0.5))
          await browser.action('pointer', { parameters: { pointerType: 'touch' } }).move({ x, y }).down().pause(80).up().perform()
          await browser.pause(3000)
          const how = await opened()
          if (how) {
            const page = [...String(await browser.getPageSource().catch(() => '')).matchAll(/ text="([^"]{3,120})"/g)].map((m) => m[1]).slice(0, 12).join(' | ')
            console.log(`[TC5629] ${word} at (${x},${y}) opened ${how}: ${page}`)
            await browser.back()
            await browser.pause(2500)
            if (await opened()) { await browser.back(); await browser.pause(2000) }
            if (!(await terms.isDisplayed().catch(() => false))) await driver.activateApp(this.androidAppPackage)
            await terms.waitForDisplayed({ timeout: 15000, timeoutMsg: `TC5629: Back from the ${word} sheet did not return to Welcome` })
            return page
          }
        }
      }
      throw new Error(`TC5629: tapping "${word}" in the Welcome text opened no browser sheet`)
    }
    const i = text.indexOf('Terms'), j = text.indexOf('Privacy')
    const at = (k: number, len: number) => [(k + len / 2) / text.length, (k + 1) / text.length, (k + len - 1) / text.length]
    const tPage = await tryLink('Terms', at(i, 5))
    const pPage = await tryLink('Privacy Policy', at(j, 14))
    if (!/terms|condition/i.test(tPage)) console.warn('[TC5629] the Terms sheet text has no "terms" word')
    if (!/privacy/i.test(pPage)) console.warn('[TC5629] the Privacy sheet text has no "privacy" word')
  }

  async restartToLoginScreen() {
    await browser.switchContext('NATIVE_APP').catch(() => {})

    if (browser.isAndroid) {
      await driver.terminateApp(this.androidAppPackage).catch(() => {})
      await browser.pause(1000)
      await driver.activateApp(this.androidAppPackage).catch(async () => {
        await driver.startActivity(this.androidAppPackage, this.androidAppActivity)
      })
      await browser.pause(2000)
      await browser.switchContext('NATIVE_APP').catch(() => {})

      await loginPage.prepare()
      await this.waitForLoginEntryScreen()
      return
    }

    await browser.activateApp(this.iosBundleId).catch(() => {})
    await browser.pause(2000)
    await loginPage.prepare()
    await this.waitForLoginEntryScreen()
  }

  // ── Navigate to phone + passcode screen ─────────────────────────────────

  async verifyRegisteredNumberLoginScreen() {
    const root = browser.isIOS ? loginPage.authLoginNavBar : this.androidId('login_screen')
    await root.waitForDisplayed({ timeout: 30000 })
    const digit = browser.isIOS ? this.keypadDigitIOS('1') : this.keypadDigitAndroid('1')
    await digit.waitForDisplayed({ timeout: 10000 })
  }

  async navigateToPasscodeScreen(phone: string) {
    await loginPage.selectCountry('Malta')
    await loginPage.enterMobile(phone)
    await loginPage.continue()
    await this.waitForPasscodeScreen()
  }

  // ── Enter PIN without waiting for outcome ──────────────────────────────

  async enterPin(pin: string) {
    for (const d of pin) {
      await this.tapKeypadDigit(d)
      await browser.pause(150)
    }
  }

  async verifyPartialPasscodeKeepsKeypadInteractive(pin: string) {
    if (!/^\d{4}$/.test(pin)) throw new Error('The partial passcode fixture requires four digits')
    await this.waitForPasscodeScreen()
    await this.enterPin(pin.slice(0, 3))
    const keypad = browser.isIOS ? this.keypadDigitIOS(pin[3]) : this.keypadDigitAndroid(pin[3])
    const otp = browser.isIOS ? loginPage.otpContainerIOS : loginPage.otpContainerAndroid
    await keypad.waitForDisplayed({ timeout: 10000 })
    await keypad.waitForEnabled({ timeout: 10000 })
    if (await otp.isDisplayed()) {
      throw new Error('Entering three digits advanced to OTP verification')
    }
  }

  async waitForOtpLockoutIOS() {
    const lockout = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label CONTAINS[c] "too many tries" OR label CONTAINS[c] "too many attempts" OR name == "TooManyTries")')
    await lockout.waitForDisplayed({ timeout: 10000, timeoutMsg: 'Expected OTP lockout after the third incorrect code' })
  }

  async verifyIncorrectOtpFeedbackIOS() {
    await browser.waitUntil(async () => {
      const feedback = await loginPage.otpIncorrectCodeIOS.getText().catch(() => '')
      return /\b[1-9]\d*\s+(?:(?:more|remaining)\s+)?(?:attempts?|tries)\s*(?:left|remaining)\b|\b[1-9]\d*\s+(?:more|remaining)\s+(?:attempts?|tries)\b/i.test(feedback)
    }, { timeout: 10000, timeoutMsg: 'Expected the incorrect OTP message to show remaining attempts' })

    await browser.waitUntil(async () => {
      const focused = await loginPage.otpLastSlotIOS.getAttribute('focused').catch(() => '')
      return focused === 'true' || focused === '1'
    }, { timeout: 5000, timeoutMsg: 'Expected focus to return to the final OTP digit' })
  }

  async enterOtpNoise() {
    if (browser.isIOS) {
      for (const d of ['1', '2', '3']) {
        const key = $(`-ios class chain:**/XCUIElementTypeKey[\`name == "${d}"\`]`)
        if (await key.isExisting().catch(() => false)) {
          await key.click()
          await browser.pause(150)
        }
      }
      return
    }
    const field = this.androidId('otp_input')
    if (await field.isExisting().catch(() => false)) {
      await field.setValue('123')
    }
  }

  // ── Forgot passcode reset code (iOS 2.26, throwaway onboarded account) ──────────────────────

  private async forgotLabelsIOS() {
    const src = String(await browser.getPageSource().catch(() => ''))
    return [...new Set([...src.matchAll(/<XCUIElementType(\w+) [^>]*?(?:name|label)="([^"]{1,120})"[^>]*?enabled="(\w+)"/g)]
      .map((m) => `${m[1]}:${m[2]}${m[3] === 'false' ? '(off)' : ''}`))]
      .filter((t) => !/scroll bar|moneybase stg|Application|^Key:|UIKeyboard|dictation/.test(t))
  }

  /** Types on the on-screen keyboard; W3C key actions are refused by WDA on this screen (seen 2026-12-15). */
  private async tapKeysIOS(keys: string[]) {
    for (const k of keys) {
      const key = $(`-ios predicate string:type == "XCUIElementTypeKey" AND (label == "${k}" OR name == "${k}")`)
      await key.waitForExist({ timeout: 5000, timeoutMsg: `Keyboard key "${k}" not found (iOS)` })
      await key.click()
      await browser.pause(150)
    }
  }

  private get forgotCodeFieldIOS() {
    return $('-ios predicate string:type IN {"XCUIElementTypeTextField", "XCUIElementTypeSecureTextField"} AND visible == 1')
  }

  /** From the relaunch "Welcome back" passcode screen, opens Forget Passcode (the reset code screen). */
  async openForgotPasscodeCodeScreenIOS() {
    await this.forgotPasscodeIOS.waitForExist({ timeout: 20000, timeoutMsg: '"Forgot your passcode?" not found on the passcode screen (iOS)' })
    await this.tap(this.forgotPasscodeIOS)
    const title = $('-ios predicate string:type == "XCUIElementTypeNavigationBar" AND name IN {"Forget Passcode", "Forgot Passcode", "Reset Passcode"}')
    await title.waitForExist({ timeout: 20000, timeoutMsg: 'Forget Passcode code screen did not open (iOS)' })
    console.log(`[Auth] reset code screen: ${(await this.forgotLabelsIOS()).slice(0, 12).join(' | ')}`)
  }

  /**
   * Lead TC5323: on the reset code screen Resend is offered only after the countdown. While "You can resend your code
   * if it does not arrive in 00:SS" counts down there is no active Resend; after it ends a Resend action appears.
   */
  async verifyForgotResendAfterCooldownIOS() {
    const countdown = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label MATCHES "(?s).*[0-9]{2}:[0-9]{2}.*"')
    await countdown.waitForExist({ timeout: 10000, timeoutMsg: 'TC5323: no resend countdown on the reset code screen (iOS)' })
    const first = String(await countdown.getAttribute('label'))
    const resend = $('-ios predicate string:(type == "XCUIElementTypeButton" OR type == "XCUIElementTypeStaticText") AND label CONTAINS[c] "resend" AND NOT (label MATCHES "(?s).*[0-9]{2}:[0-9]{2}.*")')
    const early = await resend.isExisting().catch(() => false) && String(await resend.getAttribute('enabled').catch(() => 'false')) === 'true'
    console.log(`[Auth] TC5323 countdown "${first}"; active Resend during countdown=${early}`)
    if (early) throw new Error('TC5323: Resend is active while the countdown runs (iOS)')
    await browser.pause(3000)
    const later = String(await countdown.getAttribute('label').catch(() => ''))
    if (later === first) throw new Error(`TC5323: the resend countdown does not move ("${first}") (iOS)`)
    await resend.waitForExist({ timeout: 90000, interval: 2000, timeoutMsg: 'TC5323: no Resend after the countdown ended (iOS)' })
    console.log(`[Auth] TC5323 after countdown: ${(await this.forgotLabelsIOS()).slice(0, 12).join(' | ')}`)
  }

  /**
   * Lead TC5321: a wrong code on the reset code screen shows an error and the code can be entered again
   * (the screen stays, the field is usable). 111111 is never a valid code. No real code is entered.
   */
  async verifyForgotWrongCodeAllowsRetryIOS() {
    const field = this.forgotCodeFieldIOS
    if (await field.isExisting().catch(() => false)) await field.click().catch(() => {})
    await this.tapKeysIOS('111111'.split(''))
    await browser.pause(3500)
    const shown = await this.forgotLabelsIOS()
    console.log(`[Auth] TC5321 after a wrong code: ${shown.slice(0, 20).join(' | ')}`)
    const error = shown.find((t) => /incorrect|invalid|wrong|not valid|try again|expired|does not match/i.test(t))
    if (!error) throw new Error(`TC5321: no error after a wrong reset code (iOS): ${shown.slice(0, 12).join(' | ')}`)
    const stillHere = await $('-ios predicate string:type == "XCUIElementTypeNavigationBar" AND name IN {"Forget Passcode", "Forgot Passcode", "Reset Passcode"}').isExisting().catch(() => false)
    if (!stillHere) throw new Error('TC5321: the reset code screen closed after a wrong code (iOS)')
    // Retry: clear and type again; the field must take the digits.
    const del = $('-ios predicate string:type == "XCUIElementTypeKey" AND (label == "Delete" OR name == "delete")')
    for (let i = 0; i < 6 && await del.isExisting().catch(() => false); i += 1) await del.click().catch(() => {})
    if (await $('-ios predicate string:type == "XCUIElementTypeKey" AND label == "2"').isExisting().catch(() => false)) await this.tapKeysIOS(['2'])
    else throw new Error('TC5321: after the wrong code the keyboard is gone, the code cannot be entered again (iOS)')
    await browser.pause(800)
    const after = await this.forgotLabelsIOS()
    console.log(`[Auth] TC5321 retry typing: ${after.slice(0, 14).join(' | ')}`)
  }

  /**
   * Lead TC5322: a code can be pasted into the reset code screen. A wrong code (333333) is put on the pasteboard and
   * pasted with a long press on the code row; it counts as pasted when its digits show or the screen answers Invalid OTP.
   */
  async verifyForgotCodePasteIOS() {
    await browser.setClipboard(Buffer.from('333333').toString('base64'), 'plaintext')
    const prompt = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label BEGINSWITH "Enter the 6-digit code"')
    await prompt.waitForExist({ timeout: 10000, timeoutMsg: 'TC5322: reset code screen not shown (iOS)' })
    const r = await prompt.getElementRect(await prompt.elementId)
    const paste = $('-ios predicate string:(type == "XCUIElementTypeMenuItem" OR type == "XCUIElementTypeButton" OR type == "XCUIElementTypeStaticText") AND label == "Paste"')
    // The code boxes sit between the prompt and the resend line and are not in the tree; try points down that band,
    // with a long press and then a double tap (either can raise the edit menu on a one-time-code field).
    const cx = Math.round(r.x + r.width / 2)
    for (const dy of [40, 80, 120, 160, 200, 240]) {
      if (await paste.isExisting().catch(() => false)) break
      const y = Math.round(r.y + r.height + dy)
      await browser.execute('mobile: tap', { x: cx, y }).catch(() => {})
      await browser.pause(300)
      await browser.execute('mobile: touchAndHold', { x: cx, y, duration: 1.2 }).catch(() => {})
      await browser.pause(1000)
      if (await paste.isExisting().catch(() => false)) break
      await browser.execute('mobile: doubleTap', { x: cx, y }).catch(() => {})
      await browser.pause(1000)
    }
    console.log(`[Auth] TC5322 before paste: ${(await this.forgotLabelsIOS()).slice(0, 16).join(' | ')}`)
    if (!(await paste.isExisting().catch(() => false))) throw new Error('TC5322: no Paste action on the reset code screen (iOS)')
    await paste.click()
    await browser.pause(1000)
    const allow = $('-ios predicate string:type == "XCUIElementTypeButton" AND label IN {"Allow Paste", "Allow"}')
    if (await allow.isExisting().catch(() => false)) await allow.click().catch(() => {})
    await browser.pause(3000)
    const shown = await this.forgotLabelsIOS()
    console.log(`[Auth] TC5322 after paste: ${shown.slice(0, 20).join(' | ')}`)
    const digits = shown.filter((t) => t === 'StaticText:3').length
    if (!(digits >= 1 || shown.some((t) => /Invalid OTP/i.test(t)))) throw new Error('TC5322: pasting the code put nothing into the code field (iOS)')
  }

  // ── OTP unlock after lockout ─────────────────────────────────────────────

  async unlockViaOtp(otpPhone: string) {
    let otpReady = browser.isIOS
      ? await loginPage.otpContainerIOS.waitForExist({ timeout: 5000 }).catch(() => false)
      : await loginPage.otpContainerAndroid.waitForExist({ timeout: 5000 }).catch(() => false)

    if (!otpReady && browser.isIOS && await this.forgotPasscodeIOS.isExisting().catch(() => false)) {
      await this.tapForgotPasscode()
      otpReady = await loginPage.otpContainerIOS.waitForExist({ timeout: 15000 }).catch(() => false)
    }

    if (!otpReady) {
      throw new Error('OTP screen did not appear for lockout unlock')
    }

    const otp = await OtpHelper.getLatestOtp({
      phone: otpPhone,
      timeoutMs: Number(process.env.OTP_TIMEOUT_MS || 90000),
      intervalMs: Number(process.env.OTP_POLL_INTERVAL_MS || 2000),
      maxRequests: Number(process.env.OTP_MAX_REQUESTS || 2),
    })
    await loginPage.enterOtp(otp)
    await loginPage.tapContinueAfterOtp()
  }

  // ── More → Settings → Change Passcode ───────────────────────────────────

  private get moreTabIOS() {
    return $('~More')
  }

  private get settingsItemAndroid() {
    return $('//*[@text="Settings" or @content-desc="Settings"]')
  }

  private get settingsItemIOS() {
    return $('~Settings')
  }

  private get changePasscodeItemAndroid() {
    // 2.27.0 labels the Settings row "Change passcode" (lower-case p).
    return $('(//*[@text="Change Passcode" or @content-desc="Change Passcode" or @text="Change passcode" or @content-desc="Change passcode"] | //*[@text="Change Password" or @content-desc="Change Password"] | //*[contains(@text,"Change Pass") or contains(@content-desc,"Change Pass")])[1]')
  }

  private get changePasscodeItemIOS() {
    return $('-ios predicate string:label MATCHES "(?i)change pass(code|word)" OR name MATCHES "(?i)change pass(code|word)"')
  }

  async openSettings() {
    if (browser.isIOS) {
      // Older builds have a More tab; on 2.26+ More opens from the Home profile header.
      if (await this.moreTabIOS.isExisting().catch(() => false)) await this.tap(this.moreTabIOS, 15000)
      else await homeScreenPage.openIOSMoreMenu()
    } else {
      await this.openAndroidMoreMenuFromProfile()
    }
    await browser.pause(500)

    const settingsItem = browser.isIOS ? this.settingsItemIOS : this.settingsItemAndroid
    await this.tap(settingsItem, 15000)
    await browser.pause(500)
  }

  /**
   * TC2967 (Android 2.28): a personal account that cannot be closed (it holds a positive balance) gets no closure
   * confirmation: Close Account opens the Account Closure Problems screen with the reason. Android only — on BrowserStack
   * iOS alerts are auto-accepted, which could confirm a closure. If a Confirm/Cancel alert ever shows, only Cancel is
   * tapped and the step fails.
   */
  async verifyCloseAccountIneligibleShowsProblemsAndroid() {
    if (!browser.isAndroid) throw new Error('verifyCloseAccountIneligibleShowsProblemsAndroid: Android only')
    await this.openSettings()
    const close = $('//*[@text="Close Account" or @content-desc="Close Account"]')
    await close.waitForExist({ timeout: 15000, timeoutMsg: 'TC2967: Settings has no Close Account' })
    await this.tap(close, 10000)
    const cancel = $('//*[@text="Cancel" or @text="CANCEL" or @resource-id="android:id/button2"]')
    let texts: string[] = []
    await browser.waitUntil(async () => {
      texts = [...String(await browser.getPageSource()).matchAll(/ text="([^"]{3,160})"/g)].map((x) => x[1])
      return texts.some((t) => /clos/i.test(t) && /(cannot|can't|unable|problem|balance|before|pending|not possible|reason)/i.test(t))
        || (await cancel.isDisplayed().catch(() => false))
    }, { timeout: 20000, interval: 1000, timeoutMsg: 'TC2967: Close Account showed neither a closure problem nor a confirmation' }).catch((e) => {
      console.log(`[TC2967] screen: ${texts.slice(0, 25).join(' | ')}`)
      throw e
    })
    if (await cancel.isDisplayed().catch(() => false)) {
      await cancel.click()
      await browser.pause(1500)
      throw new Error(`TC2967: an account with a positive balance got the closure confirmation (Cancel tapped): ${texts.slice(0, 10).join(' | ')}`)
    }
    console.log(`[TC2967] Account Closure Problems: ${texts.filter((t) => t.length > 3).slice(0, 15).join(' | ')}`)
    for (let i = 0; i < 3 && !(await close.isDisplayed().catch(() => false)); i += 1) {
      await browser.back()
      await browser.pause(1500)
    }
  }

  async verifyBusinessSettingsRestrictions() {
    await this.openSettings()
    const title = browser.isIOS
      ? $('//XCUIElementTypeNavigationBar[@name="Settings"]')
      : $('//*[@text="Settings" or contains(@resource-id,"settings_screen")]')
    await title.waitForDisplayed({ timeout: 15000 })

    const privacy = browser.isIOS ? $('~Privacy Settings') : $('//*[@text="Privacy Settings" or @content-desc="Privacy Settings"]')
    const close = browser.isIOS ? $('-ios predicate string:name IN {"Close Account", "Close my Account"} OR label IN {"Close Account", "Close my Account"}') : $('//*[@text="Close Account" or @content-desc="Close Account"]')
    await close.waitForExist({ timeout: 10000 })
    if (await (browser.isIOS ? privacy.isDisplayed() : privacy.isExisting()).catch(() => false)) throw new Error('TC2963: Privacy Settings should be hidden for a business account')

    await this.tap(close, 10000)
    const restriction = browser.isIOS
      // The new iOS build uses the Android wording: "You do not have permissions to close this account..."
      ? $('-ios predicate string:type == "XCUIElementTypeStaticText" AND ((label CONTAINS[c] "business account" AND (label CONTAINS[c] "cannot" OR label CONTAINS[c] "not available" OR label CONTAINS[c] "not supported")) OR label CONTAINS[c] "permissions to close" OR label CONTAINS[c] "contact the account owner")')
      // App 2.27.0 on Android: "You do not have permissions to close this account. Please contact the account owner."
      : $('//*[(contains(@text,"business account") and (contains(@text,"cannot") or contains(@text,"not available") or contains(@text,"not supported"))) or contains(@text,"permissions to close this account")]')
    if (browser.isIOS) {
      // On BrowserStack iOS (autoAcceptAlerts) the restriction alert is accepted before it can be read,
      // so accept either the restriction text or "Close my Account" leading nowhere (still on Settings).
      const shown = await restriction.waitForDisplayed({ timeout: 6000 }).then(() => true).catch(() => false)
      if (shown) return
      await browser.pause(1500)
      if (await title.isDisplayed().catch(() => false) && await close.isDisplayed().catch(() => false)) {
        console.warn('[TC2965] Restriction alert was auto-accepted; Close my Account did not start the closure flow')
        return
      }
      throw new Error('TC2965: Business accounts should show the account-closure restriction')
    }
    await restriction.waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC2965: Business accounts should show the account-closure restriction' })
  }

  private themeRow(theme: Theme) {
    if (browser.isIOS) {
      return $(`//XCUIElementTypeCell[@label="${theme}" or .//XCUIElementTypeStaticText[@label="${theme}"]] | //XCUIElementTypeButton[@label="${theme}"]`)
    }
    return $(`(//*[@text="${theme}" or @content-desc="${theme}"]/ancestor-or-self::*[@clickable="true"][1])[1]`)
  }

  private async isThemeSelected(theme: Theme) {
    if (await this.isSettingsOptionSelected(this.themeRow(theme))) return true
    if (browser.isIOS) {
      // New iOS build: each option is a label followed by a radio image; the chosen one is named ic_checked.
      return $(`//XCUIElementTypeStaticText[@name="${theme}"]/following::XCUIElementTypeImage[1][@name="ic_checked"]`).isExisting().catch(() => false)
    }
    return this.isThemeCheckedByColourAndroid(theme)
  }

  // Android 2.27.0 marks the chosen theme only with a green check under its label and exposes no
  // selected/checked attribute, so look for that green in the screenshot just below the label.
  private async isThemeCheckedByColourAndroid(theme: Theme) {
    const label = $(`//android.widget.TextView[@text="${theme}"]`)
    if (!await label.isDisplayed().catch(() => false)) return false
    const { x, y } = await label.getLocation()
    const { width, height } = await label.getSize()
    let sharp: typeof import('sharp')
    try {
      sharp = (await import('sharp')).default
    } catch {
      throw new Error('Theme selection needs the sharp image library to read the Android check mark')
    }
    const { data, info } = await sharp(Buffer.from(await browser.takeScreenshot(), 'base64'))
      .raw().toBuffer({ resolveWithObject: true })
    const centreX = Math.round(x + width / 2)
    const top = Math.round(y + height)
    for (let py = top; py < Math.min(info.height, top + 160); py += 2) {
      for (let dx = -16; dx <= 16; dx += 4) {
        const index = (py * info.width + centreX + dx) * info.channels
        const [r, g, b] = [data[index], data[index + 1], data[index + 2]]
        if (g > 150 && g - r > 60 && g - b > 20) return true
      }
    }
    return false
  }

  private async isSettingsOptionSelected(row: ChainablePromiseElement) {
    if (!await row.isDisplayed()) return false
    if (await row.isSelected()) return true
    const mark = browser.isIOS
      ? row.$('.//XCUIElementTypeImage[contains(@name,"checkmark") or contains(@label,"selected")]')
      : row.$('.//*[@checked="true" or @selected="true"]')
    if (await mark.isExisting()) return true
    if (!browser.isAndroid) return false
    if ((await row.getAttribute('checked')) === 'true') return true
    return this.hasGreenMarkAndroid(row)
  }

  // Compose rows in 2.27.0 expose no selected/checked state; the chosen option carries a green mark.
  private async hasGreenMarkAndroid(row: ChainablePromiseElement) {
    const { x, y, width, height } = await browser.getElementRect(await row.elementId)
    const sharp = (await import('sharp')).default
    const { data, info } = await sharp(Buffer.from(await browser.takeScreenshot(), 'base64'))
      .raw().toBuffer({ resolveWithObject: true })
    for (let py = Math.max(0, y); py < Math.min(info.height, y + height); py += 3) {
      for (let px = Math.max(0, x); px < Math.min(info.width, x + width); px += 3) {
        const index = (py * info.width + px) * info.channels
        const [r, g, b] = [data[index], data[index + 1], data[index + 2]]
        if (g > 150 && g - r > 60 && g - b > 20) return true
      }
    }
    return false
  }

  private async openThemeFromSettings() {
    const entry = browser.isIOS ? $('~Theme') : $('//*[@text="Theme" or @content-desc="Theme"]')
    await this.tap(entry, 10000)
    await this.themeRow('Light').waitForDisplayed({ timeout: 10000 })
    await this.themeRow('Dark').waitForDisplayed({ timeout: 10000 })
  }

  private async selectTheme(theme: Theme) {
    await this.tap(this.themeRow(theme), 10000)
    if (browser.isIOS && !(await browser.waitUntil(() => this.isThemeSelected(theme), { timeout: 3000, interval: 500 }).then(() => true).catch(() => false))) {
      // A tap on the "System" label can miss; tap the option's picture, then its radio image.
      const picture = $(`~img_${theme.toLowerCase()}_mode`)
      const radio = $(`//XCUIElementTypeStaticText[@name="${theme}"]/following::XCUIElementTypeImage[1]`)
      for (const target of [picture, radio]) {
        if (await this.isThemeSelected(theme)) break
        if (await target.isExisting().catch(() => false)) await this.tap(target).catch(() => {})
        await browser.pause(1000)
      }
    }
    await browser.waitUntil(() => this.isThemeSelected(theme), {
      timeout: 10000,
      timeoutMsg: `Expected ${theme} to be selected`,
    })
  }

  private async backFromTheme() {
    if (browser.isIOS) {
      const back = $('//XCUIElementTypeNavigationBar//XCUIElementTypeButton[@name="BackButton" or @label="Settings"]')
      await this.tap(back, 10000)
    } else {
      await browser.back()
    }
  }

  async verifyThemePreferences() {
    await this.openSettings()
    await this.openThemeFromSettings()
    let original: Theme | undefined
    for (const theme of ['Light', 'Dark', 'System'] as const) {
      if (await this.isThemeSelected(theme)) {
        original = theme
        break
      }
    }
    if (!original) throw new Error('Theme screen must expose the current selection before editing')

    try {
      await this.selectTheme('Light')
      await this.selectTheme('Light')
      await this.selectTheme('Dark')
      await this.backFromTheme()
      await this.openThemeFromSettings()
      if (!await this.isThemeSelected('Dark')) throw new Error('TC2989: Dark should remain selected when reopening Theme')
    } finally {
      if (!await this.themeRow('Light').isDisplayed()) await this.openThemeFromSettings()
      await this.selectTheme(original)
    }
  }

  /** Mean luminance (0 dark .. 255 light) of the screen below the status bar. */
  private async screenLuminance() {
    return pngMeanLuminance(Buffer.from(await browser.takeScreenshot(), 'base64'))
  }

  private async setDeviceAppearanceIOS(style: 'light' | 'dark') {
    await browser.execute('mobile: setAppearance', { style })
    await browser.pause(2500)
  }

  /**
   * Lead TC6015 and TC6016 (iOS 2.26): with the in-app theme System the app follows the device appearance; Light and
   * Dark override it. Judged by the mean screen luminance on the Theme screen. The original theme and a light device
   * appearance are restored afterwards.
   */
  async verifyThemeFollowsDeviceAppearanceIOS() {
    if (!browser.isIOS) throw new Error('verifyThemeFollowsDeviceAppearanceIOS: iOS only')
    await this.openSettings()
    await this.openThemeFromSettings()
    let original: Theme | undefined
    for (const theme of ['Light', 'Dark', 'System'] as const) if (await this.isThemeSelected(theme)) { original = theme; break }
    if (!original) throw new Error('TEST_PRECONDITION: the Theme screen shows no selected theme (iOS)')
    const seen: Record<string, number> = {}
    const measure = async (theme: Theme, device: 'light' | 'dark') => {
      await this.setDeviceAppearanceIOS(device)
      await this.selectTheme(theme)
      await browser.pause(1500)
      const lum = await this.screenLuminance()
      seen[`${theme}/${device}`] = lum
      return lum
    }
    try {
      const sysLight = await measure('System', 'light')
      const sysDark = await measure('System', 'dark')
      const lightOnDark = await measure('Light', 'dark')
      const darkOnLight = await measure('Dark', 'light')
      console.log(`[Settings] TC6015/TC6016 iOS luminance (theme/device): ${JSON.stringify(seen)}; original theme ${original}`)
      if (sysLight - sysDark < 60) throw new Error(`TC6015: with theme System the app does not follow the device appearance (iOS): ${JSON.stringify(seen)}`)
      if (lightOnDark < sysLight - 30) throw new Error(`TC6016: theme Light does not override a dark device (iOS): ${JSON.stringify(seen)}`)
      if (darkOnLight > sysDark + 30) throw new Error(`TC6016: theme Dark does not override a light device (iOS): ${JSON.stringify(seen)}`)
    } finally {
      await this.setDeviceAppearanceIOS('light').catch(() => {})
      if (!(await this.themeRow('Light').isDisplayed().catch(() => false))) await this.openThemeFromSettings().catch(() => {})
      await this.selectTheme(original).catch((e) => console.warn(`[Settings] TC6015 restore ${original} failed: ${e}`))
    }
  }

  /**
   * Lead TC5684: the Theme radio list keeps exactly one option selected; choosing another one clears the previous.
   * The original theme is restored afterwards.
   */
  async verifyThemeRadioSingleSelection() {
    await this.openSettings()
    await this.openThemeFromSettings()
    const themes = ['Light', 'Dark', 'System'] as const
    const selected = async () => {
      const out: Theme[] = []
      for (const t of themes) if (await this.isThemeSelected(t)) out.push(t)
      return out
    }
    const before = await selected()
    if (before.length !== 1) throw new Error(`TC5684: Theme should start with exactly one option selected, got ${before.join(', ') || 'none'}`)
    const original = before[0]
    try {
      for (const t of themes.filter(x => x !== original)) {
        await this.selectTheme(t)
        const now = await selected()
        console.log(`[TC5684] chose ${t}: selected ${now.join(', ')}`)
        if (now.length !== 1 || now[0] !== t) throw new Error(`TC5684: after choosing ${t} only it should be selected, got ${now.join(', ') || 'none'}`)
      }
    } finally {
      if (!await this.themeRow('Light').isDisplayed()) await this.openThemeFromSettings()
      await this.selectTheme(original)
    }
  }

  private privacyOption(label: 'Everyone' | 'My Contacts' | 'Switch Off') {
    if (browser.isIOS) {
      // New iOS build, as Android 2.27.0: "My Contacts Only" and "Switch off".
      const names = label === 'My Contacts' ? ['My Contacts', 'My Contacts Only'] : label === 'Switch Off' ? ['Switch Off', 'Switch off'] : [label]
      const match = names.map((n) => `@label="${n}"`).join(' or ')
      return $(`(//XCUIElementTypeCell[${match} or .//XCUIElementTypeStaticText[${match}]] | //XCUIElementTypeButton[${match}] | //XCUIElementTypeStaticText[${match}])[1]`)
    }
    // 2.27.0 renamed the Android options to "My Contacts Only" and "Switch off".
    const text = label === 'My Contacts'
      ? '@text="My Contacts" or @text="My Contacts Only" or @content-desc="My Contacts" or @content-desc="My Contacts Only"'
      : label === 'Everyone'
        ? '@text="Everyone" or @content-desc="Everyone"'
        : '@text="Switch off" or @text="Switch Off" or @content-desc="Switch off" or @content-desc="Switch Off"'
    return $(`(//*[${text}]/ancestor-or-self::*[@clickable="true"][1])[1]`)
  }

  private async openPrivacySettings() {
    const entry = browser.isIOS ? $('~Privacy Settings') : $('//*[@text="Privacy Settings" or @content-desc="Privacy Settings"]')
    await this.tap(entry, 10000)
    await this.privacyOption('My Contacts').waitForDisplayed({ timeout: 10000 })
  }

  async verifyPrivacyPreferencesAfterTheme() {
    await this.backFromTheme()
    await this.openPrivacySettings()
    // TC2979: the saved option is shown as selected. Accounts keep different saved options
    // (LAZ has Everyone), so read it instead of requiring My Contacts, then restore it.
    const labels = ['Everyone', 'My Contacts', 'Switch Off'] as const
    let original: (typeof labels)[number] | undefined
    for (const label of labels) {
      if (await this.isSettingsOptionSelected(this.privacyOption(label))) { original = label; break }
    }
    if (!original) throw new Error('TC2979: Privacy Settings should show the saved option as selected')

    // TC2980: a new choice is selected immediately and kept after reopening Privacy Settings.
    const target = original === 'Switch Off' ? 'My Contacts' : 'Switch Off'
    const selectAndVerify = async (label: (typeof labels)[number], tc: string) => {
      const option = this.privacyOption(label)
      if (!await option.isDisplayed().catch(() => false)) await this.openPrivacySettings()
      await this.tap(option, 10000)
      await browser.waitUntil(() => this.isSettingsOptionSelected(option), {
        timeout: 10000,
        timeoutMsg: `${tc}: ${label} should be selected immediately`,
      })
      // The choice is saved to the backend in the background; give it time before leaving, and give the reopened
      // screen time to load the saved value (iOS reopened on the previous option when left immediately).
      await browser.pause(2000)
      await this.backFromTheme()
      await this.openPrivacySettings()
      let kept = await browser.waitUntil(() => this.isSettingsOptionSelected(this.privacyOption(label)), { timeout: 10000, interval: 1000 })
        .then(() => true).catch(() => false)
      if (!kept && browser.isIOS) {
        // iOS can reopen on the previous option while the save is still in flight; reopen once more before judging.
        await this.backFromTheme()
        await browser.pause(3000)
        await this.openPrivacySettings()
        kept = await browser.waitUntil(() => this.isSettingsOptionSelected(this.privacyOption(label)), { timeout: 10000, interval: 1000 })
          .then(() => true).catch(() => false)
      }
      if (!kept) {
        throw new Error(`${tc}: ${label} should remain selected when Privacy Settings is reopened`)
      }
    }
    try {
      await selectAndVerify(target, 'TC2980')
    } finally {
      // PRIVACY_RESTORE_OPTION puts an account back on its fixture value if an earlier run left it on another option.
      const restore = (labels as readonly string[]).includes(process.env.PRIVACY_RESTORE_OPTION || '') ? process.env.PRIVACY_RESTORE_OPTION as (typeof labels)[number] : original
      await selectAndVerify(restore, 'Privacy fixture restore')
    }
  }

  /**
   * Lead TC5863: More -> Settings -> Privacy Settings, select the P2P option `label` ("Everyone" or "My Contacts") and
   * check it is still selected after reopening (saved). Returns the option the account had before.
   */
  async setP2PPrivacyOption(label: 'Everyone' | 'My Contacts') {
    await this.openSettings()
    await this.openPrivacySettings()
    let original: 'Everyone' | 'My Contacts' | 'Switch Off' | undefined
    for (const option of ['Everyone', 'My Contacts', 'Switch Off'] as const) {
      if (await this.isSettingsOptionSelected(this.privacyOption(option))) { original = option; break }
    }
    console.log(`[Privacy] P2P option was "${original}", setting "${label}"`)
    if (original !== label) {
      await this.tap(this.privacyOption(label), 10000)
      await browser.waitUntil(() => this.isSettingsOptionSelected(this.privacyOption(label)), {
        timeout: 10000, timeoutMsg: `TC5863: ${label} was not selected in Privacy Settings`,
      })
      // The choice is saved in the background; reopen to see it kept before leaving.
      await browser.pause(3000)
      await this.backFromTheme()
      await browser.pause(2000)
      await this.openPrivacySettings()
      const kept = await browser.waitUntil(() => this.isSettingsOptionSelected(this.privacyOption(label)), { timeout: 10000, interval: 1000 })
        .then(() => true).catch(() => false)
      if (!kept) throw new Error(`TC5863: ${label} was not kept after reopening Privacy Settings`)
    }
    return original
  }

  async navigateToChangePasscodeViaSettings() {
    await this.openSettings()
    await this.openChangePasscodeFromSettings()
  }

  private async openChangePasscodeFromSettings() {
    const changePasscode = browser.isIOS ? this.changePasscodeItemIOS : this.changePasscodeItemAndroid
    await this.tap(changePasscode, 15000)
    await browser.pause(500)
  }

  async cancelChangePasscode() {
    await this.waitForPasscodeScreen()
    if (browser.isIOS) {
      const back = $('//XCUIElementTypeNavigationBar//XCUIElementTypeButton[@name="BackButton" or @label="Settings"]')
      await this.tap(back, 10000)
    } else {
      await browser.back()
    }
    const item = browser.isIOS ? this.changePasscodeItemIOS : this.changePasscodeItemAndroid
    await item.waitForDisplayed({ timeout: 15000 })
  }

  /**
   * Lead TC5654 (iOS 2.26): Settings -> Change Passcode, one wrong current passcode shows the wrong-passcode error and
   * stays on the current-passcode step (no New Passcode). The correct passcode is then entered, which resets the
   * attempt counter and opens New Passcode; the flow is left with Back, the passcode is not changed.
   */
  async verifyWrongCurrentPasscodeOnChangeIOS(currentPin: string) {
    await this.navigateToChangePasscodeViaSettings()
    await this.waitForPasscodeScreen()
    const wrong = currentPin.split('').map((d) => String((Number(d) + 1) % 10)).join('')
    await this.enterPin(wrong)
    let error = ''
    await browser.waitUntil(async () => {
      if (!(await this.passcodeErrorIOS.isDisplayed().catch(() => false))) return false
      error = String(await this.passcodeErrorIOS.getAttribute('label').catch(() => '') || '')
      return error !== ''
    }, { timeout: 30000, interval: 500, timeoutMsg: 'TC5654: no wrong-passcode error after a wrong current passcode (iOS)' })
    const newPasscode = $('-ios predicate string:label IN {"New Passcode", "Enter New Passcode", "Enter your new passcode", "Create a new passcode"} OR name == "New Passcode"')
    const advanced = await newPasscode.isDisplayed().catch(() => false)
    const texts = [...String(await browser.getPageSource().catch(() => '')).matchAll(/<XCUIElementType(?:StaticText|TextView) [^>]*?label="([^"]{2,90})"/g)].map((m) => m[1])
    console.log(`[Auth] TC5654 iOS wrong current passcode: error "${error}"; New Passcode shown=${advanced}; screen: ${[...new Set(texts)].slice(0, 12).join(' | ')}`)
    if (advanced) throw new Error('TC5654: a wrong current passcode still opened New Passcode (iOS)')
    await browser.pause(1500)
    await this.enterPin(currentPin)
    await newPasscode.waitForDisplayed({ timeout: 20000, timeoutMsg: 'TC5654: the correct current passcode did not open New Passcode after the error (iOS)' })
    for (let i = 0; i < 3 && !(await this.changePasscodeItemIOS.isDisplayed().catch(() => false)); i++) {
      const back = $('//XCUIElementTypeNavigationBar//XCUIElementTypeButton[@name="BackButton" or @label="Settings" or @label="Back"]')
      if (!(await back.isExisting().catch(() => false))) break
      await back.click().catch(() => {})
      await browser.pause(1000)
    }
  }

  /**
   * Lead TC5654 (Android 2.28): Settings -> Change Passcode, one wrong current passcode shows the wrong-passcode error and
   * stays on the current-passcode step (no New Passcode). The correct passcode then opens New Passcode (which resets the
   * attempt counter); the flow is left with Back, the passcode is not changed.
   */
  async verifyWrongCurrentPasscodeOnChangeAndroid(currentPin: string) {
    await this.navigateToChangePasscodeViaSettings()
    await this.waitForPasscodeScreen()
    const wrong = currentPin.split('').map((d) => String((Number(d) + 1) % 10)).join('')
    await this.enterPin(wrong)
    let error = ''
    await browser.waitUntil(async () => {
      for (const el of this.passcodeErrorAndroidCandidates) {
        if (await el.isDisplayed().catch(() => false)) { error = String(await el.getText().catch(() => '') || 'shown'); return true }
      }
      return false
    }, { timeout: 30000, interval: 500, timeoutMsg: 'TC5654: no wrong-passcode error after a wrong current passcode (Android)' })
    const newPasscode = $('//*[@text="New Passcode" or @text="Enter New Passcode" or @text="Enter your new passcode" or @text="Create a new passcode" or @content-desc="New Passcode"]')
    const advanced = await newPasscode.isDisplayed().catch(() => false)
    const texts = [...String(await browser.getPageSource().catch(() => '')).matchAll(/ text="([^"]{2,90})"/g)].map((m) => m[1])
    console.log(`[Auth] TC5654 Android wrong current passcode: error "${error}"; New Passcode shown=${advanced}; screen: ${[...new Set(texts)].slice(0, 12).join(' | ')}`)
    if (advanced) throw new Error('TC5654: a wrong current passcode still opened New Passcode (Android)')
    await browser.pause(1500)
    await this.enterPin(currentPin)
    await newPasscode.waitForDisplayed({ timeout: 20000, timeoutMsg: 'TC5654: the correct current passcode did not open New Passcode after the error (Android)' })
    for (let i = 0; i < 3 && !(await this.changePasscodeItemAndroid.isDisplayed().catch(() => false)); i++) {
      await browser.back().catch(() => {})
      await browser.pause(1000)
    }
  }

  async verifyTooEasyNewPasscodeRejected(currentPin: string) {
    await this.openChangePasscodeFromSettings()
    await this.waitForPasscodeScreen()
    await this.enterPin(currentPin)
    const newPasscode = browser.isIOS
      ? $('-ios predicate string:label IN {"New Passcode", "Enter New Passcode", "Enter your new passcode", "Create a new passcode"} OR name == "New Passcode"')
      : $('//*[@text="New Passcode" or @text="Enter New Passcode" or @text="Enter your new passcode" or @text="Create a new passcode" or @content-desc="New Passcode"]')
    await newPasscode.waitForDisplayed({ timeout: 20000 })
    await this.enterPin('0000')
    await dismissTooEasyPasscodeWarning()
    await newPasscode.waitForDisplayed({ timeout: 10000 })
  }

  /**
   * Lead TC5330 (iOS 2.26, partial: the too-easy half): Change Passcode with the correct current passcode, then 0000 as
   * the new passcode is not accepted: the flow stays on New Passcode and never reaches the confirm step. The iOS
   * warning is a ~1 s alert that is not always caught, so the check is where the flow ends up. Left with Back; the
   * passcode is not changed.
   */
  async verifyTooEasyNewPasscodeNotAcceptedIOS(currentPin: string) {
    await this.navigateToChangePasscodeViaSettings()
    await this.waitForPasscodeScreen()
    await this.enterPin(currentPin)
    const newPasscode = $('-ios predicate string:label IN {"New Passcode", "Enter New Passcode", "Enter your new passcode", "Create a new passcode"} OR name == "New Passcode"')
    await newPasscode.waitForDisplayed({ timeout: 20000, timeoutMsg: 'TC5330: the current passcode did not open New Passcode (iOS)' })
    await browser.pause(1000)
    await this.enterPin('0000')
    let alertText = ''
    for (let i = 0; i < 8; i++) {
      alertText = String(await browser.getAlertText().catch(() => '') || '')
      if (alertText) { await browser.acceptAlert().catch(() => {}); break }
      await browser.pause(500)
    }
    await browser.pause(1500)
    const confirmStep = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label CONTAINS[c] "confirm" OR label CONTAINS[c] "re-enter" OR label CONTAINS[c] "repeat")')
    const onConfirm = await confirmStep.isDisplayed().catch(() => false)
    const stillNew = await newPasscode.isDisplayed().catch(() => false)
    const texts = [...String(await browser.getPageSource().catch(() => '')).matchAll(/<XCUIElementType(?:StaticText|TextView) [^>]*?label="([^"]{2,90})"/g)].map((m) => m[1])
    console.log(`[Auth] TC5330 iOS new passcode 0000: alert "${alertText}"; still on New Passcode=${stillNew}; confirm step=${onConfirm}; screen: ${[...new Set(texts)].slice(0, 10).join(' | ')}`)
    for (let i = 0; i < 3 && !(await this.changePasscodeItemIOS.isDisplayed().catch(() => false)); i++) {
      const back = $('//XCUIElementTypeNavigationBar//XCUIElementTypeButton[@name="BackButton" or @label="Settings" or @label="Back"]')
      if (!(await back.isExisting().catch(() => false))) break
      await back.click().catch(() => {})
      await browser.pause(1000)
    }
    if (onConfirm || !stillNew) throw new Error('TC5330: 0000 was accepted as the new passcode (the flow left New Passcode) (iOS)')
  }

  /**
   * Lead TC5324 (iOS 2.26, partial: checked on the Change Passcode "Create a new passcode" keypad, not inside Forgot
   * Passcode): the keypad delete key is hidden while no digit is entered, appears after the first digit, and removes
   * it (the key hides again). Left with Back; the passcode is not changed.
   */
  async verifyNewPasscodeDeleteKeyHiddenUntilDigitIOS(currentPin: string) {
    await this.navigateToChangePasscodeViaSettings()
    await this.waitForPasscodeScreen()
    await this.enterPin(currentPin)
    const newPasscode = $('-ios predicate string:label IN {"New Passcode", "Enter New Passcode", "Enter your new passcode", "Create a new passcode"} OR name == "New Passcode"')
    await newPasscode.waitForDisplayed({ timeout: 20000, timeoutMsg: 'TC5324: the current passcode did not open New Passcode (iOS)' })
    await browser.pause(1500)
    // Keypad keys other than the ten digits (loginKeyPad_<word>), with their visibility.
    const digitWords = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
    const extraKeys = async () => {
      const src = String(await browser.getPageSource().catch(() => ''))
      return [...src.matchAll(/<XCUIElementType(\w+) ([^>]*?)name="(loginKeyPad_[^"]+|[^"]*(?:[Dd]elete|[Bb]ackspace|[Ee]rase)[^"]*)"([^>]*)>/g)]
        .map((m) => ({ type: m[1], name: m[3], visible: /visible="true"/.test(m[2] + m[4]) }))
        .filter((k) => !digitWords.some((w) => k.name === `loginKeyPad_${w}`) && !/^loginKeyPad_\d$/.test(k.name))
    }
    const shown = (keys: { name: string, visible: boolean }[]) => keys.filter((k) => k.visible).map((k) => k.name)
    const before = await extraKeys()
    await this.tapKeypadDigit('7')
    await browser.pause(1200)
    const after = await extraKeys()
    console.log(`[Auth] TC5324 iOS keypad extra keys before a digit: ${JSON.stringify(before)}; after one digit: ${JSON.stringify(after)}`)
    const appeared = shown(after).filter((n) => !shown(before).includes(n))
    let cleared = false
    if (appeared.length) {
      const del = $(`-ios predicate string:name == "${appeared[0]}"`)
      await this.tapElementCenterIOS(del).catch(async () => { await del.click().catch(() => {}) })
      await browser.pause(1200)
      cleared = !shown(await extraKeys()).includes(appeared[0])
      console.log(`[Auth] TC5324 iOS tapped "${appeared[0]}": key hidden again=${cleared}`)
    }
    for (let i = 0; i < 3 && !(await this.changePasscodeItemIOS.isDisplayed().catch(() => false)); i++) {
      const back = $('//XCUIElementTypeNavigationBar//XCUIElementTypeButton[@name="BackButton" or @label="Settings" or @label="Back"]')
      if (!(await back.isExisting().catch(() => false))) break
      await back.click().catch(() => {})
      await browser.pause(1000)
    }
    if (!appeared.length) throw new Error('TC5324: no keypad key appeared after the first digit (delete key not found or shown from the start) (iOS)')
    if (!cleared) throw new Error(`TC5324: "${appeared[0]}" did not remove the digit and hide again (iOS)`)
  }

  async resendOtpAndVerifyCooldown() {
    await this.waitForOtpCountdownShown(10000)
    // The lock countdown after a recent code runs about two minutes.
    await this.waitForResendEnabled(180000)
    const resend = browser.isIOS ? this.otpResendBtnIOS : await this.firstExisting(this.otpResendBtnAndroidCandidates)
    if (!resend) throw new Error('Resend OTP button was not found after cooldown')
    await this.tap(resend, 10000)
    await this.waitForOtpCountdownShown(10000)
  }

  async enterCurrentAndNewPasscode(currentPin: string, newPin: string) {
    // Enter current passcode
    await this.waitForPasscodeScreen()
    await this.enterPin(currentPin)
    await browser.pause(500)

    // Enter new passcode (twice)
    await this.waitForPasscodeScreen(20000)
    await this.enterPin(newPin)
    await browser.pause(500)

    await this.waitForPasscodeScreen(20000)
    await this.enterPin(newPin)
  }

  async waitForPasscodeChangedSuccess(timeout = 15000) {
    await browser.waitUntil(
      async () => {
        const successText = browser.isIOS
          ? $('-ios predicate string:label CONTAINS "changed" OR label CONTAINS "updated" OR label CONTAINS "success"')
          : $('//*[contains(@text,"changed") or contains(@text,"Changed") or contains(@text,"updated") or contains(@text,"Updated") or contains(@text,"success") or contains(@text,"Success") or contains(@content-desc,"changed") or contains(@content-desc,"success")]')
        return successText.isDisplayed().catch(() => false)
      },
      { timeout, interval: 500, timeoutMsg: 'Passcode change success screen was not shown' },
    )
  }

  // ── Forgot passcode (before login) ──────────────────────────────────────

  private get forgotPasscodeAndroid() {
    return $('(//*[contains(@text,"Forgot") or contains(@text,"forgot") or contains(@text,"Reset") or contains(@content-desc,"Forgot") or contains(@content-desc,"forgot")])[1]')
  }

  private get forgotPasscodeIOS() {
    return $('~login_button_forgotPasscode')
  }

  async tapForgotPasscode() {
    const el = browser.isIOS ? this.forgotPasscodeIOS : this.forgotPasscodeAndroid
    await el.waitForExist({ timeout: 10000, timeoutMsg: '"Forgot passcode" link not found on passcode screen' })
    await this.tap(el)
  }

  async verifyForgotPasscodeOpensSecurityQuestions(phone: string) {
    await this.restartToLoginScreen()
    await this.navigateToPasscodeScreen(phone)
    await this.tapForgotPasscode()

    const resetTitle = browser.isIOS
      ? $('-ios predicate string:type == "XCUIElementTypeNavigationBar" AND label IN {"Reset Passcode", "Forgot Passcode"}')
      : $('//*[@text="Reset Passcode" or @text="Forgot Passcode" or contains(@resource-id,"resetPasscodeMobileNumber_screen")]')
    await resetTitle.waitForDisplayed({ timeout: 15000 })
    const resetMobile = browser.isIOS
      ? $('-ios predicate string:type == "XCUIElementTypeTextField" AND (name CONTAINS[c] "mobile" OR label CONTAINS[c] "mobile")')
      : $('(//android.widget.EditText[contains(@resource-id,"mobile") or contains(@resource-id,"phone")] | //*[contains(@resource-id,"mobileNumber")]//android.widget.EditText)[1]')
    await resetMobile.waitForDisplayed({ timeout: 10000 })
    await resetMobile.setValue(phone)
    const next = browser.isIOS
      ? $('-ios predicate string:type == "XCUIElementTypeButton" AND label IN {"Continue", "Next"}')
      : $('//*[@text="Continue" or @text="Next" or @content-desc="Continue"]')
    await this.tap(next, 10000)
    const question = browser.isIOS
      ? $('-ios predicate string:name CONTAINS[c] "securityQuestion" AND (type == "XCUIElementTypeTextField" OR type == "XCUIElementTypeStaticText")')
      : $('//*[contains(@resource-id,"securityQuestion") and (self::android.widget.EditText or self::android.widget.TextView)]')
    await question.waitForDisplayed({ timeout: 20000, timeoutMsg: 'TC3158: expected the registered account security question' })
  }

  /**
   * Lead TC5465: Settings shows "Version X.Y.Z (build)" and it matches the installed app (Android: dumpsys via
   * BrowserStack adbShell; iOS: mobile: listApps). Call from a Settings sub-screen or Settings itself. Read-only.
   */
  async verifySettingsVersionMatchesInstalled() {
    const versionText = browser.isIOS
      ? $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label BEGINSWITH "Version "')
      : $('//*[starts-with(@text,"Version ")]')
    if (!(await versionText.isExisting().catch(() => false))) await this.backFromTheme()
    await versionText.waitForExist({ timeout: 15000, timeoutMsg: 'TC5465: Settings shows no app version' })
    if (!(await versionText.isDisplayed().catch(() => false)) && browser.isIOS) {
      await browser.execute('mobile: scroll', { direction: 'down' }).catch(() => {})
    }
    const shown = String(browser.isIOS ? await versionText.getAttribute('label') : await versionText.getText()).trim()
    const m = shown.match(/^Version (\d+\.\d+(?:\.\d+)?)\s*\((\d+)\)$/)
    if (!m) throw new Error(`TC5465: unexpected version text "${shown}"`)
    let installedName = ''
    let installedCode = ''
    if (browser.isAndroid) {
      const caps = browser.capabilities as Record<string, unknown>
      const pkg = String(caps['appium:appPackage'] || caps.appPackage || 'com.moneybase.qa')
      const out = String(await browser.execute(`browserstack_executor: ${JSON.stringify({ action: 'adbShell', arguments: { command: `dumpsys package ${pkg}` } })}`).catch((e: unknown) => `ERR ${String(e).slice(0, 200)}`))
      installedName = (out.match(/versionName=(\S+)/) || [])[1] || ''
      installedCode = (out.match(/versionCode=(\d+)/) || [])[1] || ''
      if (!installedName) console.log(`[TC5465] dumpsys gave no versionName: ${out.slice(0, 300)}`)
    } else {
      const caps = browser.capabilities as Record<string, unknown>
      const bundleId = String(caps['appium:bundleId'] || caps.bundleId || process.env.BS_IOS_BUNDLE_ID || 'com.moneybase.quality')
      const apps = await browser.execute('mobile: listApps', {}).catch((e: unknown) => { console.log(`[TC5465] listApps failed: ${String(e).slice(0, 200)}`); return {} }) as Record<string, Record<string, unknown>>
      const info = apps[bundleId] || {}
      installedName = String(info.CFBundleShortVersionString || '')
      installedCode = String(info.CFBundleVersion || '')
    }
    console.log(`[TC5465] Settings "${shown}"; installed ${installedName || '?'} (${installedCode || '?'})`)
    if (!installedName) throw new Error('TC5465: could not read the installed app version to compare with Settings')
    if (m[1] !== installedName.replace(/-.*$/, '') || (installedCode && m[2] !== installedCode)) {
      throw new Error(`TC5465: Settings shows "${shown}" but the installed app is ${installedName} (${installedCode})`)
    }
  }

  /**
   * Lead TC5464 (iOS): Settings > Terms and Conditions opens the Moneybase documents page in Safari, and the social
   * icons leave the app for their page. Moneybase is brought back after each. Read-only.
   */
  async verifySettingsLinksOpenIOS() {
    if (!browser.isIOS) throw new Error('TC5464 check is iOS-only')
    const caps = browser.capabilities as Record<string, unknown>
    const app = String(caps['appium:bundleId'] || caps.bundleId || process.env.BS_IOS_BUNDLE_ID || 'com.moneybase.quality')
    await this.openSettings()
    const row = (label: string) => $(`-ios predicate string:label == "${label}" OR name == "${label}"`)
    const leavesApp = async (label: string, check?: () => Promise<boolean>) => {
      await row(label).waitForExist({ timeout: 15000, timeoutMsg: `TC5464: Settings has no "${label}"` })
      await this.tap(row(label), 10000)
      const left = await browser.waitUntil(async () => (await browser.queryAppState(app)) !== 4, { timeout: 15000, interval: 1000 })
        .then(() => true).catch(() => false)
      const ok = left && (check ? await check() : true)
      console.log(`[TC5464] ${label}: left the app=${left}, page ok=${ok}`)
      await browser.activateApp(app)
      await browser.pause(2500)
      if (!ok) throw new Error(`TC5464: "${label}" should open its page outside the app`)
    }
    await leavesApp('Terms and Conditions', async () => {
      if ((await browser.queryAppState('com.apple.mobilesafari')) !== 4) return false
      return $('-ios predicate string:label CONTAINS[c] "Terms" OR label CONTAINS[c] "Documents"').waitForExist({ timeout: 20000 })
        .then(() => true).catch(() => false)
    })
    await row('social linkedin').waitForExist({ timeout: 15000 }).catch(async () => this.openSettings())
    await leavesApp('social linkedin')
    await row('social facebook').waitForExist({ timeout: 15000 }).catch(async () => this.openSettings())
    await leavesApp('social facebook')
  }
}

export const authenticationPage = new AuthenticationPage()
