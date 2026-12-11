import { $, browser } from '@wdio/globals'
import BasePage from './BasePage'
import HomeScreenPage from './HomeScreenPage'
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
}

export default new OfflinePage()
