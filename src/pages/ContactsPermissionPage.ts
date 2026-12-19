import { $, browser } from '@wdio/globals'
import BasePage from './BasePage'

/** The contacts intro ("Enable Contacts") and the iOS contacts prompt on the first opening of Pay (iOS 2.26). */
class ContactsPermissionPage extends BasePage {
  private get intro() {
    return $('-ios predicate string:name == "ic_contacts_permission" OR label == "Enable Contacts"')
  }

  private get pay() {
    return $('~pay_screen_view')
  }

  private async labels() {
    const src = String(await browser.getPageSource().catch(() => ''))
    return [...new Set([...src.matchAll(/<XCUIElementType(?:StaticText|Button|Alert|TextView) [^>]*?label="([^"]{1,260})"/g)].map((m) => m[1]))]
      .map((l) => l.replace(/[A-Z]{2}\d{2}[ A-Z0-9]{10,}/g, '<iban>'))
  }

  /** Taps the Pay tab and tells whether the intro came up before Pay. */
  private async openPay() {
    await $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Pay" AND rect.y > 700').click()
    let introShown = false
    await browser.waitUntil(async () => {
      introShown = await this.intro.isExisting().catch(() => false)
      return introShown || this.pay.isExisting().catch(() => false)
    }, { timeout: 20000, interval: 700, timeoutMsg: 'Neither the contacts intro nor Pay showed after tapping Pay (iOS)' })
    await browser.pause(2500)
    return introShown || this.intro.isExisting().catch(() => false)
  }

  private async goHome() {
    await $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Home" AND rect.y > 700').click()
    await $('~home_screen_view').waitForExist({ timeout: 20000, timeoutMsg: 'Home did not open from Pay (iOS)' })
    await browser.pause(1500)
  }

  private async restart(pin: string) {
    const caps = browser.capabilities as Record<string, unknown>
    const app = String(caps['appium:bundleId'] || caps.bundleId || process.env.BS_IOS_BUNDLE_ID || 'com.moneybase.quality')
    await browser.terminateApp(app)
    await browser.pause(2000)
    await browser.activateApp(app)
    await $('~loginKeyPad_1').waitForExist({ timeout: 40000, timeoutMsg: 'No passcode keypad after a restart (iOS)' })
    await browser.pause(1000)
    for (const d of pin) {
      await $(`~loginKeyPad_${d}`).click()
      await browser.pause(500)
    }
    await browser.waitUntil(async () => {
      const promo = $('~applePayProposal_button_close')
      if (await promo.isExisting().catch(() => false)) {
        await promo.click().catch(() => {})
        return false
      }
      return $('~home_screen_view').isExisting().catch(() => false)
    }, { timeout: 45000, interval: 1000, timeoutMsg: 'The passcode did not open Home after a restart (iOS)' })
    await browser.pause(2000)
  }

  /** Lead TC5997: the intro comes on the first opening of Pay and neither on the next one nor after a restart. */
  async verifyIntroOnlyOnce(pin: string) {
    if (!(await this.openPay())) throw new Error('TC5997: the first opening of Pay on a new install shows no contacts intro (iOS)')
    console.log(`[Contacts] TC5997 iOS intro: ${(await this.labels()).slice(0, 12).join(' | ')}`)
    await this.dismissContactsPermissionIOS()
    await this.pay.waitForExist({ timeout: 20000, timeoutMsg: 'TC5997: Continue on the contacts intro did not lead to Pay (iOS)' })
    await this.goHome()
    const again = await this.openPay()
    if (!again) await this.goHome()
    await this.restart(pin)
    const afterRestart = await this.openPay()
    console.log(`[Contacts] TC5997 iOS intro again: second opening=${again}, after a restart=${afterRestart}`)
    if (again || afterRestart) throw new Error(`TC5997: the contacts intro came back ${again ? 'on the second opening of Pay' : 'after a restart'} (iOS)`)
  }
}

export default new ContactsPermissionPage()
