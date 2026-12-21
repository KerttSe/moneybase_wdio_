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
   * Lead TC6027 (iOS 2.26), signed out: iOS opens on the mobile number screen ("Hello! Welcome to moneybase"; there is
   * no Welcome carousel). The network goes off while the app is in the background; brought back, the app is in front
   * on that screen and the number field still takes input, and it stays there once the network is back. No login and
   * no Continue; the spec resets the network in after().
   */
  async verifyAirplaneWhileBackgroundSignedOutIOS(bundleId = 'com.moneybase.quality') {
    const mobile = loginPage.mobileInput
    if (!(await mobile.waitForExist({ timeout: 30000 }).then(() => true).catch(() => false))) {
      await this.tap(loginPage.welcomeSignInBtn, 10000).catch(() => {})
    }
    await mobile.waitForExist({ timeout: 20000, timeoutMsg: 'TEST_PRECONDITION: the signed-out mobile number screen did not appear (iOS)' })
    await browser.execute('mobile: backgroundApp', { seconds: -1 }).catch(() => {})
    await browser.pause(1500)
    await setBrowserStackNetwork('no-network')
    await browser.pause(5000)
    await browser.execute('mobile: activateApp', { bundleId })
    await mobile.waitForExist({ timeout: 20000, timeoutMsg: 'TC6027: the app did not come back to the mobile number screen after the network went off in the background (iOS)' })
    const info = (await browser.execute('mobile: activeAppInfo').catch(() => ({}))) as { bundleId?: string }
    if (info?.bundleId && info.bundleId !== bundleId) throw new Error(`TC6027: the app is not in front after reopening (${info.bundleId})`)
    console.log(`[TC6027] iOS back offline: ${(await this.iosTexts()).filter(Boolean).slice(0, 10).join(' | ')}; banner shown: ${await this.offlineBannerIOS.isExisting().catch(() => false)}`)
    await this.tap(mobile)
    await mobile.addValue('99')
    const typed = String(await mobile.getAttribute('value').catch(() => ''))
    console.log(`[TC6027] iOS number field after typing offline: "${typed}"`)
    if (!typed.includes('99')) throw new Error(`TC6027: the mobile number field did not take input offline (shows "${typed}")`)
    await mobile.clearValue().catch(() => {})
    await setBrowserStackNetwork('reset')
    await browser.pause(5000)
    if (!(await mobile.isExisting().catch(() => false))) throw new Error(`TC6027: the mobile number screen closed once the network was back: ${(await this.iosTexts()).slice(0, 10).join(' | ')}`)
    console.log('[TC6027] iOS network back; still on the mobile number screen')
  }

  /**
   * Lead TC5646: on the mobile number screen with the network off, Continue with a well-formed number raises the
   * offline alert and the app stays on the mobile number screen (no passcode or OTP step).
   */
  async verifyLoginOfflineAlertAndroid(number = '99123456') {
    await loginPage.clearMobile()
    await loginPage.enterMobile(number)
    await browser.hideKeyboard().catch(() => {})
    await setBrowserStackNetwork('no-network')
    await loginPage.continue()
    const moved = $('//*[contains(@resource-id,"pin_screen") or contains(@resource-id,"loginKeyPad") or contains(@resource-id,"mobileVerification") or contains(@resource-id,"otp")]')
    await browser.waitUntil(async () => (await this.offlineAlert.isExisting().catch(() => false)) || (await this.offlineBanner.isExisting().catch(() => false)) || (await moved.isExisting().catch(() => false)), {
      timeout: 20000, interval: 500, timeoutMsg: 'TC5646: Continue offline showed no offline alert',
    }).catch(async (e) => { console.log(`[TC5646] screen: ${await this.screenTexts()}`); throw e })
    if (await moved.isExisting().catch(() => false)) throw new Error('TC5646: Continue offline moved on to the passcode/OTP step')
    console.log(`[TC5646] offline: ${await this.screenTexts(15)}`)
    if (!(await this.offlineAlert.isExisting().catch(() => false))) throw new Error(`TC5646: no offline alert after Continue (banner only): ${await this.screenTexts(15)}`)
    await this.closeOfflineAlert()
    await loginPage.mobileInput.waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC5646: the mobile number screen closed after the offline alert' })
  }

  /** iOS: any offline message (alert, bar or inline text). */
  get offlineAnyIOS() {
    return $('-ios predicate string:(type IN {"XCUIElementTypeStaticText", "XCUIElementTypeTextView", "XCUIElementTypeAlert"}) AND (label CONTAINS[c] "internet" OR label CONTAINS[c] "offline" OR label CONTAINS[c] "Wi-Fi" OR label CONTAINS[c] "connection")')
  }

  private async closeOfflineAlertIOS() {
    const ok = $('-ios predicate string:type == "XCUIElementTypeButton" AND label IN {"OK", "Ok", "Close", "Dismiss", "Try again", "Retry"}')
    if (await ok.isExisting().catch(() => false)) await ok.click().catch(() => {})
    await browser.pause(800)
  }

  /**
   * Lead TC5646 (iOS 2.26): on the signed-out mobile number screen with the network off, Continue with a well-formed
   * number shows an offline message and the app stays on the mobile number screen (no passcode or OTP step).
   */
  async verifyLoginOfflineAlertIOS(number = '99123456') {
    const mobile = loginPage.mobileInput
    if (!(await mobile.waitForExist({ timeout: 30000 }).then(() => true).catch(() => false))) {
      await this.tap(loginPage.welcomeSignInBtn, 10000).catch(() => {})
    }
    await mobile.waitForExist({ timeout: 20000, timeoutMsg: 'TEST_PRECONDITION: the signed-out mobile number screen did not appear (iOS)' })
    await this.tap(mobile)
    await mobile.addValue(number)
    await browser.hideKeyboard().catch(() => {})
    await setBrowserStackNetwork('no-network')
    await browser.pause(4000)
    const cont = $('-ios predicate string:type == "XCUIElementTypeButton" AND (label == "Continue" OR name CONTAINS "button_continue")')
    await this.tap(cont, 10000)
    const moved = $('-ios predicate string:name BEGINSWITH "loginKeyPad_" OR name CONTAINS[c] "otp"')
    await browser.waitUntil(async () => (await this.offlineAnyIOS.isExisting().catch(() => false)) || (await moved.isExisting().catch(() => false)), {
      timeout: 25000, interval: 500, timeoutMsg: 'TC5646: Continue offline showed no offline message (iOS)',
    }).catch(async (e) => { console.log(`[TC5646] iOS screen: ${(await this.iosTexts()).slice(0, 15).join(' | ')}`); throw e })
    console.log(`[TC5646] iOS offline: ${(await this.iosTexts()).filter(Boolean).slice(0, 12).join(' | ')}`)
    if (await moved.isExisting().catch(() => false)) throw new Error('TC5646: Continue offline moved on to the passcode/OTP step (iOS)')
    await this.closeOfflineAlertIOS()
    await mobile.waitForExist({ timeout: 10000, timeoutMsg: 'TC5646: the mobile number screen closed after the offline message (iOS)' })
    await setBrowserStackNetwork('reset')
  }

  /**
   * Lead TC5647 (iOS 2.26): on the SMS code screen (a new applicant's number) with the network off, a typed code is not
   * accepted: an offline message shows and the code screen stays. The network is reset afterwards.
   */
  async verifySmsCodeOfflineIOS(otpInput: ReturnType<typeof $>) {
    await setBrowserStackNetwork('no-network')
    await browser.pause(4000)
    await otpInput.click().catch(() => {})
    await otpInput.addValue('123456')
    await browser.waitUntil(async () => this.offlineAnyIOS.isExisting().catch(() => false), {
      timeout: 25000, interval: 500, timeoutMsg: 'TC5647: a code typed offline showed no offline message (iOS)',
    }).catch(async (e) => { console.log(`[TC5647] iOS screen: ${(await this.iosTexts()).slice(0, 15).join(' | ')}`); throw e })
    console.log(`[TC5647] iOS offline on the code screen: ${(await this.iosTexts()).filter(Boolean).slice(0, 12).join(' | ')}`)
    await this.closeOfflineAlertIOS()
    if (!(await otpInput.isExisting().catch(() => false))) throw new Error('TC5647: the SMS code screen closed while offline (iOS)')
    await setBrowserStackNetwork('reset')
  }

  /**
   * Lead TC5668 (iOS 2.26): during onboarding (names screen) with the network off, Next shows an offline message and
   * the applicant stays on the step; once the network is back the step can continue.
   */
  async verifyOnboardingStepOfflineIOS(next: ReturnType<typeof $>, stepAnchor: ReturnType<typeof $>) {
    await setBrowserStackNetwork('no-network')
    await browser.pause(4000)
    await next.click().catch(() => {})
    await browser.waitUntil(async () => this.offlineAnyIOS.isExisting().catch(() => false), {
      timeout: 25000, interval: 500, timeoutMsg: 'TC5668: Next offline during onboarding showed no offline message (iOS)',
    }).catch(async (e) => { console.log(`[TC5668] iOS screen: ${(await this.iosTexts()).slice(0, 15).join(' | ')}`); throw e })
    console.log(`[TC5668] iOS offline during onboarding: ${(await this.iosTexts()).filter(Boolean).slice(0, 12).join(' | ')}`)
    await this.closeOfflineAlertIOS()
    if (!(await stepAnchor.isExisting().catch(() => false))) throw new Error('TC5668: the onboarding step was left while offline (iOS)')
    await setBrowserStackNetwork('reset')
    await browser.pause(5000)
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

  /**
   * Lead TC5444 (Android 2.28): with the network off, Upload Files on a transaction does not open the file picker;
   * the offline alert is shown instead. Starts on transaction details that offer Upload Files; nothing is uploaded.
   */
  async verifyAttachmentUploadBlockedOfflineAndroid() {
    const upload = $('//*[@text="Upload Files" or @content-desc="Upload Files"]')
    await upload.waitForExist({ timeout: 15000, timeoutMsg: 'TEST_PRECONDITION: the transaction has no Upload Files' })
    await setBrowserStackNetwork('no-network')
    await this.offlineBanner.waitForExist({ timeout: 30000, timeoutMsg: 'TEST_PRECONDITION: no offline banner after the network went off' })
    await upload.scrollIntoView().catch(() => undefined)
    await this.tap(upload)
    const picker = $('//*[contains(@resource-id,"com.android.documentsui") or contains(@resource-id,"com.google.android.documentsui") or @text="Take photo" or @text="Choose file" or @text="Gallery" or @text="Camera" or @text="Files" or @text="Browse"]')
    await browser.waitUntil(async () => (await this.offlineAlert.isExisting().catch(() => false)) || (await picker.isExisting().catch(() => false)), {
      timeout: 15000, interval: 500, timeoutMsg: 'TC5444: Upload Files offline showed neither the offline alert nor a picker',
    }).catch(async (e) => { console.log(`[TC5444] screen: ${await this.screenTexts()}`); throw e })
    if (await picker.isExisting().catch(() => false)) {
      console.log(`[TC5444] screen: ${await this.screenTexts()}`)
      await browser.back()
      throw new Error('TC5444: Upload Files opened the file picker while offline')
    }
    console.log(`[TC5444] offline alert: ${await this.offlineAlert.getText().catch(() => '')}`)
    await this.closeOfflineAlert()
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
  /** Lead TC5899 (iOS 2.26): tapping the card asks for the passcode; Back keeps the card masked. Nothing is typed. */
  async verifyCardDetailsStayHiddenWhenPasscodeCancelledIOS() {
    await $('~Cards').click()
    const masked = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label BEGINSWITH "** " OR label BEGINSWITH "·· ")')
    await masked.waitForExist({ timeout: 20000, timeoutMsg: 'TEST_PRECONDITION: the card shows no masked last four (iOS)' })
    const last4 = String(await masked.getAttribute('label'))
    const card = $('-ios predicate string:type == "XCUIElementTypeCell" AND name BEGINSWITH "card_item_" AND name != "card_item_addCard"')
    await card.click()
    await browser.pause(2000)
    const texts = async () => [...String(await browser.getPageSource()).matchAll(/<XCUIElementType(?:StaticText|Button) [^>]*?label="([^"]*)"/g)].map((m) => m[1])
    const prompt = $('-ios predicate string:label CONTAINS[c] "passcode"')
    if (!(await prompt.waitForExist({ timeout: 15000 }).then(() => true).catch(() => false))) {
      throw new Error(`TC5899: tapping the card did not ask for the passcode (iOS): ${(await texts()).slice(0, 25).join(' | ')}`)
    }
    console.log(`[TC5899] iOS prompt: ${(await texts()).slice(0, 15).join(' | ')}`)
    // iOS 2.26 shows "Current Passcode" with no visible Back button; it is left with the back gesture or a swipe down.
    const back = $('-ios predicate string:type == "XCUIElementTypeButton" AND (label IN {"Back", "close", "Close", "Cancel"} OR name IN {"Back", "close", "Close", "Cancel"})')
    const { width, height } = await browser.getWindowSize()
    const ways: Array<[string, () => Promise<unknown>]> = [
      ['Back button', async () => { if (await back.isExisting().catch(() => false)) await back.click() }],
      ['back gesture from the left edge', () => browser.execute('mobile: dragFromToForDuration', { fromX: 8, fromY: Math.round(height * 0.5), toX: Math.round(width * 0.8), toY: Math.round(height * 0.5), duration: 0.2 })],
      ['swipe down', () => browser.execute('mobile: dragFromToForDuration', { fromX: Math.round(width / 2), fromY: Math.round(height * 0.12), toX: Math.round(width / 2), toY: Math.round(height * 0.85), duration: 0.2 })],
    ]
    let closedBy = ''
    for (const [name, act] of ways) {
      await act().catch(() => {})
      if (await prompt.waitForExist({ timeout: 4000, reverse: true }).then(() => true).catch(() => false)) { closedBy = name; break }
    }
    if (!closedBy) throw new Error('TC5899: the passcode prompt could not be left without a passcode (no Back, back gesture or swipe down) (iOS)')
    console.log(`[TC5899] iOS passcode prompt closed by ${closedBy}`)
    await masked.waitForExist({ timeout: 10000, timeoutMsg: 'TC5899: the card is not shown masked after cancelling the passcode (iOS)' })
    const full = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label MATCHES "^[0-9 ]{19}$"')
    if (await full.isExisting().catch(() => false)) throw new Error('TC5899: the full card number is shown after cancelling the passcode (iOS)')
    console.log(`[TC5899] iOS card stays masked (${last4}) after cancelling the passcode`)
  }

  /**
   * Lead TC5897 (iOS 2.26): after the passcode was entered for the card details, tapping the card again within 2 minutes
   * goes straight to the one-time code step without asking for the passcode. The code is never typed: the Verification
   * screen is closed both times and the card stays masked.
   */
  async verifyCardPasscodeNotAskedAgainIOS(passcode: string) {
    await $('~Cards').click()
    const card = $('-ios predicate string:type == "XCUIElementTypeCell" AND name BEGINSWITH "card_item_" AND name != "card_item_addCard"')
    await card.waitForExist({ timeout: 20000, timeoutMsg: 'TEST_PRECONDITION: no card on the Cards tab (iOS)' })
    const texts = async () => [...new Set([...String(await browser.getPageSource().catch(() => '')).matchAll(/<XCUIElementType(?:StaticText|Button) [^>]*?(?:label|name)="([^"]{1,80})"/g)].map((m) => m[1]))]
      .map((t) => t.replace(/\+[\d ]{6,}(\d{4})/, '+… $1'))
    const prompt = $('-ios predicate string:label == "Enter your passcode to view card details"')
    const codeStep = $('-ios predicate string:label == "Verification" OR label BEGINSWITH "Enter the 6-digit code"')
    const close = $('-ios predicate string:type == "XCUIElementTypeButton" AND (label == "close" OR name == "close")')
    const masked = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label BEGINSWITH "** " OR label BEGINSWITH "·· ")')
    const leaveCodeStep = async (tc: string) => {
      await close.waitForExist({ timeout: 10000, timeoutMsg: `${tc}: the one-time code step has no close button (iOS)` })
      await close.click()
      await masked.waitForExist({ timeout: 15000, timeoutMsg: `${tc}: closing the code step did not return to the masked card (iOS)` })
    }

    await card.click()
    await prompt.waitForExist({ timeout: 15000, timeoutMsg: 'TC5897: the first tap on the card did not ask for the passcode (iOS)' })
    for (const d of passcode) {
      await $(`-ios predicate string:(type == "XCUIElementTypeButton" OR type == "XCUIElementTypeStaticText") AND label == "${d}"`).click()
      await browser.pause(250)
    }
    const checkedAt = Date.now()
    await codeStep.waitForExist({ timeout: 20000, timeoutMsg: 'TC5897: the passcode did not lead to the one-time code step (iOS)' })
    console.log(`[TC5897] iOS after the passcode: ${(await texts()).slice(0, 8).join(' | ')}`)
    await leaveCodeStep('TC5897')

    await card.click()
    await browser.waitUntil(async () => (await prompt.isExisting().catch(() => false)) || (await codeStep.isExisting().catch(() => false)), {
      timeout: 15000, interval: 500, timeoutMsg: 'TC5897: the second tap on the card opened neither the passcode nor the code step (iOS)',
    })
    const seconds = Math.round((Date.now() - checkedAt) / 1000)
    console.log(`[TC5897] iOS second tap after ${seconds} s: ${(await texts()).slice(0, 8).join(' | ')}`)
    if (seconds >= 120) throw new Error(`TC5897: the second tap came ${seconds} s after the passcode, outside the 2-minute window`)
    if (await prompt.isExisting().catch(() => false)) throw new Error(`TC5897: the passcode was asked again ${seconds} s after it was entered (iOS)`)
    await leaveCodeStep('TC5897')
    const full = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label MATCHES "^[0-9 ]{19}$"')
    if (await full.isExisting().catch(() => false)) throw new Error('TC5897: the full card number is shown without the one-time code (iOS)')
  }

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

  /**
   * Lead TC6026 / TC6099 (Android 2.28): switching between Wi-Fi and mobile data while the app is in use keeps it
   * working. On Home the BrowserStack network goes to a 4G profile, Transactions (View All) loads its list and the Cards
   * and Pay tabs open; then back to Wi-Fi (reset) and Home, Transactions and Cards load again. No offline banner or alert.
   */
  async verifyNetworkSwitchKeepsAppWorkingAndroid() {
    const { default: tx } = await import('./TransactionsPage')
    const page = new tx()
    const texts = async () => [...String(await browser.getPageSource().catch(() => '')).matchAll(/ text="([^"]{2,60})"/g)].map((m) => m[1])
    const amountsShown = async () => (await texts()).filter((t) => /^[+-]\s?(€|\$|£)/.test(t)).length
    const noOffline = async (where: string) => {
      if (await this.offlineBanner.isExisting().catch(() => false)) throw new Error(`TC6099: the offline banner is shown ${where} (Android)`)
      if (await this.offlineAlert.isExisting().catch(() => false)) throw new Error(`TC6099: an offline alert is shown ${where} (Android)`)
    }
    const round = async (label: string) => {
      await HomeScreenPage.waitForHomeLoaded()
      await page.tapShowAll()
      await page.verifyTransactionsScreen()
      await browser.waitUntil(async () => (await amountsShown()) >= 2, { timeout: 30000, interval: 1000, timeoutMsg: `TC6099: Transactions listed no amounts on ${label} (Android)` })
      const n = await amountsShown()
      await noOffline(`on Transactions with ${label}`)
      await browser.back()
      await browser.pause(1500)
      // A business account's Pay tab is the Bank Transfer form itself (no pay_screen id).
      for (const [tab, id, root] of [['Cards', 'navigation_button_cards', '//*[contains(@resource-id,"cards_screen")]'], ['Pay', 'navigation_button_pay', '//*[contains(@resource-id,"pay_screen") or @text="Review Payment" or @text="Select a Beneficiary"]']]) {
        await $(`//*[contains(@resource-id,"${id}")]`).click()
        await $(root).waitForExist({ timeout: 30000, timeoutMsg: `TC6099: the ${tab} tab did not open with ${label} (Android)` })
        await browser.pause(1500)
        await noOffline(`on ${tab} with ${label}`)
      }
      console.log(`[Offline] TC6099 ${label}: Transactions listed ${n} amounts, Cards and Pay opened`)
      await $('//*[contains(@resource-id,"navigation_button_home")]').click().catch(() => {})
      await browser.pause(1500)
    }
    try {
      await HomeScreenPage.waitForHomeLoaded()
      await setBrowserStackNetwork('4g-lte-good')
      await round('mobile data (4G)')
      await setBrowserStackNetwork('reset')
      await round('Wi-Fi again')
    } finally {
      await setBrowserStackNetwork('reset').catch(() => {})
    }
  }

  /**
   * Lead TC6028 (Android 2.28): with no mobile data for the app (BrowserStack no-network) Home shows the offline banner,
   * keeps its balance, and Add Funds is refused with the offline alert; once data is back the banner clears and Add Funds
   * opens the deposit methods (closed again with Back).
   */
  async verifyMobileDataOffAndroid() {
    await HomeScreenPage.waitForHomeLoaded()
    const balance = $('//*[contains(@resource-id,"home_screen")]//android.widget.TextView[starts-with(@text,"€") or starts-with(@text,"$") or starts-with(@text,"£")]')
    await balance.waitForExist({ timeout: 15000, timeoutMsg: 'TEST_PRECONDITION: Home shows no wallet balance' })
    const before = await balance.getText()
    try {
      await this.verifyAddFundsBlockedOfflineAndroid()
      const after = await balance.getText().catch(() => '')
      if (after !== before) throw new Error(`TC6028: with no data Home lost its balance ("${before}" -> "${after}")`)
      console.log(`[Offline] TC6028 no data: banner + offline alert on Add Funds; balance kept ${before}`)
    } finally {
      await setBrowserStackNetwork('reset')
    }
    await browser.back().catch(() => {})
    await browser.waitUntil(async () => !(await this.offlineBanner.isExisting().catch(() => false)), { timeout: 45000, interval: 1000, timeoutMsg: 'TC6028: the offline banner stayed after data came back' })
    await HomeScreenPage.waitForHomeLoaded()
    await this.tap($('//*[contains(@resource-id,"home_button_addFunds")]'))
    const methods = await $('//*[contains(@resource-id,"addFunds_card_cardTopUp") or contains(@text,"Deposit by Card") or contains(@text,"Card Deposit")]').waitForExist({ timeout: 20000 }).then(() => true).catch(() => false)
    console.log(`[Offline] TC6028 data back: Add Funds opened the deposit methods=${methods}; ${await this.screenTexts(15)}`)
    if (!methods) throw new Error('TC6028: Add Funds did not open once data came back')
    await browser.back().catch(() => {})
  }

  /**
   * Lead TC5674 (Android 2.28): the connection drops while a request is in progress. Wallet Details (IBAN, bank) is
   * tapped and the network is cut at once: the app must stay in the foreground and say it is offline (banner or alert),
   * not hang without a message. Back online the banner clears and Home works again.
   */
  async verifyConnectionLostDuringRequestAndroid() {
    await HomeScreenPage.waitForHomeLoaded()
    const details = $('//*[contains(@resource-id,"home_button_walletDetails")]')
    await details.waitForExist({ timeout: 15000, timeoutMsg: 'TEST_PRECONDITION: Home has no wallet Details button' })
    let told = false
    let shown = ''
    try {
      await this.tap(details)
      await setBrowserStackNetwork('no-network')
      await browser.waitUntil(async () => {
        told = (await this.offlineBanner.isExisting().catch(() => false)) || (await this.offlineAlert.isExisting().catch(() => false))
        return told
      }, { timeout: 30000, interval: 1000 }).catch(() => {})
      shown = await this.screenTexts(25)
      const pkg = String(await browser.getCurrentPackage().catch(() => ''))
      console.log(`[Offline] TC5674 request cut: offline message=${told}; package ${pkg}; ${shown}`)
      if (!pkg.includes('moneybase')) throw new Error(`TC5674: the app left the foreground when the connection dropped (package ${pkg})`)
      if (!told) throw new Error(`TC5674: no offline message after the connection dropped during a request: ${shown}`)
    } finally {
      await setBrowserStackNetwork('reset')
    }
    const ok = $('//*[@text="OK" or @text="Ok" or @text="Close" or @text="Dismiss"]')
    if (await ok.isExisting().catch(() => false)) await ok.click().catch(() => {})
    await browser.waitUntil(async () => !(await this.offlineBanner.isExisting().catch(() => false)), { timeout: 45000, interval: 1000, timeoutMsg: 'TC5674: the offline banner stayed after the connection came back' })
    for (let i = 0; i < 3 && !(await $('//*[contains(@resource-id,"home_screen")]').isExisting().catch(() => false)); i++) {
      await browser.back().catch(() => {})
      await browser.pause(1500)
    }
    await HomeScreenPage.waitForHomeLoaded()
    console.log('[Offline] TC5674 back online: banner cleared, Home loaded')
  }
}

export default new OfflinePage()
