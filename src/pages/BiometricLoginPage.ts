import { $, browser } from '@wdio/globals'
import BasePage from './BasePage'
import HomeScreenPage from './HomeScreenPage'
import { authenticationPage } from './AuthenticationPage'
import { loginPage } from './LoginPage'
import type { AuthData } from '../data/credentials'

type FaceIdAnswer = 'pass' | 'fail' | 'cancel'

/**
 * Face ID sign-in on iOS 2.26 with BrowserStack's simulated biometrics (`biometric: true` for the spec in wdio.conf): each
 * Face ID request shows BrowserStack's "Biometric Authentication" alert, answered through its executor. The choice is kept
 * on the device of that session only; nothing changes on the account.
 */
class BiometricLoginPage extends BasePage {
  private get offer() {
    return $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Log in with Face ID"')
  }

  private get enabledScreen() {
    return $('~faceIdModalSuccess_screen')
  }

  private get primaryButton() {
    return $('~modal_button_primary')
  }

  private get skipButton() {
    return $('~modal_button_secondary')
  }

  private get request() {
    return $('-ios predicate string:type == "XCUIElementTypeAlert" AND label == "Biometric Authentication"')
  }

  private get keypad() {
    return $('~loginKeyPad_1')
  }

  private get home() {
    return $('~home_screen_view')
  }

  private get faceIdRow() {
    return $('//XCUIElementTypeCell[.//XCUIElementTypeStaticText[@label="Sign in with Face ID"]]')
  }

  private get faceIdSwitch() {
    return $('//XCUIElementTypeCell[.//XCUIElementTypeStaticText[@label="Sign in with Face ID"]]//XCUIElementTypeSwitch')
  }

  private get bundleId() {
    const caps = browser.capabilities as Record<string, unknown>
    return String(caps['appium:bundleId'] || caps.bundleId || process.env.BS_IOS_BUNDLE_ID || 'com.moneybase.quality')
  }

  private async labels() {
    const src = String(await browser.getPageSource().catch(() => ''))
    return [...new Set([...src.matchAll(/<XCUIElementType(?:StaticText|Button|TextView|Alert|Switch) [^>]*?(?:label|name)="([^"]{1,90})"/g)].map((m) => m[1]))]
      .filter((l) => !/scroll bar/.test(l)).slice(0, 25).join(' | ')
  }

  private async answer(answer: FaceIdAnswer, where: string) {
    await this.request.waitForExist({ timeout: 20000, timeoutMsg: `${where}: no Face ID request appeared (iOS)` })
    await browser.execute(`browserstack_executor: ${JSON.stringify({ action: 'biometric', arguments: { biometricMatch: answer } })}`)
    await this.request.waitForExist({ reverse: true, timeout: 15000, timeoutMsg: `${where}: the Face ID request stayed after "${answer}" (iOS)` })
  }

  private async relaunch() {
    await browser.terminateApp(this.bundleId)
    await browser.pause(2000)
    await browser.activateApp(this.bundleId)
  }

  private async signInWithPasscode(pin: string) {
    await this.keypad.waitForExist({ timeout: 20000, timeoutMsg: 'The passcode keypad did not appear (iOS)' })
    await browser.pause(1000)
    for (const d of pin) {
      await $(`~loginKeyPad_${d}`).click()
      await browser.pause(500)
    }
    await this.waitForHome('The passcode did not open Home (iOS)')
  }

  /** Home, past the Apple Wallet card promo that some starts show first. */
  private async waitForHome(message: string) {
    const promoClose = $('~applePayProposal_button_close')
    await browser.waitUntil(async () => {
      if (await promoClose.isExisting().catch(() => false)) await promoClose.click().catch(() => {})
      return this.home.isExisting().catch(() => false)
    }, { timeout: 45000, interval: 1000, timeoutMsg: message })
  }

  /** The Face ID offer (after login or from Settings): Use Face ID, pass the request, close the confirmation. */
  private async acceptOffer(tc: string) {
    await this.primaryButton.click()
    await this.answer('pass', tc)
    await this.enabledScreen.waitForExist({ timeout: 20000, timeoutMsg: `${tc}: no "Face ID enabled" confirmation after Face ID passed (iOS)` })
    const confirmation = await this.labels()
    await this.primaryButton.click()
    await this.enabledScreen.waitForExist({ reverse: true, timeout: 15000 })
    return confirmation
  }

  /** Lead TC5648: after login the Face ID offer is accepted, Face ID is passed and the app confirms it is enabled. */
  async verifyEnableAfterLogin(auth: AuthData) {
    let confirmation = ''
    loginPage.onIOSBiometricOffer = async () => {
      console.log(`[FaceID] offer: ${await this.labels()}`)
      confirmation = await this.acceptOffer('TC5648')
    }
    await loginPage.loginFlow(auth)
    await HomeScreenPage.waitForHomeLoaded()
    console.log(`[FaceID] TC5648 iOS confirmation: ${confirmation || 'none'}`)
    if (!confirmation) throw new Error('TC5648: the app did not offer Face ID after login (iOS)')
    if (!/Face ID enabled/.test(confirmation)) throw new Error(`TC5648: the confirmation does not say Face ID is enabled: ${confirmation} (iOS)`)
  }

  /** Lead TC5650: "Skip for now" on the offer opens Home, and the next start asks for the passcode without Face ID. */
  async verifyDeclineOffer(auth: AuthData) {
    let offered = ''
    loginPage.onIOSBiometricOffer = async () => {
      offered = await this.labels()
      await this.skipButton.click()
      await this.offer.waitForExist({ reverse: true, timeout: 15000, timeoutMsg: 'TC5650: the Face ID offer stayed after Skip for now (iOS)' })
    }
    await loginPage.loginFlow(auth)
    await HomeScreenPage.waitForHomeLoaded()
    if (!offered) throw new Error('TC5650: the app did not offer Face ID after login (iOS)')
    await this.relaunch()
    await this.keypad.waitForExist({ timeout: 40000, timeoutMsg: 'TC5650: the passcode keypad did not show after a restart (iOS)' })
    await browser.pause(5000)
    const asked = await this.request.isExisting().catch(() => false)
    console.log(`[FaceID] TC5650 iOS offer: ${offered}; after a restart: ${await this.labels()}`)
    if (asked) throw new Error('TC5650: Face ID is asked for after it was declined (iOS)')
  }

  /** Lead TC5651: after a restart Face ID is asked for and, when it passes, Home opens without the passcode. */
  async verifyLoginWithFaceId() {
    await this.relaunch()
    await this.answer('pass', 'TC5651')
    await this.waitForHome('TC5651: Home did not open after Face ID passed (iOS)')
    console.log('[FaceID] TC5651 iOS: Home opened with Face ID, no passcode typed')
  }

  /** Lead TC5652 (cancel) / TC5314 (fail): Home stays closed, the passcode keypad is there and the passcode signs in. */
  async verifyFallsBackToPasscode(answer: 'fail' | 'cancel', tc: string, pin: string) {
    await this.relaunch()
    await this.answer(answer, tc)
    await browser.pause(3000)
    console.log(`[FaceID] ${tc} iOS after ${answer}: ${await this.labels()}`)
    if (await this.home.isExisting().catch(() => false)) throw new Error(`${tc}: Home opened although Face ID was answered with ${answer} (iOS)`)
    // A failed face may be asked for once more before the keypad takes over.
    for (let i = 0; i < 3 && (await this.request.isExisting().catch(() => false)); i += 1) {
      await this.answer(answer, tc)
      await browser.pause(2000)
    }
    await this.keypad.waitForExist({ timeout: 15000, timeoutMsg: `${tc}: no passcode keypad after Face ID was answered with ${answer} (iOS)` })
    await this.signInWithPasscode(pin)
  }

  private async switchState() {
    return String(await this.faceIdSwitch.getAttribute('value').catch(() => ''))
  }

  private async setSwitch(on: boolean) {
    if ((await this.switchState()) === (on ? '1' : '0')) return
    await this.faceIdSwitch.click()
    await browser.pause(2000)
    // Turning it on opens the same offer as after login.
    if (on && (await this.offer.isExisting().catch(() => false))) await this.acceptOffer('TC5459')
    console.log(`[FaceID] TC5459 iOS after switching ${on ? 'on' : 'off'}: ${await this.labels()}`)
    await browser.waitUntil(async () => (await this.switchState()) === (on ? '1' : '0'), {
      timeout: 15000, interval: 700, timeoutMsg: `TC5459: the Face ID switch did not turn ${on ? 'on' : 'off'} (iOS)`,
    })
  }

  /** Lead TC5459: Settings > Sign in with Face ID is turned off (a restart asks for the passcode only) and on again. */
  async verifySettingsSwitch(pin: string) {
    await authenticationPage.openSettings()
    await this.faceIdRow.waitForExist({ timeout: 15000, timeoutMsg: 'TC5459: Settings show no "Sign in with Face ID" (iOS)' })
    if ((await this.switchState()) !== '1') throw new Error('TEST_PRECONDITION: TC5459: the Face ID switch is not on although Face ID was enabled (iOS)')
    await this.setSwitch(false)
    await this.relaunch()
    await this.keypad.waitForExist({ timeout: 40000, timeoutMsg: 'TC5459: no passcode keypad after a restart with Face ID off (iOS)' })
    await browser.pause(5000)
    if (await this.request.isExisting().catch(() => false)) throw new Error('TC5459: Face ID is still asked for after it was turned off (iOS)')
    await this.signInWithPasscode(pin)
    await authenticationPage.openSettings()
    await this.faceIdRow.waitForExist({ timeout: 15000 })
    if ((await this.switchState()) !== '0') throw new Error('TC5459: the Face ID switch is on again after a restart (iOS)')
    await this.setSwitch(true)
    await this.relaunch()
    await this.answer('pass', 'TC5459')
    await this.waitForHome('TC5459: Face ID turned on again does not open Home (iOS)')
  }

  /** Lead TC5315: on a phone with no Face ID set up neither the first login nor the next start offers or asks for it. */
  async verifyNotOfferedWhenNotEnrolled(auth: AuthData) {
    const asked: string[] = []
    const look = async (where: string) => {
      if (await $('-ios predicate string:label CONTAINS[c] "Face ID" OR label CONTAINS[c] "Touch ID"').isExisting().catch(() => false)) asked.push(where)
    }
    loginPage.onIOSBiometricOffer = async () => {
      asked.push('after the first login')
      await this.skipButton.click()
    }
    try {
      await loginPage.loginFlow(auth)
    } finally {
      loginPage.onIOSBiometricOffer = undefined
    }
    await look('on Home after the first login')
    await this.relaunch()
    await this.keypad.waitForExist({ timeout: 40000, timeoutMsg: 'TC5315: no passcode keypad after a restart (iOS)' })
    await browser.pause(4000)
    await look('on the passcode screen')
    await this.signInWithPasscode(auth.pin)
    await browser.pause(3000)
    await look('on Home after the passcode')
    console.log(`[FaceID] TC5315 iOS without enrolled Face ID, biometric sign-in offered: ${asked.join(', ') || 'never'}`)
    if (asked.length) throw new Error(`TC5315: biometric sign-in is offered ${asked.join(', ')} although none is set up on the phone (iOS)`)
  }

  /** Lead TC5463: Settings > Rate us on the App Store leaves the app for the App Store. Nothing is rated. */
  async verifyRateUsOpensAppStore() {
    await authenticationPage.openSettings()
    const row = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Rate us on the App Store"')
    await row.waitForExist({ timeout: 15000, timeoutMsg: 'TC5463: Settings have no "Rate us on the App Store" (iOS)' })
    await row.click()
    let opened = ''
    await browser.waitUntil(async () => {
      const info = (await browser.execute('mobile: activeAppInfo').catch(() => ({}))) as { bundleId?: string }
      opened = String(info?.bundleId ?? '')
      return !!opened && opened !== this.bundleId
    }, { timeout: 20000, interval: 1000 }).catch(() => {})
    await browser.pause(3000)
    console.log(`[Settings] TC5463 iOS Rate us opened ${opened}: ${await this.labels()}`)
    await browser.activateApp(this.bundleId)
    if (opened !== 'com.apple.AppStore') throw new Error(`TC5463: Rate us opened ${opened}, not the App Store (iOS)`)
  }
}

export default new BiometricLoginPage()
