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

  /** Lead TC5792: the first use of Pay explains why contacts are needed, and Continue brings up the iOS prompt. */
  async verifyPromptOnFirstUse() {
    if (!(await this.openPay())) throw new Error('TC5792: the first opening of Pay on a new install shows no contacts intro (iOS)')
    // On 2.26 the intro's Continue is a StaticText, not a Button.
    await $('-ios predicate string:(type == "XCUIElementTypeButton" OR type == "XCUIElementTypeStaticText") AND label == "Continue"').click()
    const prompt = $('-ios predicate string:type == "XCUIElementTypeAlert" AND label CONTAINS[c] "Access Your Contacts"')
    const shown = await prompt.waitForExist({ timeout: 15000 }).then(() => true).catch(() => false)
    console.log(`[Contacts] TC5792 iOS after Continue: prompt=${shown}; ${(await this.labels()).slice(0, 15).join(' | ')}`)
    if (!shown) throw new Error('TC5792: Continue on the contacts intro brought up no iOS contacts prompt (iOS)')
  }

  /** Lead TC5993, with the iOS prompt open: after Don't Allow, Pay asks to enable contacts. */
  async verifyDeniedMessage() {
    await $('-ios predicate string:type == "XCUIElementTypeButton" AND label BEGINSWITH "Don" AND label ENDSWITH "Allow"').click()
    await browser.pause(4000)
    const labels = await this.labels()
    console.log(`[Contacts] TC5993 iOS after Don't Allow: ${labels.slice(0, 40).join(' | ')}`)
    const message = labels.find((l) => /contacts/i.test(l) && /enable|allow|access|settings|permission/i.test(l))
    if (!message) throw new Error('TC5993: with contacts refused, Pay shows no message about enabling them (iOS)')
    if (!(await this.pay.isExisting().catch(() => false))) throw new Error(`TC5993: with contacts refused, Pay does not open; the screen says "${message}" (iOS)`)
  }
}

export default new ContactsPermissionPage()
