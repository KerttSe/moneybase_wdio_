import BasePage from './BasePage'
import { $, $$, browser } from '@wdio/globals'
import type { AuthData } from '../data/credentials'
import type { ChainablePromiseElement } from 'webdriverio'
import { markBrowserStackStep } from '../helpers/browserstack.helper'
import { waitForControlEnabled } from '../helpers/controlState.helper'
import { navTab } from '../helpers/navTab'
import OtpHelper from '../helpers/otp.helper'

export class LoginOtpRejectedError extends Error {
  // beforeOtp: the app showed the error right after the passcode, before any OTP was typed (a backend login error).
  constructor(message: string, beforeOtp = false) {
    super(beforeOtp ? `Login was rejected by app after passcode, before OTP: ${message}` : `Login OTP was rejected by app: ${message}`)
    this.name = 'LoginOtpRejectedError'
  }
}

class LoginDeviceSecurityError extends Error {
  constructor() {
    super('BrowserStack device is blocked by the app Device Security screen')
    this.name = 'LoginDeviceSecurityError'
  }
}

export class LoginPage extends BasePage {
  private readonly iosBundleId = 'com.moneybase.quality'

  private static readonly IDS = {
    welcomeSkip: 'welcomeToMoneybase_button_skip',
    welcomeSignIn: 'welcomeToMoneybase_button_signIn',
    welcomeLogIn: 'welcomeToMoneybase_button_logIn',
    registerScreen: 'register_screen',
  } as const

  private byId(name: string) {
    if (browser.isAndroid) {
      return $(`(//*[@resource-id="com.moneybase.qa:id/${name}"] | //*[contains(@resource-id,"${name}")] | //*[@content-desc="${name}"])[1]`)
    }
    // iOS: accessibility id
    return $(`~${name}`)
  }

  private text(text: string) {
    return $(`//*[@text="${text}" or @content-desc="${text}"]`)
  }

  private buttonByText(text: string) {
    return $(`//android.widget.TextView[@text="${text}"]/ancestor::android.view.View[@clickable="true"][1]`)
  }

  get welcomeSkipBtn() { return this.byId(LoginPage.IDS.welcomeSkip) }
  get welcomeSignInBtn() { return this.byId(LoginPage.IDS.welcomeSignIn) }
  get welcomeLogInBtn() {
    // Android 2.28 renamed the Welcome carousel's button to welcomeToMoneybase_button_signIn ("Sign In").
    if (browser.isAndroid) {
      return $(`(//*[contains(@resource-id,"${LoginPage.IDS.welcomeLogIn}")] | //*[@content-desc="${LoginPage.IDS.welcomeLogIn}"] | //*[contains(@resource-id,"${LoginPage.IDS.welcomeSignIn}")])[1]`)
    }
    return this.byId(LoginPage.IDS.welcomeLogIn)
  }
  get registerScreen() { return this.byId(LoginPage.IDS.registerScreen) }

  private async tapElementCenter(element: ChainablePromiseElement) {
    const location = await element.getLocation()
    const size = await element.getSize()
    const x = Math.round(location.x + size.width / 2)
    const y = Math.round(location.y + size.height / 2)

    await browser.performActions([
      {
        type: 'pointer',
        id: 'finger-login-welcome',
        parameters: { pointerType: 'touch' },
        actions: [
          { type: 'pointerMove', duration: 0, x, y },
          { type: 'pointerDown', button: 0 },
          { type: 'pause', duration: 100 },
          { type: 'pointerUp', button: 0 },
        ],
      },
    ])
    await browser.releaseActions().catch(() => {})
  }

  private async tapWelcomeEntryButton(element: ChainablePromiseElement) {
    const clicked = await element.click().then(() => true).catch(() => false)
    if (!clicked) {
      const stillTappable = await element.isDisplayed().catch(() => false)
        || await element.isExisting().catch(() => false)
      if (stillTappable) {
        await this.tapElementCenter(element).catch(() => {})
      }
      return
    }

    await browser.pause(350)
    if (await element.isDisplayed().catch(() => false)) {
      await this.tapElementCenter(element).catch(() => {})
    }
  }

  private async tapWelcomeEntryButtonIfShown() {
    await browser.switchContext('NATIVE_APP').catch(() => {})

    const signInBtn = this.welcomeSignInBtn
    if (await signInBtn.isDisplayed().catch(() => false)) {
      await this.tapWelcomeEntryButton(signInBtn)
      return true
    }

    const logInBtn = this.welcomeLogInBtn
    if (await logInBtn.isDisplayed().catch(() => false)) {
      await this.tapWelcomeEntryButton(logInBtn)
      return true
    }

    const skipBtn = this.welcomeSkipBtn
    if (await skipBtn.isDisplayed().catch(() => false)) {
      await this.tapWelcomeEntryButton(skipBtn)
      return true
    }

    return false
  }

  private async waitForWelcomeEntryTransition(timeout = 12000) {
    await browser.waitUntil(async () => {
      await browser.switchContext('NATIVE_APP').catch(() => {})

      const skipStillShown = await this.welcomeSkipBtn.isDisplayed().catch(() => false)
      const signInStillShown = await this.welcomeSignInBtn.isDisplayed().catch(() => false)
      const logInStillShown = await this.welcomeLogInBtn.isDisplayed().catch(() => false)
      const registerShown = await this.registerScreen.isDisplayed().catch(() => false)
      const homeShown = await this.isHomeLoaded()

      if (browser.isIOS) {
        const passcodeShown = await this.isIOSPasscodeScreenShown()
        const otpShown = await this.otpContainerIOS.isExisting().catch(() => false)
        return !skipStillShown && !signInStillShown && (registerShown || homeShown || passcodeShown || otpShown)
      }

      return !skipStillShown && !signInStillShown && !logInStillShown && (registerShown || homeShown)
    }, {
      timeout,
      interval: 500,
      timeoutMsg: 'Welcome entry button was tapped, but the next login/home screen did not appear',
    })
  }

  private async dismissAndroidBlockersOnce(alertTimeoutMs = 2500) {
    if (!browser.isAndroid) return

    await browser.switchContext('NATIVE_APP').catch(() => {})

    const permissionAllow = $('id=com.android.permissioncontroller:id/permission_allow_button')
    const permissionAllowLegacy = $('id=com.android.packageinstaller:id/permission_allow_button')
    const permissionAllowText = $('//*[contains(@text,"llow") or contains(@content-desc,"llow")]')

    const clickIfVisible = async (el: ChainablePromiseElement) => {
      const visible = await el.isDisplayed().catch(() => false)
      if (!visible) return false
      await el.click().catch(() => {})
      return true
    }

    // System permissions
    if (this.keepAndroidPermissionPrompts && await $('//*[contains(@resource-id,"com.android.permissioncontroller")]').isExisting().catch(() => false)) return
    if (await clickIfVisible(permissionAllow)) return
    if (await clickIfVisible(permissionAllowLegacy)) return
    if (await clickIfVisible(permissionAllowText)) return

    if (alertTimeoutMs > 0) {
      await this.dismissCommonAndroidAlert(alertTimeoutMs).catch(() => false)
    }
  }

  private async dismissPostOtpPopupAndroidOnce() {
    if (!browser.isAndroid) return

    await browser.switchContext('NATIVE_APP').catch(() => {})

    if (await this.dismissKnownAndroidBlockingPopups(2).catch(() => false)) return

    if (await this.tapBiometricSkipForNowIfVisibleAndroid()) return

    const googlePayClose = this.applePayProposalCloseBtn
    const closeShown = await googlePayClose.isDisplayed().catch(() => false)
    if (closeShown) {
      await googlePayClose.click().catch(() => {})
      await googlePayClose.waitForExist({ reverse: true, timeout: 7000 }).catch(() => {})

      await this.forceHomeViaBottomNavAndroid().catch(() => {})
    }

    await this.dismissAndroidBlockersOnce()
    await this.dismissKnownAndroidBlockingPopups(2).catch(() => false)
    await this.forceHomeViaBottomNavAndroid().catch(() => {})
  }

  private async forceHomeViaBottomNavAndroid() {
    if (!browser.isAndroid) return

    await browser.switchContext('NATIVE_APP').catch(() => {})

    const homeShown = await this.homeRoot.isDisplayed().catch(() => false)
    if (homeShown) return

    const cardsShown = await this.cardsRootAndroid.isDisplayed().catch(() => false)
    if (!cardsShown) return

    const homeTabShown = await this.homeTabAndroid.isDisplayed().catch(() => false)
    if (homeTabShown) {
      await this.tap(this.homeTabAndroid).catch(() => {})
    } else if (await this.homeTabAndroidA11y.isDisplayed().catch(() => false)) {
      await this.tap(this.homeTabAndroidA11y).catch(() => {})
    } else if (await this.homeTabAndroidXpath.isDisplayed().catch(() => false)) {
      await this.tap(this.homeTabAndroidXpath).catch(() => {})
    }

    await browser.pause(300)
  }

  private async isAndroidMainShellShown() {
    if (!browser.isAndroid) return false
    const activity = await browser.getCurrentActivity().catch(() => '')
    return /DashboardActivity/i.test(activity)
  }

  private async waitForLoginEntry(
    condition: () => Promise<boolean>,
    options: { timeout: number; interval: number; timeoutMsg: string },
  ) {
    const securityNotice = browser.isIOS
      ? $('//XCUIElementTypeStaticText[@label="Device Security"]')
      : $('//*[@text="Device Security" or @content-desc="Device Security"]')
    let blocked = false
    await browser.waitUntil(async () => {
      blocked = await securityNotice.isDisplayed().catch(() => false)
      return blocked || await condition()
    }, options).catch(async (error) => {
      // Name the screen we are stuck on, so an unknown interstitial is visible in the log.
      const src = String(await browser.getPageSource().catch(() => ''))
      const texts = [...new Set([...src.matchAll(/ (?:name|label|text|content-desc)="([^"]{1,80})"/g)].map((m) => m[1]))]
      console.log(`[LoginPage] Stuck before login entry; screen shows: ${texts.join(' | ').slice(0, 1200)}`)
      throw error
    })
    if (blocked) throw new LoginDeviceSecurityError()
  }

  async prepare() {
    if (browser.isIOS) {
      await this.dismissIOSAlerts()
    }

    // Initial welcome screen can expose either the legacy Skip button or the new Sign in entry point.
    if (await this.tapWelcomeEntryButtonIfShown() && browser.isIOS) {
      await this.waitForWelcomeEntryTransition().catch(() => {})
    }

    if (browser.isIOS) {
      await this.dismissIOSAlerts()
      await this.dismissIOSPermissionAlertsIfPresent().catch(() => {})
      let snapshotTaken = false
      await this.waitForLoginEntry(async () => {
        await this.dismissIOSAlerts()
        await this.dismissIOSPermissionAlertsIfPresent().catch(() => {})
        // A resumed session can open on the "Add your new card to Apple Wallet" proposal; close it first.
        if (await this.applePayProposalCloseBtn.isExisting().catch(() => false)) {
          await this.applePayProposalCloseBtn.click().catch(() => {})
          await browser.pause(1000)
        }
        // A resumed onboarding session can reopen Onfido's document picker; leave it.
        const onfido = $('-ios predicate string:name BEGINSWITH "Onfido."')
        if (await onfido.isExisting().catch(() => false)) {
          await $('-ios predicate string:type == "XCUIElementTypeButton" AND (name == "exit" OR label == "exit")').click().catch(() => {})
          await browser.pause(1000)
          return false
        }
        // A resumed session can open on "Mobile successfully verified." (left from a verified OTP); continue past it.
        const verified = $('-ios predicate string:label BEGINSWITH "Mobile successfully verified"')
        if (await verified.isExisting().catch(() => false)) {
          await $('~modal_button_primary').click().catch(() => {})
          await browser.pause(1000)
          return false
        }
        // An incomplete account (e.g. the Personal Details account TEC40001) resumes on a "Verify your identity"
        // KYC modal; identity verification is never automated, so close it.
        const verifyIdentity = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Verify your identity"')
        if (await verifyIdentity.isExisting().catch(() => false)) {
          await $('~modal_button_close').click().catch(() => {})
          await browser.pause(1000)
          return false
        }
        // The new iOS build can raise a system "Enter Password for “moneybase stg”" prompt on start;
        // never type a password, just cancel it.
        const passwordPrompt = $('-ios predicate string:label BEGINSWITH "Enter Password for"')
        if (await passwordPrompt.isExisting().catch(() => false)) {
          // It is a system alert outside the app tree; dismiss it through the alert API (= Cancel).
          await browser.dismissAlert().catch(async () => {
            await browser.execute('mobile: alert', { action: 'dismiss' }).catch(async () => {
              await $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Cancel"').click().catch(() => {})
            })
          })
          await browser.pause(800)
          return false
        }
        // dismiss leftover CNContactPickerViewController sheet from a previous BS session
        const shareAllBtn = $('-ios predicate string:label BEGINSWITH "Share All" OR name BEGINSWITH "Share All"')
        if (await shareAllBtn.isExisting().catch(() => false)) {
          await shareAllBtn.click().catch(async () => { await this.tap(shareAllBtn) })
          await browser.pause(500)
        }
        if (!snapshotTaken) {
          await this.debugSnapshot('prepare-ios-loop')
          snapshotTaken = true
        }
        // A real iPhone keeps the previous user ("Welcome back, enter your passcode"); log out to sign in fresh.
        if (await this.logOutRememberedIOSUserIfShown()) return false
        // The Face ID offer can also appear right after that logout, before the register screen.
        if (await this.skipIOSBiometricOfferIfShown()) return false
        // welcome entry may appear late on slow BrowserStack devices — retry inside the loop
        if (await this.tapWelcomeEntryButtonIfShown()) {
          await this.waitForWelcomeEntryTransition(10000).catch(() => {})
          return false
        }
        const registerShown = await this.registerScreen.isExisting().catch(() => false)
        const homeShown = await this.homeRoot.isExisting().catch(() => false)
        const passcodeShown = await this.isIOSPasscodeScreenShown()
        const otpShown = await this.otpContainerIOS.isExisting().catch(() => false)
        return registerShown || homeShown || passcodeShown || otpShown
      }, {
        timeout: 45000,
        interval: 500,
        timeoutMsg: 'Register screen, passcode screen, OTP screen, or Home did not appear',
      })
      return
    }

    // Android: wait for Register or Home, dismissing potential permission dialogs/alerts
    await browser.switchContext('NATIVE_APP').catch(() => {})
    let leavingStoredLogin = false

    await this.waitForLoginEntry(async () => {
      const registerShown = await this.registerScreen.isDisplayed().catch(() => false)
      const homeShown = await this.homeRoot.isDisplayed().catch(() => false)
      const mainShellShown = await this.isAndroidMainShellShown()

      if (registerShown || homeShown || mainShellShown) return true

      const logoutScreen = this.byId('logout_screen')
      if (await logoutScreen.isDisplayed()) {
        leavingStoredLogin = true
        await this.tapAndroidCenterPoint(this.byId('logout_button_continue'))
        return false
      }

      const logout = this.byId('login_button_logout')
      if (!leavingStoredLogin && await logout.isDisplayed()) {
        leavingStoredLogin = true
        await this.tapAndroidCenterPoint(logout)
        return false
      }

      // LoginActivity also hosts the welcome screen, so it cannot prove that Sign in worked.
      // Retry the visible entry action until the register screen actually appears.
      if (await this.tapWelcomeEntryButtonIfShown()) return false

      await this.dismissAndroidBlockersOnce(0)
      return false
    }, {
      timeout: 60000,
      interval: 800,
      timeoutMsg: 'Register screen or Home did not appear on Android',
    })
  }





  
/* ---------- COUNTRY ---------- */

// country code button:  (with byId)
get countryCodeBtn() { return this.byId('register_button_countryCode') }

//  Search trigger:
// iOS:  id (~countrySelection_search_tap)
// Android:  TextView  "Search"
get countrySearchTap() {
  if (browser.isAndroid) {
    return $('//*[@text="Search" or @content-desc="Search"]')
  }
  return this.byId('countrySelection_search_tap')
}

// Country item:
// iOS: ~country_item_Malta 
// Android:  "Malta"
countryItem(country: string) {
  if (browser.isAndroid) {
    return $(`//*[@text="${country}" or @content-desc="${country}"]`)
  }
  return this.byId(`country_item_${country}`)
}

//  Search input getter
private async getCountrySearchInput() {
  if (browser.isIOS) {
    let input = $('-ios class chain:**/XCUIElementTypeSearchField')
    if (!(await input.isDisplayed().catch(() => false))) {
      input = $('-ios class chain:**/XCUIElementTypeTextField')
    }
    return input
  }

  // Android: after taping on "Search" should be appear EditText
  // taking first EditText field on screen, because in this flow only one should be present. If in future there will be more EditText fields on this screen, we need to find more reliable locator for search input.
  return $('(//android.widget.EditText)[1]')
}

// Android “tank” input: if setValue failing — ADB fallback
private async typeAndroidFallback(value: string) {
  const safe = value.replace(/ /g, '%s')
  await browser.execute('mobile: shell', {
    command: 'input',
    args: ['text', safe],
  })
}

async selectCountry(country: string) {
  await browser.pause(250)
  await this.countryCodeBtn.waitForExist({ timeout: 10000 })
  await this.countryCodeBtn.click()

  // open search and type country name
  await this.countrySearchTap.waitForExist({ timeout: 20000 })
  await this.countrySearchTap.click()
  await browser.pause(250)

  const input = await this.getCountrySearchInput()

  // iOS: setvalue as usual but with extra checks and clear (бо іноді не кликається або не очищається)
  if (browser.isIOS) {
    await input.waitForExist({ timeout: 10000 })
    await input.click()
    try { await input.clearValue() } catch {}
    await input.setValue(country)
  } else {
    // Android: some times edittext can be stubborn and not appear, so we check if it's visible before interacting, otherwise fallback to ADB immediately
    const hasInput = await input.isDisplayed().catch(() => false)

    if (hasInput) {
      await input.click()
      try { await input.clearValue() } catch {}
      try {
        // addValue more reliable than setValue
        await input.addValue(country)
      } catch {
        await this.typeAndroidFallback(country)
      }
    } else {
      // if input never appears, fallback to ADB immediately
      await this.typeAndroidFallback(country)
    }
  }

  // pick country from results
  const item = this.countryItem(country)
  await item.waitForExist({ timeout: 20000 })
  await item.click()
}




// Country-code picker (signed-out mobile entry): read-only helpers for the picker cases.
async countryCodeText(): Promise<string> {
  // Android 2.28: the code is the Spinner's own text ("🇩🇪  +49"); it has no child TextView.
  if (browser.isAndroid) {
    const own = String(await $('//*[contains(@resource-id,"register_button_countryCode")]').getText().catch(() => '')).trim()
    if (own) return own.replace(/\s+/g, '')
  }
  const xp = browser.isIOS
    ? '//*[@name="register_button_countryCode"]//XCUIElementTypeStaticText'
    : '//*[contains(@resource-id,"register_button_countryCode")]//android.widget.TextView'
  const els = await $$(xp)
  const parts: string[] = []
  for (const el of els) parts.push(String(await el.getText().catch(() => '')).trim())
  return parts.filter(Boolean).join('').replace(/\s+/g, '')
}

async openCountryPicker() {
  await this.countryCodeBtn.waitForExist({ timeout: 20000 })
  await this.countryCodeBtn.click()
  await this.countrySearchTap.waitForExist({ timeout: 20000 })
}

async isCountryPickerOpen(): Promise<boolean> {
  if (browser.isAndroid) return $('//*[contains(@resource-id,"countryPicker_input_search")]').isExisting().catch(() => false)
  return this.countrySearchTap.isDisplayed().catch(() => false)
}

async searchCountryPicker(query: string) {
  await this.countrySearchTap.click()
  await browser.pause(250)
  const input = await this.getCountrySearchInput()
  if (browser.isIOS) {
    await input.waitForExist({ timeout: 10000 })
    await input.click()
    try { await input.clearValue() } catch {}
    await input.setValue(query)
  } else if (await input.isDisplayed().catch(() => false)) {
    await input.click()
    try { await input.clearValue() } catch {}
    try { await input.addValue(query) } catch { await this.typeAndroidFallback(query) }
  } else {
    await this.typeAndroidFallback(query)
  }
  await browser.pause(1500)
}

// Names of the countries the picker currently lists.
async countryPickerResults(): Promise<string[]> {
  const out: string[] = []
  if (browser.isIOS) {
    const els = await $$('-ios predicate string:name BEGINSWITH "country_item_"')
    for (const el of els) out.push(String(await el.getAttribute('name').catch(() => '')).replace('country_item_', ''))
  } else {
    const els = await $$('//*[contains(@resource-id,"country_item_")]')
    for (const el of els) out.push(String(await el.getAttribute('resource-id').catch(() => '')).split('country_item_').pop() || '')
  }
  return out.filter(Boolean)
}

async countryPickerShows(country: string, dialCode: string): Promise<boolean> {
  const item = this.countryItem(country)
  if (!(await item.waitForExist({ timeout: 10000 }).then(() => true).catch(() => false))) return false
  const code = browser.isIOS
    ? $(`-ios predicate string:type == "XCUIElementTypeStaticText" AND label IN {"+ ${dialCode}", "+${dialCode}"}`)
    : $(`//*[@text="+ ${dialCode}" or @text="+${dialCode}" or @content-desc="+ ${dialCode}" or @content-desc="+${dialCode}"]`)
  return code.isExisting().catch(() => false)
}

async closeCountryPicker() {
  const close = browser.isIOS
    ? $('-ios predicate string:type == "XCUIElementTypeButton" AND name == "close"')
    : $('//*[@content-desc="close" or @content-desc="Close" or @content-desc="Navigate up" or @content-desc="Back"]')
  if (await close.isExisting().catch(() => false)) await close.click()
  // Android: the first Back only hides the keyboard; the picker's close button has no label.
  for (let i = 0; browser.isAndroid && i < 3 && (await this.isCountryPickerOpen()); i++) {
    await browser.back()
    await browser.pause(1000)
  }
  await browser.pause(1000)
}

/* ---------- MOBILE ---------- */

get mobileInput() {
  if (browser.isAndroid) {
    return $('(//*[@resource-id="com.moneybase.qa:id/register_input_mobileNumber"] | //*[contains(@resource-id,"register_input_mobileNumber")])[1]')
  }
  return $('~register_input_mobileNumber')
}

get continueBtn() {
  if (browser.isAndroid) {
    return $('(//*[@resource-id="com.moneybase.qa:id/register_button_continue"] | //*[contains(@resource-id,"register_button_continue")])[1]')
  }
  return $('~register_button_continue')
}

async enterMobile(phone: string) {
  await this.type(this.mobileInput, phone, 20000)
}

async clearMobile() {
  await this.mobileInput.waitForExist({ timeout: 10000 })
  await this.mobileInput.clearValue()
}

async verifyMobileContinueEnabled(enabled: boolean) {
  await this.mobileInput.waitForExist({ timeout: 10000 })
  if (browser.isIOS && !enabled && await this.continueBtn.isEnabled().catch(() => false)) {
    // App 2.26 (SwiftUI) reports Continue as enabled even when it is blocked; check that a tap does not leave
    // the mobile number screen instead.
    await this.continueBtn.click()
    await browser.pause(3000)
    const error = $('-ios predicate string:type == "XCUIElementTypeButton" AND label IN {"OK", "Ok", "Close", "Dismiss"}')
    if (await error.isExisting().catch(() => false)) await error.click().catch(() => {})
    const left = await $('~moneybase.AuthenticationLoginView').isExisting().catch(() => false)
      || await $('-ios predicate string:name CONTAINS[c] "otp"').isExisting().catch(() => false)
    if (left || !await this.mobileInput.isExisting().catch(() => false)) {
      throw new Error('Mobile number Continue must be disabled: tapping it left the mobile number screen')
    }
    return
  }
  await waitForControlEnabled(this.continueBtn, enabled, 'Mobile number Continue')
}

async continue() {
  await this.tap(this.continueBtn, 20000)
}

/** TC3176 on iOS 2.26: Continue is tappable; tapping it with "1111 1111" keeps the mobile number screen (no OTP/passcode). */
async verifyInvalidMobileFormatStaysIOS(invalid = '11111111') {
  await this.clearMobile()
  await this.enterMobile(invalid)
  await browser.execute('mobile: hideKeyboard', { keys: ['Done', 'done', 'Return', 'return'] }).catch(() => {})
  await this.continueBtn.click().catch(() => {})
  await browser.pause(4000)
  const next = $('-ios predicate string:name BEGINSWITH "loginKeyPad_" OR name CONTAINS[c] "otp" OR name CONTAINS[c] "mobileVerification" OR label == "Please enter your passcode"')
  if (await next.isExisting().catch(() => false)) throw new Error(`TC3176: the impossible number "${invalid}" moved on to the OTP/passcode step (iOS)`)
  const ok = $('-ios predicate string:type == "XCUIElementTypeButton" AND label IN {"OK", "Ok", "Close", "Dismiss"}')
  if (await ok.isExisting().catch(() => false)) await ok.click().catch(() => {})
  await this.mobileInput.waitForDisplayed({ timeout: 10000, timeoutMsg: `TC3176: the mobile number screen closed after Continue with "${invalid}" (iOS)` })
  const labels = [...String(await browser.getPageSource()).matchAll(/label="([^"]{2,90})"/g)].map((x) => x[1])
  console.log(`[TC3176] iOS after Continue: ${labels.slice(0, 15).join(' | ')}`)
  await this.clearMobile()
}

/**
 * TC3176 (Android 2.28): a number of full length but impossible format (Malta "1111 1111") does not navigate. Android
 * checks the format on the device: Continue stays disabled (a tap leaves the screen as it is, no OTP or passcode
 * step), and correcting the number to a valid Malta mobile format enables Continue again. Continue is never tapped
 * with the valid number.
 */
async verifyInvalidMobileFormatStaysAndroid(invalid = '11111111', corrected = '99123456') {
  await this.clearMobile()
  await this.enterMobile(invalid)
  await browser.hideKeyboard().catch(() => {})
  await browser.pause(1000)
  if (await this.continueBtn.isEnabled().catch(() => false)) throw new Error(`TC3176: Continue is enabled for the impossible number "${invalid}"`)
  await this.continueBtn.click().catch(() => {})
  await browser.pause(3000)
  const next = $('//*[contains(@resource-id,"otp") or contains(@resource-id,"mobileVerification") or contains(@resource-id,"pin_screen") or contains(@resource-id,"loginKeyPad") or contains(@resource-id,"passcode")]')
  if (await next.isExisting().catch(() => false)) throw new Error(`TC3176: the impossible number "${invalid}" moved on to the OTP/passcode step`)
  await this.mobileInput.waitForDisplayed({ timeout: 10000, timeoutMsg: `TC3176: the mobile number screen closed after tapping Continue with "${invalid}"` })
  await this.clearMobile()
  await this.enterMobile(corrected)
  await browser.hideKeyboard().catch(() => {})
  await browser.waitUntil(async () => this.continueBtn.isEnabled().catch(() => false), {
    timeout: 10000, timeoutMsg: `TC3176: Continue did not become available after correcting the number to "${corrected}"`,
  })
  await this.clearMobile()
}



 /* ---------- PIN ---------- */

// iOS anchor
get authLoginNavBar() {
  return $('~moneybase.AuthenticationLoginView');
}

// Android anchor
get androidAuthLoginRoot() {
  return $('(//*[@resource-id="com.moneybase.qa:id/action_bar_root"] | //*[@content-desc="action_bar_root"])[1]')
}

/* ===== iOS ===== */
private iosKeypadContainerByDigit(d: string) {
  return $(`-ios predicate string:type == "XCUIElementTypeOther" AND name == "loginKeyPad_${d}"`);
}

private async tapDigitIOS(d: string) {
  const label = $(`~${d}`);
  if (await label.isExisting()) {
    await label.click();
    return;
  }
  const container = this.iosKeypadContainerByDigit(d);
  await container.waitForExist({ timeout: 5000 });
  await container.click();
}

  private async isIOSPasscodeScreenShown() {
    if (!browser.isIOS) return false
    return this.iosKeypadContainerByDigit('1').waitForExist({ timeout: 3000 }).catch(() => false)
  }

/* ===== Aos ===== */
private androidKeypadDigit(d: string) {
  return $(`(//*[@resource-id="com.moneybase.qa:id/keypad_text_${d}"] | //*[@content-desc="keypad_text_${d}"])[1]`)
}

  private async tapDigitAndroid(d: string) {
    const el = this.androidKeypadDigit(d);
    await el.waitForExist({ timeout: 5000 });
    const loc = await el.getLocation()
    const size = await el.getSize()
    await this.tapAndroidCoordinates(loc.x + size.width / 2, loc.y + size.height / 2)
    await browser.pause(120)
  }

  private async isAndroidPasscodeScreenShown() {
    if (!browser.isAndroid) return false
    return this.androidKeypadDigit('1').waitForExist({ timeout: 3000 }).catch(() => false)
  }

  private async waitForAndroidLoginNextStepAfterMobile(timeout = 45000) {
    if (!browser.isAndroid) return

    await this.waitForLoginOutcome(async () => {
      await browser.switchContext('NATIVE_APP').catch(() => {})
      const androidOtpError = await this.getAndroidOtpErrorText()
      if (androidOtpError) return true

      const otpShown = await this.otpContainerAndroid.isExisting().catch(() => false)
      const continueShown = await this.postOtpContinueBtn.isExisting().catch(() => false)
      const homeShown = await this.homeRoot.isExisting().catch(() => false)
      const passcodeShown = await this.isAndroidPasscodeScreenShown()
      const mainShellShown = await this.isAndroidMainShellShown()
      if (otpShown || continueShown || homeShown || passcodeShown || mainShellShown) return true

      await this.dismissAndroidBlockersOnce(0)
      return false
    }, {
      timeout,
      interval: 500,
      timeoutMsg: 'After mobile Continue: Android login next step did not appear',
    })

    await this.throwAndroidOtpErrorIfPresent()
  }

/* ===== Shared ===== */
private async tapDigit(d: string) {
  if (browser.isIOS) return this.tapDigitIOS(d);
  if (browser.isAndroid) return this.tapDigitAndroid(d);
  throw new Error('Unsupported platform for PIN entry');
}

  async enterPin(pin: string) {
  //  platform-specific anchor + readiness
  if (browser.isIOS) {
    // On login flow the nav bar is "moneybase.AuthenticationLoginView";
    // on onboarding it is "Account Creation" — use loginNewMobile_screen as fallback anchor.
    await browser.waitUntil(
      async () =>
        (await this.authLoginNavBar.isExisting().catch(() => false)) ||
        (await $('~loginNewMobile_screen').isExisting().catch(() => false)),
      { timeout: 50000, interval: 500, timeoutMsg: 'iOS PIN screen (authLoginNavBar or loginNewMobile_screen) did not appear' }
    )
    await $(`~${pin[0]}`).waitForExist({ timeout: 50000 });
  }

  if (browser.isAndroid) {
    await this.androidAuthLoginRoot.waitForExist({ timeout: 50000 });
    await this.androidKeypadDigit(pin[0]).waitForExist({ timeout: 30000 });
  }

	  for (const d of pin) {
	    await this.tapDigit(d);
	  }
	}

  private async enterAndroidPinWithRetryIfStillOnPasscode(pin: string) {
    await this.enterPin(pin)

    // use isExisting (instant, no internal timeout) so the outer waitUntil actually polls
    const movedOffPasscode = await browser.waitUntil(async () => {
      return !(await this.androidKeypadDigit('1').isExisting().catch(() => false))
    }, { timeout: Number(process.env.ANDROID_PASSCODE_TRANSITION_TIMEOUT_MS || 12000), interval: 300 }).catch(() => false)

    if (movedOffPasscode) return

    // still on passcode — verify keypad is actually present before retrying
    if (!(await this.isAndroidPasscodeScreenShown())) return

    for (const d of pin) {
      await this.tapDigitAndroid(d)
    }
  }





/* ---------- OTP ---------- */

/* ===== iOS ===== */
get otpContainerIOS() {
  return $(`-ios predicate string:name == "otp_input"`);
}

get otpFieldIOS() {
  return this.otpContainerIOS.$('XCUIElementTypeTextField');
}

get otpFirstSlotIOS() {
  // The new iOS build can render one OTP_input_field instead of six OTP_entry_* slots.
  return $('(//XCUIElementTypeTextField[@name="OTP_input_field"] | //XCUIElementTypeTextField[starts-with(@name, "OTP_entry_")])[1]')
}

get otpLastSlotIOS() {
  return $('(//XCUIElementTypeTextField[@name="OTP_entry_5"] | //XCUIElementTypeTextField[@name="OTP_input_field"])[1]')
}

get otpIncorrectCodeIOS() {
  return $('//XCUIElementTypeStaticText[contains(@name, "Entered code is incorrect") or contains(@label, "Entered code is incorrect")]')
}

/* ===== Android ===== */
get otpContainerAndroid() {
  return this.byId('composeViewRegisterMobile')
}

get otpFieldAndroid() {
  return this.byId('otp_input')
}

get otpErrorAndroid() {
  return this.byId('tvMobileVerificationError')
}

private get otpErrorTextAndroid() {
  return $('//*[contains(@text,"too many") or contains(@text,"locked") or contains(@text,"incorrect") or contains(@text,"invalid") or contains(@text,"try again") or contains(@content-desc,"too many") or contains(@content-desc,"locked") or contains(@content-desc,"incorrect") or contains(@content-desc,"invalid") or contains(@content-desc,"try again")]')
}

private async getAndroidOtpErrorText() {
  if (!browser.isAndroid) return ''

  const candidates = [this.otpErrorAndroid, this.otpErrorTextAndroid]
  for (const candidate of candidates) {
    if (!candidate || typeof candidate.isDisplayed !== 'function') continue

    const shown = await candidate.isDisplayed().catch(() => false)
    if (!shown) continue

    const text = String(await candidate.getText().catch(() => '')).trim()
    if (text) return text
  }

  return ''
}

private async throwAndroidOtpErrorIfPresent(prefix = 'Login OTP was rejected by app', beforeOtp = false) {
  if (!browser.isAndroid) return

  const errorText = await this.getAndroidOtpErrorText()
  if (!errorText) return

  if (prefix === 'Login OTP was rejected by app') throw new LoginOtpRejectedError(errorText, beforeOtp)
  throw new Error(`${prefix}: ${errorText}`)
}

private get otpRejectionAlertIOS() {
  return $('//XCUIElementTypeAlert//XCUIElementTypeStaticText[contains(@name,"Please try again") or contains(@label,"Please try again")]')
}

private async getLoginOtpErrorText() {
  if (browser.isAndroid) return this.getAndroidOtpErrorText()
  if (browser.isIOS) {
    for (const candidate of [this.otpIncorrectCodeIOS, this.otpRejectionAlertIOS]) {
      if (!await candidate.isDisplayed().catch(() => false)) continue
      const text = String(await candidate.getText()).trim()
      if (text) return text
    }
  }
  return ''
}

private async throwLoginOtpErrorIfPresent() {
  const message = await this.getLoginOtpErrorText()
  if (message) throw new LoginOtpRejectedError(message)
}

private async waitForLoginOutcome(
  condition: () => Promise<boolean>,
  options: { timeout: number; interval?: number; timeoutMsg?: string; beforeOtp?: boolean },
) {
  const { beforeOtp = false, ...waitOptions } = options
  let rejection: LoginOtpRejectedError | undefined
  await browser.waitUntil(async () => {
    const message = await this.getLoginOtpErrorText()
    if (message) {
      rejection = new LoginOtpRejectedError(message, beforeOtp)
      // WDIO retries exceptions thrown inside waitUntil until its timeout.
      // Resolve polling first, then throw outside it to fail immediately.
      return true
    }
    return condition()
  }, waitOptions)
  if (rejection) throw rejection
  await this.throwLoginOtpErrorIfPresent()
}

/* ===== Shared ===== */
private normalizeOtp(code: string): string {
  const otp = code.replace(/\D/g, '').slice(0, 6);
  if (otp.length !== 6) throw new Error(`Invalid OTP: ${code}`);
  return otp;
}

/**
 * Android 2.28: the login request after the passcode sometimes answers with a generic "Something went wrong"
 * dialog (OK / Chat with us) while staging is up — the next login on the same account works. This happens before
 * the OTP step, so no OTP attempt is spent: tap OK and enter the passcode once more. A second error is left to fail.
 */
private async recoverAndroidLoginServerErrorOnce(auth: AuthData) {
  if (!browser.isAndroid) return
  const dialog = $('//*[@text="Something went wrong" or @content-desc="Something went wrong"]')
  const outcome = await browser.waitUntil(async () => {
    if (await this.otpContainerAndroid.isExisting().catch(() => false)) return 'otp'
    if (await this.homeRoot.isExisting().catch(() => false)) return 'home'
    if (await dialog.isExisting().catch(() => false)) return 'error'
    return false
  }, { timeout: 40000, interval: 500 }).catch(() => 'none')
  if (outcome !== 'error') return
  console.warn('[LoginPage] Android login answered "Something went wrong" after the passcode; tapping OK and entering the passcode once more')
  await this.tap($('//*[@text="OK" or @content-desc="OK"]')).catch(() => {})
  await dialog.waitForExist({ reverse: true, timeout: 10000 }).catch(() => {})
  await this.enterPin(auth.pin)
}

async waitForOtpScreen() {
  if (browser.isIOS) {
    await this.waitForLoginOutcome(
      async () => this.otpContainerIOS.isExisting().catch(() => false),
      { timeout: 40000, interval: 500, timeoutMsg: 'OTP screen did not appear on iOS' },
    )
    return;
  }

  if (browser.isAndroid) {
    await this.waitForLoginOutcome(async () => {
      const androidOtpError = await this.getAndroidOtpErrorText()
      if (androidOtpError) return true

      const otpShown = await this.otpContainerAndroid.isExisting().catch(() => false)
      const continueShown = await this.postOtpContinueBtn.isExisting().catch(() => false)
      const popupShown = await this.applePayProposalCloseBtn.isExisting().catch(() => false)
      const homeShown = await this.homeRoot.isExisting().catch(() => false)
      const mainShellShown = await this.isAndroidMainShellShown()
      const otpScreenByText = await $('//*[contains(@text,"Mobile verification") or contains(@text,"Verify your phone") or contains(@content-desc,"mobileVerification")]').isExisting().catch(() => false)

      if (otpShown || continueShown || popupShown || homeShown || mainShellShown || otpScreenByText) return true

      await this.dismissAndroidBlockersOnce(0)
      return false
    }, {
      timeout: 40000,
      interval: 500,
      timeoutMsg: 'OTP or post-OTP screen did not appear on Android',
    })

    await this.throwAndroidOtpErrorIfPresent()
    return;
  }

  throw new Error('Unsupported platform in waitForOtpScreen');
}

/** How many times a login in this session was asked for the SMS code. */
smsCodesAsked = 0

async enterOtp(code: string = '123456') {
  const otp = this.normalizeOtp(code);

  await this.waitForOtpScreen();
  this.smsCodesAsked += 1

  if (browser.isIOS) {
    const field = this.otpFirstSlotIOS;
    await this.waitForLoginOutcome(
      async () => field.isExisting().catch(() => false),
      { timeout: 40000, interval: 500, timeoutMsg: 'OTP input did not appear on iOS' },
    )
    await field.click();
    await field.clearValue().catch(() => {});
    await field.addValue(otp);

    const filled = await this
      .waitForLoginOutcome(
        async () => {
          const value = await this.otpLastSlotIOS.getAttribute('value').catch(() => '')
          return /\d/.test(String(value || ''))
        },
        { timeout: 3000, interval: 200 }
      )
      .then(() => true)
      .catch(error => {
        if (error instanceof LoginOtpRejectedError) throw error
        return false
      })

    if (!filled) {
      await field.click();
      await field.clearValue().catch(() => {});
      for (const digit of otp) {
        await field.addValue(digit);
      }
    }
    await this.throwLoginOtpErrorIfPresent()
    return;
  }

  if (browser.isAndroid) {
    const field = this.otpFieldAndroid; 
    const hasField = await this.waitForLoginOutcome(
      async () => field.isExisting().catch(() => false),
      { timeout: 8000, interval: 500, timeoutMsg: 'OTP input did not appear on Android' },
    ).then(() => true).catch(error => {
      if (error instanceof LoginOtpRejectedError) throw error
      return false
    })
    await this.throwAndroidOtpErrorIfPresent()
    if (!hasField) return
    await field.click();
    await field.clearValue().catch(() => {})
    await this.pasteOtpAndroid(field, otp)
    await this.throwLoginOtpErrorIfPresent()
    return;
  }

  throw new Error('Unsupported platform in enterOtp');
}

/* ---------- POST-OTP / FIRST LOGIN UI ---------- */
  get postOtpContinueBtn() {
    // Android — automation id
    if (browser.isAndroid) {
      return this.byId('verificationSuccess_button_continue')

  }

  // iOS — id (~Continue)
  return $('~Continue')
  }

  get verificationSuccessScreen() {
	    if (browser.isAndroid) {
      return $('(//*[contains(@resource-id,"verificationSuccess_screen")] | //*[@text="Mobile successfully verified."] | //*[@content-desc="Mobile successfully verified."])[1]')
    }
	    return $('-ios predicate string:name == "verificationSuccess_screen" OR label CONTAINS[c] "success" OR name CONTAINS[c] "success" OR value CONTAINS[c] "success" OR label CONTAINS[c] "verified" OR name CONTAINS[c] "verified" OR value CONTAINS[c] "verified"')
	  }

  private get postOtpContinueBtnAndroidFallback() {
    return $('(//*[@text="Continue" or @content-desc="Continue"])[last()]')
  }

	  private get postOtpContinueBtnIOSFallback() {
	    return $('-ios predicate string:(type == "XCUIElementTypeButton" OR type == "XCUIElementTypeStaticText") AND (name == "Continue" OR label == "Continue" OR value == "Continue")')
	  }

	  private async tapPostOtpContinueIfVisibleAndroid() {
	    if (!browser.isAndroid) return false

    await browser.switchContext('NATIVE_APP').catch(() => {})

    const primaryContinueShown = await this.postOtpContinueBtn.isDisplayed().catch(() => false)
    const fallbackContinueShown = await this.postOtpContinueBtnAndroidFallback.isDisplayed().catch(() => false)
    const successShown = await this.verificationSuccessScreen.isDisplayed().catch(() => false)
    if (!primaryContinueShown && !fallbackContinueShown && !successShown) return false

    if (primaryContinueShown || fallbackContinueShown) {
      const continueButton = primaryContinueShown
        ? this.postOtpContinueBtn
        : this.postOtpContinueBtnAndroidFallback
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const loc = await continueButton.getLocation().catch(() => null)
        const size = await continueButton.getSize().catch(() => null)
        if (loc && size) {
          await this.tapAndroidCoordinates(loc.x + size.width / 2, loc.y + size.height / 2)
        } else {
          await continueButton.click().catch(() => {})
        }

        await browser.pause(700)
        const dismissed = !(await this.verificationSuccessScreen.isDisplayed().catch(() => false))
          || await this.isAndroidMainShellShown()
        if (dismissed) break
      }
    } else {
      await this.tapAndroidCoordinates(540, 2266)
    }

		    await browser.waitUntil(
		      async () =>
		        !(await this.verificationSuccessScreen.isDisplayed().catch(() => false)) ||
		        (await this.homeRoot.isDisplayed().catch(() => false)) ||
		        (await this.homeRoot.isExisting().catch(() => false)) ||
		        (await this.isAndroidMainShellShown()),
		      { timeout: 4000, interval: 400, timeoutMsg: 'Android verification success screen did not dismiss after Continue' },
		    ).catch(() => {})
		    return true
		  }

  private get verificationContinueIOS() {
    return $('//XCUIElementTypeOther[@name="modal_button_primary"][.//XCUIElementTypeStaticText[@label="Continue"]]')
  }

  private async isVerificationModalPresentIOS() {
    return browser.isIOS
      && await $('~Mobile successfully verified.').isExisting()
      && await this.verificationContinueIOS.isExisting()
  }

	  private async tapPostOtpContinueIfVisibleIOS() {
	    if (!browser.isIOS) return false

	    await this.dismissIOSAlerts()
	    await this.dismissIOSPermissionAlertsIfPresent().catch(() => false)

    if (await this.isVerificationModalPresentIOS()) {
      const button = this.verificationContinueIOS
      const loc = await button.getLocation()
      const size = await button.getSize()
      await this.tapIOSCoordinates(loc.x + size.width / 2, loc.y + size.height / 2)
      await browser.pause(800)
      return true
    }

	    const primaryContinueShown = await this.postOtpContinueBtn.isDisplayed().catch(() => false)
	    const fallbackContinueShown = await this.postOtpContinueBtnIOSFallback.isDisplayed().catch(() => false)
	    const successShown = await this.verificationSuccessScreen.isDisplayed().catch(() => false)
	    if (!primaryContinueShown && !fallbackContinueShown && !successShown) return false

	    const continueButton = primaryContinueShown ? this.postOtpContinueBtn : this.postOtpContinueBtnIOSFallback
	    if (primaryContinueShown || fallbackContinueShown) {
	      await continueButton.click().catch(async () => {
	        const loc = await continueButton.getLocation()
	        const size = await continueButton.getSize()
	        await this.tapIOSCoordinates(loc.x + size.width / 2, loc.y + size.height / 2)
	      })
	    } else {
	      const size = await browser.getWindowSize()
	      await this.tapIOSCoordinates(size.width / 2, size.height * 0.92)
	    }

	    await browser.pause(800)
	    return true
	  }

  private get biometricSkipForNowAndroid() {
    return this.buttonByText('Skip for now')
  }

  private async tapBiometricSkipForNowIfVisibleAndroid() {
    if (!browser.isAndroid) return false

    const skipShown = await this.biometricSkipForNowAndroid.isDisplayed().catch(() => false)
    if (!skipShown) return false
    this.androidBiometricOffersSeen++
    if (this.onAndroidBiometricOffer) {
      const handle = this.onAndroidBiometricOffer
      this.onAndroidBiometricOffer = undefined
      await handle()
      return true
    }

    await this.biometricSkipForNowAndroid.click().catch(async () => {
      const loc = await this.biometricSkipForNowAndroid.getLocation()
      const size = await this.biometricSkipForNowAndroid.getSize()
      await this.tapAndroidCoordinates(loc.x + size.width / 2, loc.y + size.height / 2)
    })
    await this.biometricSkipForNowAndroid.waitForExist({ reverse: true, timeout: 10000 }).catch(() => {})
    await browser.pause(500)
    return true
  }

	  private async tapAndroidCoordinates(x: number, y: number) {
    await browser.performActions([
      {
        type: 'pointer',
        id: 'finger-login-android-tap',
        parameters: { pointerType: 'touch' },
        actions: [
          { type: 'pointerMove', duration: 0, x: Math.round(x), y: Math.round(y) },
          { type: 'pointerDown', button: 0 },
          { type: 'pause', duration: 80 },
          { type: 'pointerUp', button: 0 },
        ],
      },
    ])
	    await browser.releaseActions().catch(() => {})
	  }

	  private async tapIOSCoordinates(x: number, y: number) {
	    await browser.performActions([
	      {
	        type: 'pointer',
	        id: 'finger-login-ios-tap',
	        parameters: { pointerType: 'touch' },
	        actions: [
	          { type: 'pointerMove', duration: 0, x: Math.round(x), y: Math.round(y) },
	          { type: 'pointerDown', button: 0 },
	          { type: 'pause', duration: 80 },
	          { type: 'pointerUp', button: 0 },
	        ],
	      },
	    ])
	    await browser.releaseActions().catch(() => {})
	  }

get applePayProposalCloseBtn() {
  if (browser.isAndroid) {
    return $('(//*[@resource-id="com.moneybase.qa:id/googlepayProposal_button_close"] | //*[contains(@resource-id,"googlepayProposal_button_close")])[1]')}
  return $('~applePayProposal_button_close')
}

private async dismissIOSHomeTipIfVisible() {
  await browser.switchContext('NATIVE_APP').catch(() => {})
  return this.dismissIOSMoreMenuTipIfPresent()
}

private async isHomeLoaded() {
  if (browser.isAndroid) {
    const activity = await browser.getCurrentActivity().catch(() => '')
    if (/DashboardActivity/i.test(activity)) {
      const passcodeOnTop = await this.androidKeypadDigit('1').isExisting().catch(() => false)
      return !passcodeOnTop
    }

    return false
  }

  if (browser.isIOS) {
    const homeDisplayed = await this.homeRoot.isDisplayed().catch(() => false)
    if (homeDisplayed) return true

    const homeExists = await this.homeRoot.isExisting().catch(() => false)
    if (!homeExists) return false

    // Passcode screen may sit on top of home_screen_view in the background accessibility tree
    const passcodeOnTop = await $('-ios predicate string:type == "XCUIElementTypeOther" AND name IN {"loginKeyPad_1", "loginKeyPad_one"}').isExisting().catch(() => false)
    if (passcodeOnTop) return false

    await this.dismissIOSHomeTipIfVisible().catch(() => false)
    return true
  }

  return await this.homeRoot.isDisplayed().catch(() => false)
    || await this.homeRoot.isExisting().catch(() => false)
}


get homeRoot() {
  if (browser.isAndroid) {
    return $('//*[@resource-id="home_screen" or @resource-id="com.moneybase.qa:id/home_screen" or @content-desc="home_screen"]')
  }
  return $('~home_screen_view')
}

get verificationRequiredTitle() {
  if (browser.isAndroid) {
    return this.text('Verification is required')
  }
  return $('~Verification is required')
}

get verifyNowBtn() {
  if (browser.isAndroid) {
    return this.byId('infoContinueButton')
  }
  return $('~Verify Now')
}

get verifyNowText() {
  if (browser.isAndroid) {
    return this.text('Verify Now')
  }
  return $('~Verify Now')
}

get homeTabAndroid() {
  return $('//*[@resource-id="com.moneybase.qa:id/navigation_button_home"]')
}

get homeTabAndroidA11y() {
  return navTab('Home')
}

get homeTabAndroidXpath() {
  return $('//android.widget.FrameLayout[@content-desc="Home"]')
}

get cardsRootAndroid() {
  return this.byId('cards_screen')
}

get payRootAndroid() {
  return this.byId('pay_screen')
}


/** 1) tap Continue */
  async tapContinueAfterOtp() {
    await this.waitForLoginOutcome(async () => {
      if (browser.isAndroid && await this.isHomeLoaded()) return true
      // Opt-in specs (Personal Details) may meet the re-verification screen here, before Continue.
      if (browser.isAndroid && this.closeVerificationRequired && await this.dismissVerificationRequiredIfShownAndroid()) return false
      await this.dismissPostOtpPopupAndroidOnce()
      if (browser.isIOS) {
        await this.declineIOSNotificationsPromptIfShown()
        await this.dismissIOSAlerts()
        await this.dismissIOSPermissionAlertsIfPresent().catch(() => false)
        if (await this.isVerificationModalPresentIOS()) return true
      }
      const continueVisible =
        (await this.postOtpContinueBtn.isDisplayed().catch(() => false)) ||
        (browser.isAndroid && await this.postOtpContinueBtnAndroidFallback.isDisplayed().catch(() => false)) ||
        (browser.isIOS && await this.postOtpContinueBtnIOSFallback.isDisplayed().catch(() => false))
      const successVisible = await this.verificationSuccessScreen.isDisplayed().catch(() => false)
      const applePay = await this.applePayProposalCloseBtn.isDisplayed().catch(() => false)
      const home = await this.isHomeLoaded()
      const mainShellShown = await this.isAndroidMainShellShown()
      const passcodeShown = await this.isIOSPasscodeScreenShown()
      return continueVisible || successVisible || applePay || home || mainShellShown || passcodeShown
    }, {
      timeout: 60000,
      interval: 500,
      timeoutMsg: 'After OTP: Continue/Home/ApplePay/passcode did not appear',
    })

  await this.throwAndroidOtpErrorIfPresent()

  if (browser.isIOS && await this.otpIncorrectCodeIOS.isExisting().catch(() => false)) {
    throw new LoginOtpRejectedError('Entered code is incorrect')
  }

	  if (browser.isAndroid && await this.tapPostOtpContinueIfVisibleAndroid()) return
	  if (browser.isIOS && await this.tapPostOtpContinueIfVisibleIOS()) return

	  const continueVisible = await this.postOtpContinueBtn.isDisplayed().catch(() => false)
	  if (!continueVisible) return

  const enabled = await this.postOtpContinueBtn.waitForEnabled({ timeout: 10000 }).catch(() => false)
  if (enabled) {
    await this.tap(this.postOtpContinueBtn)
    return
  }

  await this.postOtpContinueBtn.click().catch(() => {})
}

/** Opt-in per spec: close the post-login "Verification is required" screen instead of failing. */
closeVerificationRequired = false
// Permission specs (TC6084/TC6085) answer the system notification prompt themselves; the login must not press Allow.
keepAndroidPermissionPrompts = false

/** Closes the post-login "Verification is required" screen with its Back action; true when it was shown. */
/** iOS: Onfido's "Choose your document" opened after login; tap its exit (and confirm) without touching documents. */
async exitOnfidoDocumentPickerIOS() {
  const picker = $('-ios predicate string:label == "Choose your document"')
  if (!await picker.isExisting().catch(() => false)) return false
  console.log('[LoginPage] iOS: Onfido document picker after login (PD re-verification); leaving it with exit')
  await $('~exit').click().catch(() => {})
  await browser.pause(1500)
  const confirm = $('-ios predicate string:type == "XCUIElementTypeButton" AND (label ==[c] "Yes" OR label ==[c] "Exit" OR label ==[c] "Leave" OR label ==[c] "Cancel verification" OR label CONTAINS[c] "exit")')
  if (await picker.isExisting().catch(() => false) && await confirm.isExisting().catch(() => false)) await confirm.click().catch(() => {})
  await picker.waitForExist({ reverse: true, timeout: 10000 }).catch(() => {})
  return true
}

async dismissVerificationRequiredIfShownAndroid() {
  const title = $('//*[contains(@text,"Verification is required") or contains(@content-desc,"Verification is required")]')
  if (!await title.isDisplayed().catch(() => false)) return false
  const back = $('(//*[@text="Back" or @content-desc="Back"]/ancestor-or-self::*[@clickable="true"][1])[last()]')
  if (await back.isDisplayed().catch(() => false)) await this.tap(back)
  else await browser.back()
  await title.waitForDisplayed({ reverse: true, timeout: 10000 }).catch(() => {})
  return true
}

/** 2) we awaiting for  Home, if card exist ApplePay in-app) */
async waitForPostOtpNextStep(timeout = 30000) {
  await this.waitForLoginOutcome(async () => {
    if (browser.isAndroid && await this.isHomeLoaded()) return true

    // After a name edit the PD account asks to re-verify ("Verification is required / Verify Now / Back").
    // Only specs that opt in (Personal Details) leave it with Back; elsewhere it stays a failure.
    if (browser.isAndroid && this.closeVerificationRequired && await this.dismissVerificationRequiredIfShownAndroid()) return false

    await this.dismissPostOtpPopupAndroidOnce()
    if (browser.isIOS) {
      await this.dismissIOSAlerts()
      await this.dismissIOSPermissionAlertsIfPresent().catch(() => false)
      // PD after a name edit: iOS takes the re-verification prompt straight into Onfido; leave it, never automate it.
      if (this.closeVerificationRequired && await this.exitOnfidoDocumentPickerIOS()) return false
      // A real iPhone with Face ID enrolled is offered biometric sign-in after OTP; skip it.
      if (await this.skipIOSBiometricOfferIfShown()) return false
      // New iOS build: the system "Enter Password" alert and the in-app "Enable Contacts" screen can
      // follow the OTP; cancel the alert (never type a password) and get past the contacts screen.
      if (await $('-ios predicate string:label BEGINSWITH "Enter Password for"').isExisting().catch(() => false)) {
        await browser.dismissAlert().catch(() => {})
        return false
      }
      if (await $('-ios predicate string:name == "ic_contacts_permission" OR name == "Enable Contacts"').isExisting().catch(() => false)) {
        await this.dismissContactsPermissionIOS().catch(() => {})
        return false
      }
    }
	    const continueVisible =
	      (await this.postOtpContinueBtn.isDisplayed().catch(() => false)) ||
	      (browser.isAndroid && await this.postOtpContinueBtnAndroidFallback.isDisplayed().catch(() => false)) ||
	      (browser.isIOS && await this.postOtpContinueBtnIOSFallback.isDisplayed().catch(() => false))
	    const successVisible = await this.verificationSuccessScreen.isDisplayed().catch(() => false)
	    // SwiftUI can report the Apple Wallet proposal's "Not now" as not displayed while it is on screen.
	    const applePay = await this.applePayProposalCloseBtn.isExisting().catch(() => false)
		    const home = await this.isHomeLoaded()
	    const mainShellShown = await this.isAndroidMainShellShown()
	    const passcodeShown = await this.isIOSPasscodeScreenShown()
	    // Permission specs: the system notification prompt counts as reaching Home; the spec answers it.
	    const keptPrompt = this.keepAndroidPermissionPrompts && await $('//*[contains(@resource-id,"com.android.permissioncontroller")]').isExisting().catch(() => false)
	    return continueVisible || successVisible || applePay || home || mainShellShown || passcodeShown || keptPrompt
  }, {
    timeout,
    interval: 400,
    timeoutMsg: 'After Continue: neither Home nor ApplePay nor passcode appeared',
  })
}

/**
 * On a device that keeps the app installed (noReset), the app opens on "Welcome back" for the last user.
 * Tapping its logout control (and confirming) returns to the register screen so any account can sign in.
 */
private async logOutRememberedIOSUserIfShown() {
  if (!browser.isIOS) return false
  const logout = $('~login_button_logout')
  if (!(await logout.isExisting().catch(() => false))) return false
  await this.tap(logout)
  await browser.pause(1000)
  // iOS asks "Would you like to logout?" with a Continue button (logout_button_continue).
  const confirm = $('-ios predicate string:name == "logout_button_continue" OR (type == "XCUIElementTypeButton" AND label IN[c] {"Continue", "Log out", "Logout", "Yes", "Confirm", "OK"})')
  await confirm.waitForExist({ timeout: 5000 }).catch(() => {})
  if (await confirm.isExisting().catch(() => false)) await this.tap(confirm)
  console.log('[LoginPage] logged out the remembered iOS user')
  await this.registerScreen.waitForExist({ timeout: 15000 }).catch(() => {})
  return true
}

/** Biometric specs set this to answer the Face ID / Touch ID offer themselves (called once); otherwise it is skipped. */
onIOSBiometricOffer?: () => Promise<void>

/** Android biometric specs set this to answer the fingerprint offer ("Skip for now" screen) themselves (called once). */
onAndroidBiometricOffer?: () => Promise<void>

/** How often the Android fingerprint offer ("Skip for now") appeared in this session. */
androidBiometricOffersSeen = 0

/** How the notifications prompt is answered in a session without auto-accepted alerts, and how often it was shown. */
iosNotificationsAnswer: 'allow' | 'decline' = 'decline'
iosNotificationsPrompts = 0

/** Biometric sessions cannot auto-accept alerts, so the notifications prompt stays over the login screens: answer it. */
private async declineIOSNotificationsPromptIfShown() {
  const caps = browser.capabilities as Record<string, unknown>
  if (!browser.isIOS || (caps['appium:autoAcceptAlerts'] ?? caps.autoAcceptAlerts)) return false
  const prompt = $('-ios predicate string:type == "XCUIElementTypeAlert" AND label CONTAINS "Send You Notifications"')
  if (!(await prompt.isExisting().catch(() => false))) return false
  this.iosNotificationsPrompts += 1
  if (this.iosNotificationsAnswer === 'allow') {
    await $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Allow"').click()
    console.log('[LoginPage] allowed the iOS notifications prompt')
    await browser.pause(800)
    return true
  }
  await $('-ios predicate string:type == "XCUIElementTypeButton" AND label IN {"Don’t Allow", "Don\'t Allow"}').click()
    .catch(() => browser.dismissAlert().catch(() => {}))
  console.log('[LoginPage] declined the iOS notifications prompt')
  await browser.pause(800)
  return true
}

/** Skips the Face ID / Touch ID offer shown after login on a device with biometrics enrolled. */
private async skipIOSBiometricOfferIfShown() {
  if (!browser.isIOS) return false
  if (await this.declineIOSNotificationsPromptIfShown()) return true
  // The offer is a modal ("Log in with Face ID" / "Use Face ID" / "Skip for now"); element types vary by build.
  const offer = $('-ios predicate string:label CONTAINS[c] "Face ID" OR label CONTAINS[c] "Touch ID"')
  if (!(await offer.isExisting().catch(() => false))) return false
  if (this.onIOSBiometricOffer) {
    const handle = this.onIOSBiometricOffer
    this.onIOSBiometricOffer = undefined
    await handle()
    return true
  }
  const skip = $('-ios predicate string:name == "modal_button_secondary" OR label IN[c] {"Skip for now", "Skip", "Not now", "Not Now", "Maybe later", "Later", "No thanks"}')
  if (!(await skip.isExisting().catch(() => false))) return false
  await this.tap(skip)
  console.log('[LoginPage] skipped the iOS biometric sign-in offer')
  await browser.pause(1000)
  return true
}

/** Apple Wallet specs set this to look at the prompt shown after the first login (called once) before it is closed. */
onIOSWalletPrompt?: () => Promise<void>

private async showIOSWalletPromptToSpec() {
  const look = this.onIOSWalletPrompt
  if (!browser.isIOS || !look) return
  this.onIOSWalletPrompt = undefined
  await look()
}

/** 3) Optional: close ApplePay (in-app) */
async closeApplePayIfVisible() {
  const visible = await this.applePayProposalCloseBtn.isExisting().catch(() => false)
  if (!visible) return

  await this.showIOSWalletPromptToSpec()
  await this.tap(this.applePayProposalCloseBtn)
  await this.applePayProposalCloseBtn.waitForExist({ reverse: true, timeout: 10000 })
}

/** 4) waiting for Home screen */
async waitForHome(timeout = 30000) {
  if (browser.isAndroid) {
    await browser.switchContext('NATIVE_APP').catch(() => {})

    await this.waitForLoginOutcome(
      async () => {
        if (await this.isHomeLoaded()) return true

        await this.dismissPostOtpPopupAndroidOnce()
        await this.dismissKnownAndroidBlockingPopups(2).catch(() => false)
        const homeShown = await this.homeRoot.isDisplayed().catch(() => false)
          || await this.homeRoot.isExisting().catch(() => false)
        if (homeShown) return true
        if (await this.isAndroidMainShellShown()) return true

        if (await this.tapPostOtpContinueIfVisibleAndroid()) {
          return await this.homeRoot.isDisplayed().catch(() => false)
            || await this.homeRoot.isExisting().catch(() => false)
            || await this.isAndroidMainShellShown()
        }

        const cardsShown = await this.cardsRootAndroid.isDisplayed().catch(() => false)
        const homeTabShown = await this.homeTabAndroid.isDisplayed().catch(() => false)
        if (cardsShown && homeTabShown) {
          await this.tap(this.homeTabAndroid)
          await browser.pause(300)
          const homeAfterTap = await this.homeRoot.isDisplayed().catch(() => false)
            || await this.homeRoot.isExisting().catch(() => false)
            || await this.isAndroidMainShellShown()
          if (homeAfterTap) return true
        }

        // Permission specs: the system notification prompt over Home counts as logged in; the spec answers it.
        if (this.keepAndroidPermissionPrompts && await $('//*[contains(@resource-id,"com.android.permissioncontroller")]').isExisting().catch(() => false)) return true

        await this.dismissCommonAndroidAlert(3000).catch(() => false)

        return await this.homeRoot.isDisplayed().catch(() => false)
          || await this.homeRoot.isExisting().catch(() => false)
          || await this.isAndroidMainShellShown()
      },
      {
        timeout,
        interval: 500,
        timeoutMsg: 'Home screen did not appear (blocked by alert?)',
      }
    )
    await markBrowserStackStep('Logged in')
    return
  }

  await this.waitForLoginOutcome(async () => {
    await this.dismissIOSAlerts()
    await this.dismissIOSPermissionAlertsIfPresent().catch(() => false)

	    const homeShown = await this.isHomeLoaded()
	    if (homeShown) return true

	    if (await this.tapPostOtpContinueIfVisibleIOS()) {
	      return await this.isHomeLoaded()
	    }
	
	    const applePayShown = await this.applePayProposalCloseBtn.isDisplayed().catch(() => false)
    if (applePayShown) {
      await this.showIOSWalletPromptToSpec()
      await this.tap(this.applePayProposalCloseBtn).catch(() => {})
      await browser.pause(500)
    }

    return this.isHomeLoaded()
  }, {
    timeout,
    interval: 500,
    timeoutMsg: 'Home screen did not appear on iOS',
  })
  await markBrowserStackStep('Logged in')
}

async waitForVerificationRequired(timeout = 45000) {
  await browser.waitUntil(
    async () => {
      if (browser.isAndroid) {
        await browser.switchContext('NATIVE_APP').catch(() => {})
        await this.dismissAndroidBlockersOnce()
      }

      const verificationTitleShown = await this.verificationRequiredTitle.isDisplayed().catch(() => false)
      const verifyNowShown =
        (await this.verifyNowBtn.isDisplayed().catch(() => false)) ||
        (await this.verifyNowText.isDisplayed().catch(() => false))

      return verificationTitleShown && verifyNowShown
    },
    {
      timeout,
      interval: 500,
      timeoutMsg: 'Expected Verification is required screen with Verify Now button after login',
    }
  )
}




/* ---------- FULL FLOW ---------- */
private async relaunchIOSApp() {
  if (!browser.isIOS) return

  await this.dismissIOSAlerts()
  await browser.pause(600)

  await browser.activateApp(this.iosBundleId).catch(() => {})

  await this.dismissIOSAlerts()
  await browser.pause(1200)
}

/** Tier accounts (2026-12) are not in the staging OTP bypass, so their login code comes from the OTP API. */
private static readonly API_OTP_SLOTS = ['tib', 'gel', 'ins', 'cox']

private static usesApiOtp() {
  return LoginPage.API_OTP_SLOTS.includes(String(process.env.MB_AUTH_SLOT || '').toLowerCase())
}

/** The code to enter on the login OTP screen, read once that screen is up (the SMS was just sent). */
/**
 * Lead TC5687 (iOS 2.26): on the login SMS code screen each typed digit lands in the next box (OTP_entry_0..5), Delete
 * clears the last filled box, and the next digit fills that box again. Only 1-2 digits are typed, so no code is
 * submitted; the login is left unfinished on the SMS screen.
 */
async verifyOtpBoxesFollowTypingIOS(auth: AuthData) {
  if (!browser.isIOS) throw new Error('verifyOtpBoxesFollowTypingIOS: iOS only')
  await this.prepare()
  if (await this.isHomeLoaded()) throw new Error('TEST_PRECONDITION: TC5687: the session is already logged in; this check needs the login screens')
  await this.selectCountry(auth.country)
  await this.enterMobile(auth.phone)
  await this.continue()
  await this.waitForLoginOutcome(async () => await this.isIOSPasscodeScreenShown()
    || await this.otpContainerIOS.isExisting().catch(() => false),
  { timeout: 45000, interval: 500, timeoutMsg: 'TC5687: neither the passcode nor the SMS code screen followed the mobile number (iOS)' })
  if (await this.isIOSPasscodeScreenShown()) await this.enterPin(auth.pin)
  await this.waitForOtpScreen()
  const boxes = async () => {
    const values: string[] = []
    for (let i = 0; i < 6; i++) {
      const v = await $(`~OTP_entry_${i}`).getAttribute('value').catch(() => null)
      values.push(v && v !== 'null' ? String(v) : '_')
    }
    return values.join('')
  }
  await this.otpFirstSlotIOS.waitForExist({ timeout: 20000 })
  const steps: string[] = [`empty ${await boxes()}`]
  await this.otpFirstSlotIOS.click()
  await this.otpFirstSlotIOS.addValue('1')
  await browser.pause(600)
  steps.push(`1 -> ${await boxes()}`)
  await browser.keys(['2'])
  await browser.pause(600)
  steps.push(`2 -> ${await boxes()}`)
  await $('-ios predicate string:type == "XCUIElementTypeKey" AND (name ==[c] "delete" OR label ==[c] "delete")').click()
  await browser.pause(600)
  steps.push(`Delete -> ${await boxes()}`)
  await browser.keys(['7'])
  await browser.pause(600)
  steps.push(`7 -> ${await boxes()}`)
  console.log(`[LoginPage] TC5687 iOS SMS code boxes: ${steps.join('; ')}`)
  const expected = ['empty ______', '1 -> 1_____', '2 -> 12____', 'Delete -> 1_____', '7 -> 17____']
  if (steps.join('; ') !== expected.join('; ')) throw new Error(`TC5687: the SMS code boxes did not follow typing and Delete: ${steps.join('; ')} (expected ${expected.join('; ')}) (iOS)`)
}

private async loginOtpFor(auth: AuthData) {
  // The QA login OTP bypass applies to the pool test accounts on both platforms.
  if (!LoginPage.usesApiOtp()) return '000000'
  const otp = await OtpHelper.getLatestOtp({ phone: auth.otpPhone || auth.phone, timeoutMs: 30000 })
  console.log(`[LoginPage] login OTP for the ${process.env.MB_AUTH_SLOT} slot read from the OTP API`)
  return otp
}

private async loginFlowOnce(auth: AuthData) {

  const alreadyHome = await this.isHomeLoaded()
  if (alreadyHome) return false

  await this.prepare()
  if (await this.isHomeLoaded()) return false

  if (browser.isIOS && await this.otpContainerIOS.isExisting().catch(() => false)) {
    await this.enterOtp(await this.loginOtpFor(auth))
    await this.tapContinueAfterOtp()
    if (await this.isIOSPasscodeScreenShown()) {
      await this.enterPin(auth.pin)
    }
    await this.waitForPostOtpNextStep(30000)
    await this.closeApplePayIfVisible()
    await this.waitForHome(30000)
    return true
  }

  if (browser.isIOS && await this.isIOSPasscodeScreenShown()) {
    await this.enterPin(auth.pin)
    await this.closeApplePayIfVisible()

    await this.waitForLoginOutcome(async () => {
      const homeShown = await this.homeRoot.isExisting().catch(() => false)
      const otpShown = await this.otpContainerIOS.isExisting().catch(() => false)
      return homeShown || otpShown
    }, {
      timeout: 45000,
      interval: 500,
      timeoutMsg: 'After iOS passcode: neither Home nor OTP appeared',
    })

    if (await this.isHomeLoaded()) return false

    await this.enterOtp(await this.loginOtpFor(auth))
    await this.tapContinueAfterOtp()
    if (await this.isIOSPasscodeScreenShown()) {
      await this.enterPin(auth.pin)
    }
    await this.waitForPostOtpNextStep(30000)
    await this.closeApplePayIfVisible()
    await this.waitForHome(30000)
    return true
  }

  await this.selectCountry(auth.country)
  await this.enterMobile(auth.phone)
  await this.continue()

  let androidPinEntered = false
  if (browser.isAndroid) {
    await this.waitForAndroidLoginNextStepAfterMobile()

    if (await this.homeRoot.isDisplayed().catch(() => false)
      || await this.homeRoot.isExisting().catch(() => false)) return

	    if (await this.isAndroidPasscodeScreenShown()) {
	      await this.enterAndroidPinWithRetryIfStillOnPasscode(auth.pin)
	      androidPinEntered = true

	      await this.waitForLoginOutcome(async () => {
	        const androidOtpError = await this.getAndroidOtpErrorText()
	        if (androidOtpError) return true
	        const mainShellShown = await this.isAndroidMainShellShown()
	        if (mainShellShown) return true

	        return await this.otpContainerAndroid.isDisplayed().catch(() => false)
	          || await this.otpContainerAndroid.isExisting().catch(() => false)
	          || await this.otpFieldAndroid.isDisplayed().catch(() => false)
	          || await this.otpFieldAndroid.isExisting().catch(() => false)
	          || await this.homeRoot.isExisting().catch(() => false)
	          || await $('//*[contains(@text,"Mobile verification") or contains(@text,"Verify your phone") or contains(@content-desc,"mobileVerification")]').isExisting().catch(() => false)
	      }, {
	        timeout: 45000,
	        interval: 500,
	        timeoutMsg: 'After Android passcode: Mobile Verification OTP screen did not appear',
	        beforeOtp: true,
	      })

	      await this.throwAndroidOtpErrorIfPresent(undefined, true)

	      // Compose: passcode may land on home directly (no separate OTP step)
	      if (await this.homeRoot.isExisting().catch(() => false)
	        || await this.isAndroidMainShellShown()) return
	    }
	  }

  if (!androidPinEntered) {
    await this.enterPin(auth.pin)
  }

  await this.recoverAndroidLoginServerErrorOnce(auth)
  await this.waitForOtpScreen()
  await this.enterOtp(await this.loginOtpFor(auth))

  await this.tapContinueAfterOtp()
  if (browser.isIOS && await this.isIOSPasscodeScreenShown()) {
    await this.enterPin(auth.pin)
  }

  await this.waitForPostOtpNextStep(30000)
  await this.closeApplePayIfVisible()


  await this.waitForHome(30000)

  return true
}

/**
 * Lead TC5638 / TC6050 (Android 2.28): Back on the SMS code (Mobile Verification) screen returns to the previous
 * login step (the passcode, or the mobile number) and keeps the app open. No code is entered.
 */
async verifyBackFromOtpReturnsToPreviousStepAndroid(auth: AuthData) {
  if (!browser.isAndroid) throw new Error('verifyBackFromOtpReturnsToPreviousStepAndroid: Android only')
  await this.prepare()
  if (await this.isHomeLoaded()) throw new Error('TC6050: the session is already logged in; this check needs the login screens')
  await this.selectCountry(auth.country)
  await this.enterMobile(auth.phone)
  await this.continue()
  await this.waitForAndroidLoginNextStepAfterMobile()
  const passcodeFirst = await this.isAndroidPasscodeScreenShown()
  if (passcodeFirst) await this.enterAndroidPinWithRetryIfStillOnPasscode(auth.pin)
  await this.waitForOtpScreen()
  const otpShown = async () => await this.otpContainerAndroid.isExisting().catch(() => false)
    || await this.otpFieldAndroid.isExisting().catch(() => false)
  if (!(await otpShown())) throw new Error('TC6050: the SMS code screen did not open')
  // The code field has focus, so the first Back would only close the keyboard.
  if (await browser.isKeyboardShown().catch(() => false)) {
    await browser.hideKeyboard().catch(() => {})
    await browser.waitUntil(async () => !(await browser.isKeyboardShown().catch(() => false)), { timeout: 5000 }).catch(() => {})
  }
  if (!(await otpShown())) throw new Error('TC6050: hiding the keyboard closed the SMS code screen')
  await browser.back()
  let previous = ''
  await browser.waitUntil(async () => {
    if (await this.isAndroidPasscodeScreenShown()) previous = 'passcode'
    else if (await this.mobileInput.isExisting().catch(() => false)) previous = 'mobile number'
    return previous !== ''
  }, { timeout: 15000, interval: 500 }).catch(() => {})
  const pkg = String(await browser.getCurrentPackage().catch(() => ''))
  console.log(`[LoginPage] TC6050 Back on the SMS code screen (passcode before it: ${passcodeFirst}) -> ${previous || 'unknown'}; package ${pkg}`)
  if (await otpShown()) throw new Error('TC6050: Back left the SMS code screen open')
  if (!pkg.includes('moneybase')) throw new Error(`TC6050: Back on the SMS code screen left the app (package ${pkg})`)
  if (!previous) throw new Error('TC6050: Back on the SMS code screen did not return to the passcode or mobile number step')
  if (passcodeFirst && previous !== 'passcode') throw new Error(`TC6050: Back should return to the passcode step, it showed the ${previous} step`)
}

/**
 * Lead TC5638 (iOS 2.26): going back (edge swipe; there is no back button) on the SMS code screen returns to the previous login step
 * (the passcode, or the mobile number). No code is entered. On Android 2.28 the system Back on this screen sends
 * the app to the background instead (reported).
 */
async verifyBackFromOtpReturnsToPreviousStepIOS(auth: AuthData) {
  if (!browser.isIOS) throw new Error('verifyBackFromOtpReturnsToPreviousStepIOS: iOS only')
  await this.prepare()
  if (await this.isHomeLoaded()) throw new Error('TC5638: the session is already logged in; this check needs the login screens')
  await this.selectCountry(auth.country)
  await this.enterMobile(auth.phone)
  await this.continue()
  await this.waitForLoginOutcome(async () => await this.isIOSPasscodeScreenShown()
    || await this.otpContainerIOS.isExisting().catch(() => false),
  { timeout: 45000, interval: 500, timeoutMsg: 'TC5638: neither the passcode nor the SMS code screen followed the mobile number (iOS)' })
  const passcodeFirst = await this.isIOSPasscodeScreenShown()
  if (passcodeFirst) await this.enterPin(auth.pin)
  await this.waitForOtpScreen()
  const navButtons = await $$('-ios predicate string:type == "XCUIElementTypeButton" AND visible == 1')
  const named: string[] = []
  for (const b of navButtons) named.push(`${await b.getAttribute('name').catch(() => '')}/${await b.getAttribute('label').catch(() => '')}`)
  console.log(`[LoginPage] TC5638 SMS code screen buttons: ${named.join(' | ')}`)
  const back = $('-ios predicate string:type == "XCUIElementTypeButton" AND (name == "Back" OR label == "Back" OR name CONTAINS[c] "button_back" OR name == "chevron.left" OR name == "arrow.left")')
  // iOS 2.26 shows no back button on this screen (only Help); go back with the edge swipe instead.
  if (await back.isExisting().catch(() => false)) {
    await back.click()
  } else {
    // A W3C touch from x=2 did not start the interactive pop on BrowserStack (2026-12-08); XCTest's own drag does.
    const { width, height } = await browser.getWindowRect()
    await browser.execute('mobile: dragFromToForDuration', {
      fromX: 1, fromY: Math.round(height / 2), toX: Math.round(width * 0.8), toY: Math.round(height / 2), duration: 0.3,
    })
  }
  let previous = ''
  await browser.waitUntil(async () => {
    if (await this.isIOSPasscodeScreenShown()) previous = 'passcode'
    else if (await this.mobileInput.isDisplayed().catch(() => false)) previous = 'mobile number'
    return previous !== ''
  }, { timeout: 15000, interval: 500 }).catch(() => {})
  const otpStill = await this.otpContainerIOS.isDisplayed().catch(() => false)
  console.log(`[LoginPage] TC5638 back on the SMS code screen (passcode before it: ${passcodeFirst}) -> ${previous || 'unknown'}; SMS screen still shown: ${otpStill}`)
  if (otpStill) throw new Error('TC5638: back left the SMS code screen open (iOS)')
  if (!previous) throw new Error('TC5638: back on the SMS code screen did not return to the passcode or mobile number step (iOS)')
}

async loginFlow(auth: AuthData) {
  try {
    return await this.loginFlowOnce(auth)
  } catch (error) {
    // A tier account's retry would spend another OTP attempt (GEL40007 was left with one on 2026-12-07).
    if (error instanceof LoginOtpRejectedError || error instanceof LoginDeviceSecurityError || !browser.isIOS
      || LoginPage.usesApiOtp()) throw error

    console.warn('[LoginPage] iOS login failed, trying one recovery retry:', error)
    await this.relaunchIOSApp()
    return this.loginFlowOnce(auth)
  }
}


}

/* ========= INSTANCE AFTER CLASS ========= */
export const loginPage = new LoginPage()
