import { $, browser } from '@wdio/globals'
import type { AuthData } from '../data/credentials'
import BasePage from './BasePage'
import { loginPage } from './LoginPage'

/** The iOS notifications prompt of a first login. The session must not auto-accept alerts (wdio.conf systemPrompts). */
class PushPermissionPage extends BasePage {
  private get app() {
    const caps = browser.capabilities as Record<string, unknown>
    return String(caps['appium:bundleId'] || caps.bundleId || process.env.BS_IOS_BUNDLE_ID || 'com.moneybase.quality')
  }

  private get prompt() {
    return $('-ios predicate string:type == "XCUIElementTypeAlert" AND label CONTAINS "Send You Notifications"')
  }

  private async labels() {
    const src = String(await browser.getPageSource().catch(() => ''))
    return [...new Set([...src.matchAll(/<XCUIElementType(?:StaticText|Button|Switch|Cell|Alert) [^>]*?(?:label|name)="([^"]{1,90})"[^>]*/g)]
      .map((m) => `${m[1]}${/Switch/.test(m[0]) ? `=${(m[0].match(/ value="([^"]*)"/) || [])[1]}` : ''}`))]
  }

  private async login(auth: AuthData, tc: string, answer: 'allow' | 'decline') {
    loginPage.iosNotificationsPrompts = 0
    loginPage.iosNotificationsAnswer = answer
    try {
      await loginPage.loginFlow(auth)
    } finally {
      loginPage.iosNotificationsAnswer = 'decline'
    }
    console.log(`[PushPrompt] ${tc} iOS first login: prompt shown ${loginPage.iosNotificationsPrompts} time(s), answer ${answer}`)
    if (loginPage.iosNotificationsPrompts !== 1) throw new Error(`${tc}: the notifications prompt was shown ${loginPage.iosNotificationsPrompts} times at the first login, expected once (iOS)`)
  }

  /** Lead TC6007: Don't Allow leads on to Home, and a later start does not ask again. */
  async verifyDecline(auth: AuthData) {
    await this.login(auth, 'TC6007', 'decline')
    await browser.terminateApp(this.app)
    await browser.pause(2000)
    await browser.activateApp(this.app)
    let asked = false
    const watch = async (until: () => Promise<boolean>, timeout: number, message: string) => browser.waitUntil(async () => {
      asked = asked || await this.prompt.isExisting().catch(() => false)
      return until()
    }, { timeout, interval: 700, timeoutMsg: message })
    await watch(() => $('~loginKeyPad_1').isExisting(), 40000, 'TC6007: no passcode keypad after a restart (iOS)')
    for (const d of auth.pin) {
      await $(`~loginKeyPad_${d}`).click()
      await browser.pause(500)
    }
    await watch(async () => {
      const promo = $('~applePayProposal_button_close')
      if (await promo.isExisting().catch(() => false)) await promo.click().catch(() => {})
      return $('~home_screen_view').isExisting().catch(() => false)
    }, 45000, 'TC6007: the passcode did not open Home after the prompt was declined (iOS)')
    const started = Date.now()
    await watch(async () => Date.now() - started > 15000, 20000, '')
    console.log(`[PushPrompt] TC6007 iOS after a restart: prompt shown again=${asked}`)
    if (asked) throw new Error('TC6007: the notifications prompt came back after it was declined (iOS)')
  }

  /** Lead TC6006: Allow at the first login switches notifications on for the app in the iOS Settings. */
  async verifyAllow(auth: AuthData) {
    await this.login(auth, 'TC6006', 'allow')
    await browser.activateApp('com.apple.Preferences')
    await browser.pause(4000)
    console.log(`[PushPrompt] TC6006 iOS Settings: ${(await this.labels()).slice(0, 40).join(' | ')}`)
    const row = (label: string) => $(`-ios predicate string:(type == "XCUIElementTypeCell" OR type == "XCUIElementTypeButton" OR type == "XCUIElementTypeStaticText") AND label == "${label}"`)
    const open = async (label: string) => {
      for (let i = 0; i < 8 && !(await row(label).isDisplayed().catch(() => false)); i += 1) {
        await browser.execute('mobile: swipe', { direction: 'up' })
        await browser.pause(1500) // a tap on a list that is still moving only stops it
      }
      const page = $(`-ios predicate string:type == "XCUIElementTypeNavigationBar" AND name == "${label}"`)
      for (let i = 0; i < 3 && !(await page.isExisting().catch(() => false)); i += 1) {
        await row(label).click()
        await page.waitForExist({ timeout: 5000 }).catch(() => {})
      }
      await browser.pause(1000)
      console.log(`[PushPrompt] TC6006 iOS Settings > ${label}: ${(await this.labels()).slice(0, 40).join(' | ')}`)
    }
    try {
      await open('Notifications')
      await open('moneybase stg')
      const value = String(await $('-ios predicate string:type == "XCUIElementTypeSwitch" AND label == "Allow Notifications"').getAttribute('value'))
      if (value !== '1') throw new Error(`TC6006: Allow Notifications is ${value} in the iOS Settings after Allow (iOS)`)
    } finally {
      await browser.activateApp(this.app)
    }
  }
}

export default new PushPermissionPage()
