import { $, $$, browser } from '@wdio/globals'
import BasePage from './BasePage'
import HomeScreenPage from './HomeScreenPage'
import { loginPage } from './LoginPage'
import { setBrowserStackNetwork } from '../helpers/browserstack.helper'

/**
 * Offline behaviour on Android 2.28 (lead matrix offline rows). Every check switches the BrowserStack device network
 * off mid-session with setBrowserStackNetwork; specs reset it in after(). Nothing is submitted or saved.
 */
class OfflinePage extends BasePage {
  /** The global strip Android shows on every screen while offline. */
  get offlineBanner() {
    return $('//*[contains(@text,"currently offline") or contains(@content-desc,"currently offline")]')
  }

  /** The alert an online-only action raises while offline. */
  get offlineAlert() {
    return $('//*[contains(@text,"check your Wi-Fi") or contains(@text,"No internet") or contains(@text,"no internet") or contains(@text,"internet connection")]')
  }

  private async screenTexts(limit = 30) {
    const src = String(await browser.getPageSource().catch(() => ''))
    return [...new Set([...src.matchAll(/ (?:text|content-desc)="([^"]{2,90})"/g)].map((m) => m[1]))].slice(0, limit).join(' | ')
  }

  async closeOfflineAlert() {
    await $('//*[@text="OK" or @text="Ok" or @resource-id="android:id/button1"]').click().catch(() => {})
    await browser.pause(800)
  }

  /**
   * Lead TC6027 (Android 2.28), signed out: the network goes off (airplane mode) while the app is in the background on
   * Welcome. Brought back, the app is still on Welcome and usable: Sign In opens the mobile number screen, and it stays
   * there once the network is back. No login; the spec resets the network in after().
   */
  async verifyAirplaneWhileBackgroundSignedOutAndroid() {
    const pkg = 'com.moneybase.qa'
    const welcome = $('//*[contains(@resource-id,"welcomeToMoneybase_screen")]')
    await welcome.waitForDisplayed({ timeout: 40000, timeoutMsg: 'TEST_PRECONDITION: Welcome screen did not appear' })
    await browser.execute('mobile: pressKey', { keycode: 3 })
    await browser.pause(1500)
    await setBrowserStackNetwork('no-network')
    await browser.pause(5000)
    await browser.activateApp(pkg)
    await welcome.waitForDisplayed({ timeout: 20000, timeoutMsg: 'TC6027: the app did not come back to Welcome after the network went off in the background' })
    const fg = String(await browser.getCurrentPackage().catch(() => ''))
    if (!fg.includes('moneybase')) throw new Error(`TC6027: the app is not in the foreground after reopening (package ${fg})`)
    console.log(`[TC6027] back on Welcome offline; banner shown: ${await this.offlineBanner.isExisting().catch(() => false)}`)
    await this.tap($('//*[contains(@resource-id,"welcomeToMoneybase_button_signIn")]'))
    await loginPage.mobileInput.waitForDisplayed({ timeout: 20000, timeoutMsg: 'TC6027: Sign In did not open the mobile number screen while offline' })
    console.log(`[TC6027] mobile number screen offline: ${await this.screenTexts(12)}`)
    await setBrowserStackNetwork('reset')
    await browser.pause(5000)
    if (!(await loginPage.mobileInput.isDisplayed().catch(() => false))) throw new Error(`TC6027: the mobile number screen closed once the network was back: ${await this.screenTexts(12)}`)
    console.log('[TC6027] network back; still on the mobile number screen')
  }

  /**
   * Lead TC5717 / TC5598: offline, Home keeps its loaded content (wallet balance, Recent Activity) under the offline
   * banner, the banner follows to another tab, and it clears once the network is back.
   */
  async verifyHomeOfflineAndRecoveryAndroid() {
    await HomeScreenPage.waitForHomeLoaded()
    const balance = $('//*[contains(@resource-id,"home_screen")]//android.widget.TextView[starts-with(@text,"€") or starts-with(@text,"$") or starts-with(@text,"£")]')
    await balance.waitForExist({ timeout: 15000, timeoutMsg: 'TEST_PRECONDITION: Home shows no wallet balance' })
    const before = await balance.getText()
    await setBrowserStackNetwork('no-network')
    await this.offlineBanner.waitForExist({ timeout: 30000, timeoutMsg: 'TC5598: no offline banner on Home after the network went off' })
    const after = await balance.getText().catch(() => '')
    if (after !== before) throw new Error(`TC5717: offline Home lost its balance ("${before}" → "${after}")`)
    if (!(await $('//*[@text="Recent Activity"]').isExisting().catch(() => false))) throw new Error('TC5717: offline Home lost Recent Activity')
    await $('//*[contains(@resource-id,"navigation_button_cards")]').click()
    await browser.pause(3000)
    if (!(await this.offlineBanner.isExisting().catch(() => false))) throw new Error(`TC5598: the offline banner is not shown on the Cards tab: ${await this.screenTexts(15)}`)
    await $('//*[contains(@resource-id,"navigation_button_home")]').click()
    await setBrowserStackNetwork('reset')
    await browser.waitUntil(async () => !(await this.offlineBanner.isExisting().catch(() => false)), {
      timeout: 45000, interval: 1000, timeoutMsg: 'TC5598: the offline banner stayed after the network came back',
    })
    await balance.waitForExist({ timeout: 15000, timeoutMsg: 'TC5717: Home did not show the balance after recovering' })
    console.log(`[TC5717] Home offline kept "${before}" and Recent Activity; banner cleared online`)
  }
  /** iOS 2.26 shows "You're currently offline - Hide" as a bar over the screen. */
  get offlineBannerIOS() {
    return $('-ios predicate string:label CONTAINS[c] "currently offline" OR name CONTAINS[c] "currently offline"')
  }

  private async iosTexts() {
    const src = String(await browser.getPageSource().catch(() => ''))
    return [...src.matchAll(/<XCUIElementType(?:StaticText|TextView) [^>]*?label="([^"]*)"/g)].map((m) => m[1])
  }

  /**
   * Lead TC5717/TC5598 (iOS 2.26): offline, Home keeps its balance and Recent Activity, the offline bar shows on Home
   * and on Cards, and it clears once the network is back.
   */
  async verifyHomeOfflineAndRecoveryIOS() {
    await HomeScreenPage.waitForHomeLoaded()
    const balance = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label BEGINSWITH "€" OR label BEGINSWITH "$" OR label BEGINSWITH "£")')
    await balance.waitForExist({ timeout: 15000, timeoutMsg: 'TEST_PRECONDITION: Home shows no wallet balance (iOS)' })
    const before = String(await balance.getAttribute('label'))
    await setBrowserStackNetwork('no-network')
    await this.offlineBannerIOS.waitForExist({ timeout: 45000, timeoutMsg: 'TC5598: no offline bar on Home after the network went off (iOS)' })
    const after = String(await balance.getAttribute('label').catch(() => ''))
    if (after !== before) throw new Error(`TC5717: offline Home lost its balance ("${before}" → "${after}") (iOS)`)
    if (!(await $('-ios predicate string:label == "Recent Activity"').isExisting().catch(() => false))) throw new Error('TC5717: offline Home lost Recent Activity (iOS)')
    await $('~Cards').click()
    await browser.pause(3000)
    if (!(await this.offlineBannerIOS.isExisting().catch(() => false))) throw new Error(`TC5598: the offline bar is not shown on the Cards tab (iOS): ${(await this.iosTexts()).slice(0, 15).join(' | ')}`)
    await $('~Home').click()
    await setBrowserStackNetwork('reset')
    await browser.waitUntil(async () => !(await this.offlineBannerIOS.isExisting().catch(() => false)), {
      timeout: 45000, interval: 1000, timeoutMsg: 'TC5598: the offline bar stayed after the network came back (iOS)',
    })
    await balance.waitForExist({ timeout: 15000, timeoutMsg: 'TC5717: Home did not show the balance after recovering (iOS)' })
    console.log(`[TC5717] iOS Home offline kept "${before}" and Recent Activity; bar shown on Home and Cards, cleared online`)
  }

  /** Lead TC5784 (iOS 2.26): offline, Home → Show All opens Transactions with the loaded list under the offline bar. */
  async verifyTransactionsListOfflineIOS() {
    await HomeScreenPage.waitForHomeLoaded()
    await setBrowserStackNetwork('no-network')
    const showAll = $('-ios predicate string:label == "Show All" OR name == "Show All" OR label == "View All"')
    await showAll.waitForExist({ timeout: 10000, timeoutMsg: 'TEST_PRECONDITION: Recent Activity has no Show All (iOS)' })
    await this.tap(showAll)
    await $('-ios predicate string:type == "XCUIElementTypeNavigationBar" AND name == "Transactions"').waitForExist({ timeout: 15000, timeoutMsg: 'TC5784: Show All did not open Transactions offline (iOS)' })
    await this.offlineBannerIOS.waitForExist({ timeout: 45000, timeoutMsg: 'TC5784: the offline bar is missing on Transactions (iOS)' })
    const texts = await this.iosTexts()
    const amounts = texts.filter((t) => /^[+-]\s?(€|\$|£)/.test(t))
    const dates = texts.filter((t) => /^(Today|Yesterday|\d{1,2} [A-Z][a-z]+)$/.test(t))
    console.log(`[TC5784] iOS offline Transactions: ${amounts.length} amounts, sections ${dates.slice(0, 5).join(', ')}`)
    if (amounts.length < 2 || !dates.length) throw new Error(`TC5784: Transactions offline shows no list (iOS): ${texts.slice(0, 20).join(' | ')}`)
  }

  /**
   * Lead TC5784: with the network off, Home → View All opens Transactions with the already loaded list (dated
   * sections and amounts) under the offline banner.
   */
  async verifyTransactionsListOfflineAndroid() {
    await HomeScreenPage.waitForHomeLoaded()
    await setBrowserStackNetwork('no-network')
    await this.offlineBanner.waitForExist({ timeout: 30000, timeoutMsg: 'TEST_PRECONDITION: no offline banner after the network went off' })
    const viewAll = $('(//*[@text="View All" or @text="Show All" or @content-desc="View All"])[1]')
    await viewAll.waitForDisplayed({ timeout: 10000, timeoutMsg: 'TEST_PRECONDITION: Recent Activity has no View All' })
    await this.tap(viewAll)
    await $('//*[@text="Transactions"]').waitForExist({ timeout: 15000, timeoutMsg: 'TC5784: View All did not open Transactions offline' })
    await browser.pause(2000)
    const texts = [...String(await browser.getPageSource()).matchAll(/ text="([^"]{2,60})"/g)].map((m) => m[1])
    const amounts = texts.filter((t) => /^[+-]\s?(€|\$|£|USD|GBP|EUR)/.test(t))
    const dates = texts.filter((t) => /^(Today|Yesterday|\d{1,2} [A-Z][a-z]+ \d{4})$/.test(t))
    console.log(`[TC5784] offline Transactions: ${amounts.length} amounts, sections ${dates.slice(0, 5).join(', ')}`)
    if (amounts.length < 2 || !dates.length) throw new Error(`TC5784: Transactions offline shows no list (${texts.slice(0, 20).join(' | ')})`)
    if (!(await this.offlineBanner.isExisting().catch(() => false))) throw new Error('TC5784: the offline banner is missing on Transactions')
    await browser.back()
    await browser.pause(1500)
  }

  private async openCardsTabAndroid() {
    await $('//*[contains(@resource-id,"navigation_button_cards")]').click()
    await $('//*[contains(@resource-id,"cards_button_viewPin")]').waitForDisplayed({ timeout: 30000, timeoutMsg: 'TEST_PRECONDITION: the Cards tab shows no card with View PIN' })
  }

  /** Taps a control with the network off and expects the offline alert ("You're currently offline … check your Wi-Fi"). */
  private async expectOfflineAlertOnTap(control: ReturnType<typeof $>, tc: string, what: string) {
    await setBrowserStackNetwork('no-network')
    await this.offlineBanner.waitForExist({ timeout: 30000, timeoutMsg: 'TEST_PRECONDITION: no offline banner after the network went off' })
    await this.tap(control)
    await this.offlineAlert.waitForExist({ timeout: 15000, timeoutMsg: `${tc}: ${what} offline did not show the offline alert` })
      .catch(async (e) => { console.log(`[${tc}] screen: ${await this.screenTexts()}`); throw e })
    console.log(`[${tc}] ${what} offline: ${await this.offlineAlert.getText().catch(() => '')}`)
    await this.closeOfflineAlert()
  }

  /** Lead TC5907 (Android 2.28): View PIN offline shows the offline alert instead of the passcode/OTP step. */
  async verifyViewPinBlockedOfflineAndroid() {
    await this.openCardsTabAndroid()
    await this.expectOfflineAlertOnTap($('//*[contains(@resource-id,"cards_button_viewPin")]'), 'TC5907', 'View PIN')
    const step = $('//*[contains(@resource-id,"pin_screen") or contains(@resource-id,"otp")]')
    if (await step.isExisting().catch(() => false)) throw new Error('TC5907: View PIN offline opened the passcode/OTP step')
  }

  /**
   * Lead TC5903 (Android 2.28): Freeze offline shows the offline alert and the card stays active (Freeze is still
   * offered). A freeze confirmation, if one ever shows, is cancelled.
   */
  async verifyFreezeBlockedOfflineAndroid() {
    await this.openCardsTabAndroid()
    const freeze = $('//*[contains(@resource-id,"cards_button_freeze")]')
    await setBrowserStackNetwork('no-network')
    await this.offlineBanner.waitForExist({ timeout: 30000, timeoutMsg: 'TEST_PRECONDITION: no offline banner after the network went off' })
    await this.tap(freeze)
    const cancel = $('//*[@text="Cancel" or @text="CANCEL" or @text="No" or @text="NO" or @resource-id="android:id/button2"]')
    await browser.waitUntil(async () => (await this.offlineAlert.isExisting().catch(() => false)) || (await cancel.isExisting().catch(() => false)), {
      timeout: 15000, interval: 500, timeoutMsg: 'TC5903: Freeze offline showed neither the offline alert nor a confirmation',
    }).catch(async (e) => { console.log(`[TC5903] screen: ${await this.screenTexts()}`); throw e })
    if (!(await this.offlineAlert.isExisting().catch(() => false))) {
      console.log(`[TC5903] screen: ${await this.screenTexts()}`)
      await this.tap(cancel)
      throw new Error('TC5903: Freeze offline asked for a confirmation instead of the offline alert (cancelled)')
    }
    await this.closeOfflineAlert()
    const label = String(await freeze.getText().catch(() => '')) || String(await $('//*[contains(@resource-id,"cards_button_freeze")]//android.widget.TextView').getText().catch(() => ''))
    if (/unfreeze/i.test(label) || (await $('//*[contains(@text,"Frozen") or contains(@text,"frozen")]').isExisting().catch(() => false))) {
      throw new Error('TC5903: the card shows as frozen after Freeze offline')
    }
  }

  /** Lead TC5762 (Android 2.28): Add Funds offline shows the offline alert, so a card deposit cannot be started. */
  async verifyAddFundsBlockedOfflineAndroid() {
    await HomeScreenPage.waitForHomeLoaded()
    await this.expectOfflineAlertOnTap($('//*[contains(@resource-id,"home_button_addFunds")]'), 'TC5762', 'Add Funds')
    if (await $('//*[contains(@resource-id,"addFunds_card_cardTopUp")]').isDisplayed().catch(() => false)) {
      throw new Error('TC5762: the deposit methods opened while offline')
    }
  }

  /**
   * Lead TC5910 (Android 2.28): with Card Security open (MUM's physical card ·· 8537) and the network off, flipping a
   * security switch shows the offline alert and every switch keeps its state. Back online, the screen is reopened and
   * if the tapped switch ever changed it is flipped back.
   */
  async verifyCardSecuritySwitchFailsOfflineAndroid() {
    await this.openCardsTabAndroid()
    await this.tap($('//*[contains(@resource-id,"cards_button_security")]'))
    const switches = $$('//android.widget.Switch | //*[@checkable="true"]')
    await browser.waitUntil(async () => (await switches.length) >= 2, { timeout: 20000, interval: 500, timeoutMsg: 'TEST_PRECONDITION: Card Security shows no switches' })
    const states = async () => {
      const out: string[] = []
      for (const e of await $$('//android.widget.Switch | //*[@checkable="true"]').getElements()) out.push(String(await e.getAttribute('checked')))
      return out
    }
    const before = await states()
    const index = Math.min(2, before.length - 1)
    console.log(`[TC5910] switches before: ${before.join(',')}; tapping #${index + 1}`)
    await setBrowserStackNetwork('no-network')
    await this.offlineBanner.waitForExist({ timeout: 30000, timeoutMsg: 'TEST_PRECONDITION: no offline banner after the network went off' })
    await (await $$('//android.widget.Switch | //*[@checkable="true"]').getElements())[index].click()
    let alerted = true
    await this.offlineAlert.waitForExist({ timeout: 15000 }).catch(() => { alerted = false })
    const screen = await this.screenTexts()
    if (alerted) await this.closeOfflineAlert()
    await browser.pause(1000)
    const offlineAfter = await states()
    await setBrowserStackNetwork('reset')
    await this.offlineBanner.waitForExist({ timeout: 30000, reverse: true }).catch(() => undefined)
    // Reopen Card Security online and put the tapped switch back if it changed anywhere.
    await browser.back()
    await this.tap($('//*[contains(@resource-id,"cards_button_security")]'))
    await browser.waitUntil(async () => (await $$('//android.widget.Switch | //*[@checkable="true"]').length) >= 2, { timeout: 20000, interval: 500 })
    const online = await states()
    if (online[index] !== before[index]) {
      await (await $$('//android.widget.Switch | //*[@checkable="true"]').getElements())[index].click()
      await browser.pause(2000)
      console.log(`[TC5910] restored switch #${index + 1}: ${(await states()).join(',')}`)
    }
    console.log(`[TC5910] offline after tap: ${offlineAfter.join(',')}; online: ${online.join(',')}`)
    if (!alerted) throw new Error(`TC5910: flipping a security switch offline showed no offline alert (screen: ${screen})`)
    if (offlineAfter.join() !== before.join()) throw new Error('TC5910: a security switch changed while offline')
    if (online.join() !== before.join()) throw new Error('TC5910: a security switch flipped offline was changed on the card')
  }

  /**
   * Lead TC5899 (Android 2.28): tapping the card asks "Enter your passcode to view card details"; leaving that prompt
   * with Back keeps the card masked (·· last four, no full number). No passcode, PIN or OTP is typed.
   */
  async verifyCardDetailsStayHiddenWhenPasscodeCancelledAndroid() {
    await this.openCardsTabAndroid()
    const masked = $('//*[contains(@resource-id,"cards_pager_cards")]//*[starts-with(@text,"·· ")]')
    await masked.waitForDisplayed({ timeout: 15000, timeoutMsg: 'TEST_PRECONDITION: the card shows no masked "·· last four" number' })
    const last4 = String(await masked.getText())
    const pager = await $('//*[contains(@resource-id,"cards_pager_cards")]').getElement()
    const r = await browser.getElementRect(pager.elementId)
    await browser.action('pointer', { parameters: { pointerType: 'touch' } }).move({ x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 3) }).down().pause(80).up().perform()
    const prompt = $('//*[@text="Enter your passcode to view card details"]')
    await prompt.waitForDisplayed({ timeout: 15000, timeoutMsg: 'TC5899: tapping the card did not ask for the passcode' })
    await browser.back()
    await prompt.waitForDisplayed({ timeout: 10000, reverse: true, timeoutMsg: 'TC5899: Back did not close the passcode prompt' })
    await masked.waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC5899: the card is not shown masked after cancelling the passcode' })
    const full = $('//*[contains(@resource-id,"cards_pager_cards")]//*[string-length(translate(@text," ","")) >= 16 and translate(translate(@text," ",""),"0123456789","") = ""]')
    if (await full.isExisting().catch(() => false)) throw new Error('TC5899: the full card number is shown after cancelling the passcode')
    console.log(`[TC5899] card stays masked (${last4}) after cancelling the passcode`)
  }
}

export default new OfflinePage()
