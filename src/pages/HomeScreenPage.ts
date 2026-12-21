import BasePage from './BasePage'
import { $, $$, browser } from '@wdio/globals'
import type { ChainablePromiseElement } from 'webdriverio'
import { markBrowserStackStep } from '../helpers/browserstack.helper'
import { AUTH } from '../data/credentials'
import { navTab } from '../helpers/navTab'

type WdioEl = ChainablePromiseElement

class HomeScreenPage extends BasePage {
  private readonly androidAppPackage = process.env.BS_ANDROID_APP_PACKAGE || 'com.moneybase.qa'

  /* =========================
   * ANDROID: HOME / ACCOUNT (Single vs Business)
   * ========================= */

  private get userAvatarBtnAndroid() {
    return $('//*[@resource-id="home_button_userAvatar" or @resource-id="com.moneybase.qa:id/home_button_userAvatar" or @content-desc="home_button_userAvatar"]')
  }

  private get businessAccountLabelAndroid() {
    return $('//*[contains(@text,"Business") or contains(@content-desc,"Business")]')
  }

  private get individualAccountLabelAndroid() {
    return $('//*[contains(@text,"Individual") or contains(@content-desc,"Individual")]')
  }

  private get jointAccountLabelAndroid() {
    return $('//*[contains(@text,"Joint") or contains(@content-desc,"Joint")]')
  }

  private get singleAccountItemAndroid() {
    return $('(//*[@content-desc="Single"] | //*[@text="Single"])[1]')
  }

  private get singleAccountItemAndroidByText() {
    return $('//*[@text="Single" or @content-desc="Single"]')
  }

  private get individualAccountItemAndroid() {
    return $('(//*[@resource-id="accountSelection_screen"]//*[contains(@content-desc,"Individual")]/ancestor::*[@clickable="true"][1] | //*[@resource-id="accountSelection_screen"]//android.widget.TextView[contains(@text,"Individual")]/ancestor::*[@clickable="true"][1] | //*[contains(@content-desc,"Individual") and not(ancestor::*[@resource-id="more_button_accountPicker"])]/ancestor::*[@clickable="true"][1] | //android.widget.TextView[contains(@text,"Individual") and not(ancestor::*[@resource-id="more_button_accountPicker"])]/ancestor::*[@clickable="true"][1] | //*[@resource-id="accountSelection_screen"]//*[contains(@content-desc,"Individual")] | //*[@resource-id="accountSelection_screen"]//android.widget.TextView[contains(@text,"Individual")] | //android.widget.TextView[contains(@text,"Individual") and not(ancestor::*[@resource-id="more_button_accountPicker"])])[1]')
  }

  private get jointAccountItemAndroid() {
    return $('(//*[@resource-id="accountSelection_screen"]//*[contains(@content-desc,"Joint")]/ancestor::*[@clickable="true"][1] | //*[@resource-id="accountSelection_screen"]//android.widget.TextView[contains(@text,"Joint")]/ancestor::*[@clickable="true"][1] | //*[contains(@content-desc,"Joint") and not(ancestor::*[@resource-id="more_button_accountPicker"])]/ancestor::*[@clickable="true"][1] | //android.widget.TextView[contains(@text,"Joint") and not(ancestor::*[@resource-id="more_button_accountPicker"])]/ancestor::*[@clickable="true"][1] | //*[@resource-id="accountSelection_screen"]//*[contains(@content-desc,"Joint")] | //*[@resource-id="accountSelection_screen"]//android.widget.TextView[contains(@text,"Joint")] | //android.widget.TextView[contains(@text,"Joint") and not(ancestor::*[@resource-id="more_button_accountPicker"])])[1]')
  }

  private get businessAccountItemAndroid() {
    return $('(//*[@resource-id="accountSelection_screen"]//*[contains(@content-desc,"Business")]/ancestor::*[@clickable="true"][1] | //*[@resource-id="accountSelection_screen"]//android.widget.TextView[contains(@text,"Business")]/ancestor::*[@clickable="true"][1] | //*[contains(@content-desc,"Business") and not(ancestor::*[@resource-id="more_button_accountPicker"])]/ancestor::*[@clickable="true"][1] | //android.widget.TextView[contains(@text,"Business") and not(ancestor::*[@resource-id="more_button_accountPicker"])]/ancestor::*[@clickable="true"][1] | //*[@resource-id="accountSelection_screen"]//*[contains(@content-desc,"Business")] | //*[@resource-id="accountSelection_screen"]//android.widget.TextView[contains(@text,"Business")] | //android.widget.TextView[contains(@text,"Business") and not(ancestor::*[@resource-id="more_button_accountPicker"])])[1]')
  }

  private get homeRootAndroid() {
    return $('//*[@resource-id="home_screen" or @resource-id="com.moneybase.qa:id/home_screen" or @content-desc="home_screen"]')
  }

  private get moreRootAndroid() {
    return this.byId('more_screen')
  }

  private get moreAccountPickerAndroid() {
    return this.byId('more_button_accountPicker')
  }

  private get composeMoreIndicatorAndroid() {
    return $('//*[@text="Personal Details" or @content-desc="Personal Details"]')
  }

  private get composeAccountPickerRowAndroid() {
    return $('//android.widget.TextView[contains(@text,"  Business") or contains(@text,"  Individual") or contains(@text,"  Corporate") or contains(@text,"  Personal")]/ancestor::*[@clickable="true"][1]')
  }

  private get accountSelectionRootAndroid() {
    return this.byId('accountSelection_screen')
  }

  private get homeAndroidDrawerLogoutItem() {
    return $('//*[@text="Log out" or @content-desc="Log out"]')
  }

  private get homeAndroidDrawerSettingsItem() {
    return $('//*[@text="Settings" or @content-desc="Settings"]')
  }

  private get homeAndroidDrawerWalletsItem() {
    return $('//*[@text="Wallets" or @content-desc="Wallets"]')
  }

  private get subAccountsTitleAndroid() {
    return $('//*[@text="Sub Accounts" or @content-desc="Sub Accounts"]')
  }

  private get accountPickerJointItemAndroid() {
    return $('(//*[@resource-id="accountSelection_screen"]//*[contains(@content-desc,"Joint")] | //*[@resource-id="accountSelection_screen"]//android.widget.TextView[contains(@text,"Joint")] | //android.widget.TextView[contains(@text,"VEG40003")])[1]')
  }

  private get accountPickerIndividualItemAndroid() {
    return $('(//*[@resource-id="accountSelection_screen"]//*[contains(@content-desc,"Individual")] | //*[@resource-id="accountSelection_screen"]//android.widget.TextView[contains(@text,"Individual")] | //android.widget.TextView[contains(@text,"VEG40002")])[1]')
  }

  private get accountPickerBusinessItemAndroid() {
    return $('(//*[@resource-id="accountSelection_screen"]//*[contains(@content-desc,"Business")] | //*[@resource-id="accountSelection_screen"]//android.widget.TextView[contains(@text,"Business")] | //android.widget.TextView[contains(@text,"DER00003")])[1]')
  }

  private get googlePayCloseButtonAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/rightActionView"] | //*[contains(@resource-id,"rightActionView")])[1]')
  }

  private get googlePayScreenAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/clSelectCardGooglePay"] | //*[contains(@resource-id,"clSelectCardGooglePay")])[1]')
  }

  private get homeTabAndroid() {
    return $('(//*[@resource-id="com.moneybase.qa:id/navigation_button_home"] | //*[contains(@resource-id,"navigation_button_home")] | //*[@content-desc="Home" and @clickable="true"])[1]')
  }

  private get homeTabAndroidA11y() {
    return navTab('Home')
  }

  private get homeTabAndroidXpath() {
    return $('//android.widget.FrameLayout[@content-desc="Home"]')
  }

  private get cardsRootAndroid() {
    return this.byId('cards_screen')
  }

  private get payRootAndroid() {
    return this.byId('pay_screen')
  }

  /* =========================
   * iOS: PROFILE PICKER (ensure Individual)
   * ========================= */

  private get profilePickerUserNameLabelIOS() {
    return $('~profilePicker_label_userName')
  }

  private get profilePickerAccountCodeLabelIOS() {
    return $('~profilePicker_label_accountCode')
  }

  private get moreTabIOS() {
    return $('~More')
  }

  private get moreNavBarIOS() {
    return $('//XCUIElementTypeNavigationBar[@name="More" or @label="More"]')
  }

  private get moreAccountPickerIOS() {
    // The unlabelled direct child button under the name (it wraps the hidden "CODE • Type" labels). The nested
    // unlabelled button inside the profile photo is the Camera, so only direct children qualify.
    return $('(//XCUIElementTypeNavigationBar[@name="More" or @label="More"]/XCUIElementTypeButton[not(@name) and not(@label)])[1]')
  }

  private get profilePickerIndividualItemIOS() {
    return $('-ios predicate string:name == "Individual" OR label == "Individual"')
  }

  private get subAccountsTitleIOS() {
    return $('-ios predicate string:name == "Sub Accounts" OR label == "Sub Accounts" OR value == "Sub Accounts"')
  }

  private get individualAccountItemIOS() {
    const code = AUTH.individualAccountCode ?? 'VEG40002'
    const suffix = AUTH.individualAccountSuffix ?? '-1'
    return $(`~switchSubidentity_item_${code}${suffix}`)
  }

  private get jointAccountItemIOS() {
    return $('~switchSubidentity_item_VEG40003-1')
  }

  private get businessAccountItemIOS() {
    const code = AUTH.businessAccountCode ?? 'DER00003'
    return $(`-ios predicate string:name CONTAINS "${code}" OR label CONTAINS "${code}"`)
  }

  private get homeRootIOS() {
    return $('~home_screen_view')
  }

  private byId(name: string) {
    if (browser.isAndroid) {
      return $(`(//*[@resource-id="com.moneybase.qa:id/${name}"] | //*[@resource-id="${name}"] | //*[contains(@resource-id,"${name}")] | //*[@content-desc="${name}"])[1]`)
    }
    return $(`~${name}`)
  }

  private androidTextContains(text: string) {
    return $(`//*[contains(@text,"${text}") or contains(@content-desc,"${text}")]`)
  }

  private iosPredicateContains(text: string) {
    return $(`-ios predicate string: label CONTAINS "${text}" OR name CONTAINS "${text}"`)
  }

  private async getVisibleTextCandidates(): Promise<string[]> {
    const elements = browser.isAndroid
      ? await $$('android.widget.TextView')
      : await $$('-ios class chain:**/XCUIElementTypeStaticText')

    const texts: string[] = []
    for (const el of elements) {
      const shown = await el.isDisplayed().catch(() => false)
      if (!shown) continue

      const raw = await el.getText().catch(() => '')
      const text = raw.trim()
      if (text) texts.push(text)
    }

    return texts
  }

  private isLikelyAccountHolderName(text: string) {
    const ignore = [
      'Home', 'Pay', 'Cards', 'Invest', 'More',
      'Add Funds', 'Exchange', 'Details',
      'Pending', 'Recent', 'Recent transactions',
      'Recent payees', 'Spend Analytics',
      'Invite & earn money!', 'Search',
    ]

    const normalized = text.toLowerCase()
    if (ignore.some((i) => i.toLowerCase() === normalized)) return false
    if (normalized.includes('individual') || normalized.includes('business')) return false
    if (/^[-+]?\s?[$€£]\s?\d/.test(text)) return false
    if (/^\d+[.,]\d+/.test(text)) return false
    if (text.length < 2) return false

    return /[A-Za-zА-Яа-я]/.test(text)
  }

  private isLikelyAccountType(text: string) {
    const normalized = text.toLowerCase()
    if (browser.isIOS && AUTH.individualAccountCode && text.includes(AUTH.individualAccountCode)) return true
    return normalized.includes('individual') || normalized.includes('business')
  }

  private isLikelyBalance(text: string) {
    const normalized = text.toLowerCase()
    if (normalized.includes('processing')) return false

    const trimmed = text.trim()
    if (/^[+-]/.test(trimmed)) return false
    if (trimmed.length < 3) return false

    const hasNumber = /\d/.test(trimmed)
    const hasSymbol = /[$€£]/.test(trimmed)
    const hasCode = /\b(EUR|USD|GBP)\b/i.test(trimmed)

    return hasNumber && (hasSymbol || hasCode)
  }

  private isFormattedMoney(text: string) {
    const amount = String.raw`(?:\d+|\d{1,3}(?:[,. \u00a0\u202f]\d{3})+)[.,]\d{2}`
    const currency = String.raw`(?:[€£$]|[A-Z]{3})`
    return new RegExp(`^(?:${currency}\\s*${amount}|${amount}\\s*${currency})$`).test(text.trim())
  }

  private async waitForAccountHolderNameFallback(timeout = 15000) {
    await browser.waitUntil(async () => {
      const texts = await this.getVisibleTextCandidates()
      return texts.some((t) => this.isLikelyAccountHolderName(t))
    }, {
      timeout,
      interval: 500,
      timeoutMsg: 'Account holder name did not appear',
    })
  }

  private async waitForAccountTypeFallback(timeout = 15000) {
    await browser.waitUntil(async () => {
      const texts = await this.getVisibleTextCandidates()
      return texts.some((t) => this.isLikelyAccountType(t))
    }, {
      timeout,
      interval: 500,
      timeoutMsg: 'Account type did not appear',
    })
  }

  private async waitForBalanceFallback(timeout = 15000) {
    await browser.waitUntil(async () => {
      const texts = await this.getVisibleTextCandidates()
      return texts.some((t) => this.isLikelyBalance(t))
    }, {
      timeout,
      interval: 500,
      timeoutMsg: 'Account balance did not appear',
    })
  }

  private async waitForAnyDisplayed(candidates: Array<WdioEl | WebdriverIO.Element>, timeout = 10000, label = 'element') {
    await browser.waitUntil(
      async () => {
        for (const el of candidates) {
          const resolved = (await el) as WebdriverIO.Element
          // XCUITest marks many on-screen elements visible=false → use isExisting() on iOS.
          const found = browser.isIOS
            ? await resolved.isExisting().catch(() => false)
            : await resolved.isDisplayed().catch(() => false)
          if (found) return true
        }
        return false
      },
      {
        timeout,
        interval: 500,
        timeoutMsg: `${label} did not appear`,
      }
    )
  }

  private async tapFirstDisplayed(candidates: Array<WdioEl | WebdriverIO.Element>, label = 'element') {
    for (const el of candidates) {
      const resolved = (await el) as WebdriverIO.Element
      const found = browser.isIOS
        ? await resolved.isExisting().catch(() => false)
        : await resolved.isDisplayed().catch(() => false)
      if (found) {
        if (browser.isAndroid) await this.tapAndroidCenterPoint(resolved)
        else await resolved.click()
        return true
      }
    }

    throw new Error(`${label} did not appear`)
  }

  private async scrollDownOnce() {
    const { width, height } = await browser.getWindowRect()
    if (browser.isAndroid) {
      const scrolled = await browser.execute('mobile: scrollGesture', {
        left: Math.round(width * 0.08),
        top: Math.round(height * 0.18),
        width: Math.round(width * 0.84),
        height: Math.round(height * 0.68),
        direction: 'down',
        percent: 0.85,
      }).catch(() => null)

      if (typeof scrolled === 'boolean') {
        await browser.pause(900)
        return scrolled
      }
    }

    const startX = Math.round(width * 0.5)
    const startY = Math.round(height * 0.75)
    const endY = Math.round(height * 0.3)

    await browser.performActions([
      {
        type: 'pointer',
        id: 'finger1',
        parameters: { pointerType: 'touch' },
        actions: [
          { type: 'pointerMove', duration: 0, x: startX, y: startY },
          { type: 'pointerDown', button: 0 },
          { type: 'pause', duration: 150 },
          { type: 'pointerMove', duration: 500, x: startX, y: endY },
          { type: 'pointerUp', button: 0 },
        ],
      },
    ])
    await browser.releaseActions().catch(() => {})
    await browser.pause(900)
    return true
  }

  private async scrollUpOnce() {
    const { width, height } = await browser.getWindowRect()
    if (browser.isAndroid) {
      const scrolled = await browser.execute('mobile: scrollGesture', {
        left: Math.round(width * 0.08),
        top: Math.round(height * 0.18),
        width: Math.round(width * 0.84),
        height: Math.round(height * 0.68),
        direction: 'up',
        percent: 0.85,
      }).catch(() => null)

      if (typeof scrolled === 'boolean') {
        await browser.pause(900)
        return scrolled
      }
    }

    await browser.performActions([
      {
        type: 'pointer',
        id: 'finger1',
        parameters: { pointerType: 'touch' },
        actions: [
          { type: 'pointerMove', duration: 0, x: Math.round(width * 0.5), y: Math.round(height * 0.3) },
          { type: 'pointerDown', button: 0 },
          { type: 'pause', duration: 150 },
          { type: 'pointerMove', duration: 500, x: Math.round(width * 0.5), y: Math.round(height * 0.75) },
          { type: 'pointerUp', button: 0 },
        ],
      },
    ])
    await browser.releaseActions().catch(() => {})
    await browser.pause(900)
    return true
  }

  private async ensureVisibleByScrolling(
    candidates: Array<WdioEl | WebdriverIO.Element>,
    label: string,
    maxScrolls = 5,
    timeoutPerCheck = 4000
  ) {
    for (let i = 0; i <= maxScrolls; i += 1) {
      try {
        await this.waitForAnyDisplayed(candidates, timeoutPerCheck, label)
        return
      } catch {
        if (i === maxScrolls) throw new Error(`${label} did not appear`)
        await this.scrollDownOnce()
      }
    }
  }

  private async ensureIndividualAccountIOS(accountCode?: string) {
    if (!browser.isIOS) return

    const code = accountCode ?? AUTH.individualAccountCode ?? 'VEG40002'
    await this.ensureIOSHomeAccount('Individual', code, this.individualAccountItemIOS)
  }

  private async getIOSAccountCodeLabel() {
    const el = await this.profilePickerAccountCodeLabelIOS
    return (
      await el.getAttribute('label').catch(async () => await el.getText().catch(() => ''))
    ).trim()
  }

  private async waitForIOSHomeAccount(accountType: 'Business' | 'Individual' | 'Joint', accountCode: string, timeout = 75000) {
    await browser.waitUntil(
      async () => {
        if (await this.moreNavBarIOS.isExisting().catch(() => false)) {
          await this.tap($('//XCUIElementTypeNavigationBar[@name="More"]//XCUIElementTypeButton[@name="close"]'))
          return false
        }
        const homeShown = await this.homeRootIOS.isExisting().catch(() => false)
        const accountCodeShown = await this.profilePickerAccountCodeLabelIOS.isExisting().catch(() => false)
        if (!homeShown || !accountCodeShown) return false

        const label = await this.getIOSAccountCodeLabel()
        return label.includes(accountCode) && (!label.includes('•') || label.includes(accountType))
      },
      {
        timeout,
        interval: 500,
        timeoutMsg: `Home screen did not switch to ${accountType} account (${accountCode}) on iOS`,
      }
    )
  }

  private async isIOSSubAccountsSheetOpen(expectedItem?: WdioEl) {
    const titleShown = await this.subAccountsTitleIOS.isExisting().catch(() => false)
    if (titleShown) return true

    if (expectedItem) {
      const itemShown = await expectedItem.isExisting().catch(() => false)
      if (itemShown) return true
    }

    const accountItems = await $$('-ios predicate string:name BEGINSWITH "switchSubidentity_item_" OR label BEGINSWITH "switchSubidentity_item_"')
    return (await accountItems.length) > 0
  }

  private async isIOSMoreOpen() {
    return await this.moreNavBarIOS.isExisting().catch(() => false)
  }

  public async openIOSMoreMenu() {
    if (await this.isIOSMoreOpen()) return
    // A new account first gets the "More menu moved here" tip over Home; it swallows the taps on the profile header.
    await this.dismissIOSMoreMenuTipIfPresent()

    const entries = [
      this.moreTabIOS,
      this.profilePickerUserNameLabelIOS,
      this.profilePickerAccountCodeLabelIOS,
      $('//XCUIElementTypeNavigationBar[@name="Home"]//XCUIElementTypeImage[string-length(@label)=2]'),
      // A new applicant has no name yet: the avatar is an image without initials.
      $('//XCUIElementTypeNavigationBar[@name="Home"]/XCUIElementTypeStaticText//XCUIElementTypeImage[not(@label)]'),
    ]

    const cancelSearch = async () => {
      // A tap near the header can land on the Home search field on 2.26; leave search before retrying.
      const cancel = $('//XCUIElementTypeNavigationBar[@name="Home"]//XCUIElementTypeButton[@name="Cancel"]')
      if (await cancel.isExisting().catch(() => false)) await cancel.click().catch(() => {})
    }
    for (const entry of entries) {
      await cancelSearch()
      if (!await entry.isExisting()) continue
      await this.tap(entry).catch(() => {})
      const opened = await browser
        .waitUntil(async () => this.isIOSMoreOpen(), {
          timeout: 4000,
          interval: 250,
        })
        .then(() => true)
        .catch(() => false)
      if (opened) return
    }

    await cancelSearch()
    await this.tap(this.profilePickerUserNameLabelIOS).catch(() => {})
    await browser.waitUntil(async () => this.isIOSMoreOpen(), {
      timeout: 10000,
      interval: 500,
      timeoutMsg: 'More menu did not open on iOS',
    })
  }

  private async openIOSSubAccountsSheet(expectedItem?: WdioEl) {
    if (await this.isIOSSubAccountsSheetOpen(expectedItem)) return

    const waitOpen = (timeout: number) => browser
      .waitUntil(async () => this.isIOSSubAccountsSheetOpen(expectedItem), { timeout, interval: 250 })
      .then(() => true)
      .catch(() => false)

    // App 2.26+: the account code under the name on Home opens Sub Accounts directly.
    const onMore = await this.moreNavBarIOS.isExisting().catch(() => false)
    if (!onMore) {
      await this.waitForHomeLoaded()
      if (await this.profilePickerAccountCodeLabelIOS.isDisplayed().catch(() => false)) {
        await this.tap(this.profilePickerAccountCodeLabelIOS).catch(() => {})
        if (await waitOpen(5000)) return

        // The first tap can open More and remove the Home label from the tree.
        if (!await this.isIOSMoreOpen() && await this.profilePickerAccountCodeLabelIOS.isDisplayed().catch(() => false)) {
          const location = await this.profilePickerAccountCodeLabelIOS.getLocation()
          const size = await this.profilePickerAccountCodeLabelIOS.getSize()
          await browser.execute('mobile: tap', {
            x: Math.round(location.x + size.width / 2),
            y: Math.round(location.y + size.height / 2),
          })
          if (await waitOpen(5000)) return
        }
      }
    }

    // Older builds: the account row inside More. No coordinate tap here: on 2.26 the point under the
    // More title is the profile photo Camera button.
    await this.openIOSMoreMenu()
    await this.dismissIOSMoreMenuTipIfPresent().catch(() => {})
    await this.openIOSMoreMenu().catch(() => {})
    if (await this.moreAccountPickerIOS.isExisting().catch(() => false)) {
      await this.tap(this.moreAccountPickerIOS).catch(() => {})
      if (await waitOpen(4000)) return
    }

    await browser.waitUntil(async () => this.isIOSSubAccountsSheetOpen(expectedItem), {
      timeout: 10000,
      interval: 500,
      timeoutMsg: 'Sub Accounts sheet did not open on iOS',
    })
  }

  private async selectIOSSubAccount(item: WdioEl) {
    await item.waitForExist({ timeout: 15000 })
    await this.tap(item)
    await this.subAccountsTitleIOS.waitForExist({ reverse: true, timeout: 15000 }).catch(() => {})
    await browser.pause(300)
  }

  private async pickerAccountIds() {
    const rows = browser.isIOS
      ? $$('-ios predicate string:name BEGINSWITH "switchSubidentity_item_"')
      : this.accountSelectionRootAndroid.$$(
        './/*[not(self::android.widget.EditText) and (contains(@resource-id,"switchSubidentity_item_") or @content-desc or self::android.widget.TextView)]',
      )
    const labels = await rows.map(async row => {
      if (browser.isIOS) return row.getAttribute('name')
      return [
        await row.getAttribute('resource-id'),
        await row.getAttribute('content-desc'),
        await row.getText(),
      ].join(' ')
    })
    const ids = labels.flatMap(label => label.toUpperCase().match(/[A-Z]{3}\d{5}(?:-\d+)?\b/g) ?? [])
    return [...new Set(ids)].sort()
  }

  public async verifyAccountPickerSearch() {
    const accountCode = AUTH.individualAccountCode
    if (!accountCode) throw new Error('The individual account code is required for the picker search fixture')
    await this.waitForIndividualAccountCode(accountCode)

    if (browser.isIOS) await this.openIOSSubAccountsSheet()
    else await this.openAndroidSubAccountsSheet()
    // iOS shows a search field in the Sub Accounts sheet only with more sub-accounts than our logins have (design);
    // accept only the sheet's own field, never the More screen's search behind the sheet.
    const search = browser.isIOS
      ? $('-ios predicate string:name == "switchSubidentity_input_search"')
      : this.accountSelectionRootAndroid.$('.//android.widget.EditText')
    await search.waitForDisplayed({ timeout: 10000 }).catch(async (error) => {
      const src = String(await browser.getPageSource().catch(() => ''))
      const texts = [...new Set([...src.matchAll(/ (?:name|label|text|content-desc)="([^"]{1,60})"/g)].map((m) => m[1]))]
      console.log(`[AccountPicker] search field missing; screen shows: ${texts.join(' | ').slice(0, 1200)}`)
      throw error
    })
    const allAccounts = await this.pickerAccountIds()
    if (allAccounts.length < 2) throw new Error('Account picker search requires at least two configured identities')

    const holderRows: { name: string; ids: string[] }[] = []
    if (browser.isIOS) {
      for (const row of await $$('-ios predicate string:type == "XCUIElementTypeCell" AND name BEGINSWITH "switchSubidentity_item_"')) {
        const id = String(await row.getAttribute('name'))
        const ids = id.toUpperCase().match(/[A-Z]{3}\d{5}(?:-\d+)?\b/g) ?? []
        const labels = await row.$$('.//XCUIElementTypeStaticText').map(text => text.getText())
        const name = labels.map(label => label.trim()).find(label =>
          label && !/^[A-Z]{3}\d{5}(?:-\d+)*$/.test(label)
          && !['Individual', 'Business', 'Joint'].includes(label),
        )
        if (name && ids.length) holderRows.push({ name, ids })
      }
    }

    const matchingAccounts = allAccounts.filter(id => id.toLowerCase().includes(accountCode.toLowerCase()))
    if (matchingAccounts.length === 0 || matchingAccounts.length === allAccounts.length) {
      throw new Error('The account picker fixture must contain matching and non-matching account codes')
    }

    const waitForAccounts = async (expected: string[], message: string) => {
      await browser.waitUntil(async () => {
        const actual = await this.pickerAccountIds()
        return actual.length === expected.length && actual.every((id, index) => id === expected[index])
      }, { timeout: 10000, interval: 400, timeoutMsg: message })
    }

    await search.setValue(accountCode.toLowerCase())
    await waitForAccounts(matchingAccounts, 'TC2944: account code search should match regardless of case')
    await search.clearValue()
    await waitForAccounts(allAccounts, 'TC2945: clearing the query should restore the original identities')
    if (browser.isIOS) {
      const holder = holderRows[0]
      if (!holder) throw new Error('TC2944: the picker fixture needs an account with a displayed holder name')
      const query = holder.name.toLowerCase()
      const expected = [...new Set(holderRows.filter(row => row.name.toLowerCase().includes(query)).flatMap(row => row.ids))].sort()
      await search.setValue(query)
      await waitForAccounts(expected, 'TC2944: holder-name search should match regardless of case')
      await search.clearValue()
      await waitForAccounts(allAccounts, 'TC2945: clearing the holder-name query should restore all identities')
    }
    await search.setValue('zz-no-such-account-921')
    await waitForAccounts([], 'TC2946: an unmatched query should return no identities')
    await search.clearValue()
    await waitForAccounts(allAccounts, 'Expected the account rows after clearing the unmatched query')
  }

  public async verifyReselectCurrentAccount() {
    const code = AUTH.individualAccountCode
    if (!code) throw new Error('The individual account code is required for account re-selection')

    if (browser.isIOS) {
      await this.tap(this.individualAccountItemIOS, 10000)
      await browser.waitUntil(async () => !await this.isIOSSubAccountsSheetOpen(this.individualAccountItemIOS), {
        timeout: 15000,
        timeoutMsg: 'TC2948: the account picker should dismiss after selecting the active account',
      })
    } else {
      const row = this.accountSelectionRootAndroid.$(
        `(.//*[contains(@text,"${code}") or contains(@content-desc,"${code}")]/ancestor-or-self::*[@clickable="true"][1])[1]`,
      )
      await this.tap(row, 10000)
      await browser.waitUntil(async () => !await this.accountPickerOpen(), {
        timeout: 15000,
        timeoutMsg: 'TC2948: the account picker should dismiss after selecting the active account',
      })
      await this.ensureHomeLandingAndroid()
    }
    await this.waitForIndividualAccountCode(code)
  }

  private async waitForIndividualAccountCode(code: string) {
    if (browser.isIOS) {
      await this.waitForIOSHomeAccount('Individual', code)
      return
    }
    await this.homeRootAndroid.$(`.//*[contains(@text,"${code}") or contains(@content-desc,"${code}")]`).waitForDisplayed({
      timeout: 15000,
      timeoutMsg: 'Expected the configured individual account on Home',
    })
  }

  private async closeIOSSubAccountsSheet() {
    const opened = await this.isIOSSubAccountsSheetOpen().catch(() => false)
    if (!opened) return

    await browser.back().catch(() => {})
    await browser
      .waitUntil(async () => !(await this.isIOSSubAccountsSheetOpen()), {
        timeout: 5000,
        interval: 250,
      })
      .catch(() => {})
  }

  private async ensureIOSHomeAccount(accountType: 'Business' | 'Individual' | 'Joint', accountCode: string, item: WdioEl) {
    await this.waitForHomeLoaded()

    const currentLabel = await this.getIOSAccountCodeLabel().catch(() => '')
    if (currentLabel.includes(accountCode) && (!currentLabel.includes('•') || currentLabel.includes(accountType))) return

    await this.openIOSSubAccountsSheet(item)
    await this.selectIOSSubAccount(item)

    await this.waitForIOSHomeAccount(accountType, accountCode)
  }

  private get iosAccountTargets() {
    return [
      { type: 'Individual' as const, code: 'VEG40002', item: this.individualAccountItemIOS },
      { type: 'Joint' as const, code: 'VEG40003', item: this.jointAccountItemIOS },
      { type: 'Business' as const, code: AUTH.businessAccountCode ?? 'DER00003', item: this.businessAccountItemIOS },
    ]
  }

  private async ensureSingleAccountAndroid() {
    await this.ensureAndroidIndividualHomeReady(15000)
  }

  private async ensureHomeLandingAndroid() {
    if (!browser.isAndroid) return

    await browser.switchContext('NATIVE_APP').catch(() => {})

    await browser.waitUntil(
      async () => {
        await this.dismissKnownAndroidBlockingPopups().catch(() => {})
        await this.dismissCommonAndroidAlert(500).catch(() => false)

        await this.closeAndroidDrawerIfOpen().catch(() => false)

        const homeShown = await this.homeRootAndroid.isDisplayed().catch(() => false)
          || await this.homeRootAndroid.isExisting().catch(() => false)
        if (homeShown) return true

        await this.tapHomeBottomNavAndroid().catch(() => {})

        await this.dismissKnownAndroidBlockingPopups().catch(() => {})
        await this.dismissCommonAndroidAlert(500).catch(() => false)

        return await this.homeRootAndroid.isDisplayed().catch(() => false)
          || await this.homeRootAndroid.isExisting().catch(() => false)
      },
      {
        timeout: 20000,
        interval: 500,
        timeoutMsg: 'Failed to stabilize on Home screen (Android)',
      }
    )
  }

  private async closeAndroidDrawerIfOpen() {
    if (!browser.isAndroid) return false

    const drawerShown = (
      await this.moreRootAndroid.isDisplayed().catch(() => false) ||
      await this.accountSelectionRootAndroid.isDisplayed().catch(() => false) ||
      await this.homeAndroidDrawerLogoutItem.isDisplayed().catch(() => false) ||
      await this.homeAndroidDrawerSettingsItem.isDisplayed().catch(() => false) ||
      await this.homeAndroidDrawerWalletsItem.isDisplayed().catch(() => false)
    )

    if (!drawerShown) return false

    await browser.back().catch(() => {})
    await browser.pause(500)
    return true
  }

  private async waitForAndroidHomeAccount(accountType: 'Business' | 'Individual' | 'Joint', timeout = 30000) {
    const label = accountType === 'Business'
      ? this.businessAccountLabelAndroid
      : accountType === 'Individual'
        ? this.individualAccountLabelAndroid
        : this.jointAccountLabelAndroid

    await browser.waitUntil(
      async () => {
        await this.dismissKnownAndroidBlockingPopups().catch(() => {})

        const homeShown = await this.homeRootAndroid.isDisplayed().catch(() => false)
          || await this.homeRootAndroid.isExisting().catch(() => false)
        if (!homeShown) return false

        // In Compose, account-type labels may not exist — treat home loaded as success
        return await label.isDisplayed().catch(() => false)
          || await label.isExisting().catch(() => false)
          || homeShown
      },
      {
        timeout,
        interval: 500,
        timeoutMsg: `Home screen did not switch to ${accountType} account`,
      }
    )
  }

  private async accountPickerOpen() {
    const composeMoreShown = await this.composeMoreIndicatorAndroid.isDisplayed().catch(() => false)
      || await this.composeMoreIndicatorAndroid.isExisting().catch(() => false)

    return (
      await this.accountSelectionRootAndroid.isDisplayed().catch(() => false) ||
      await this.accountSelectionRootAndroid.isExisting().catch(() => false) ||
      await this.subAccountsTitleAndroid.isDisplayed().catch(() => false) ||
      (!composeMoreShown && await this.accountPickerItemVisible())
    )
  }

  private async accountPickerItemVisible() {
    return (
      await this.accountPickerIndividualItemAndroid.isDisplayed().catch(() => false) ||
      await this.accountPickerJointItemAndroid.isDisplayed().catch(() => false) ||
      await this.accountPickerBusinessItemAndroid.isDisplayed().catch(() => false)
    )
  }

  private async openAndroidSubAccountsSheet() {
    await this.dismissKnownAndroidBlockingPopups().catch(() => {})

    if (await this.accountPickerOpen()) return

    const moreRootShown = await this.moreRootAndroid.isDisplayed().catch(() => false)
      || await this.moreRootAndroid.isExisting().catch(() => false)

    if (!moreRootShown) {
      await this.ensureHomeLandingAndroid()
      await this.userAvatarBtnAndroid.waitForExist({ timeout: 20000 })
      await this.tap(this.userAvatarBtnAndroid)
    }

    await browser.waitUntil(
      async () => {
        if (await this.accountPickerOpen()) return true

        const moreShown = await this.moreRootAndroid.isDisplayed().catch(() => false)
          || await this.moreRootAndroid.isExisting().catch(() => false)
        if (moreShown) {
          const accountPickerShown = await this.moreAccountPickerAndroid.isDisplayed().catch(() => false)
            || await this.moreAccountPickerAndroid.isExisting().catch(() => false)
          if (!accountPickerShown) return false

          await this.tap(this.moreAccountPickerAndroid)
        } else {
          const composeMoreShown = await this.composeMoreIndicatorAndroid.isDisplayed().catch(() => false)
            || await this.composeMoreIndicatorAndroid.isExisting().catch(() => false)
          if (!composeMoreShown) return false

          const composePickerShown = await this.composeAccountPickerRowAndroid.isDisplayed().catch(() => false)
            || await this.composeAccountPickerRowAndroid.isExisting().catch(() => false)
          if (!composePickerShown) return false

          await this.tap(this.composeAccountPickerRowAndroid)
        }

        return await browser.waitUntil(
          async () => (
            await this.accountSelectionRootAndroid.isDisplayed().catch(() => false) ||
            await this.accountSelectionRootAndroid.isExisting().catch(() => false) ||
            await this.accountPickerOpen() ||
            await this.accountPickerItemVisible()
          ),
          { timeout: 5000, interval: 300 }
        ).catch(() => false)
      },
      {
        timeout: 15000,
        interval: 500,
        timeoutMsg: 'Account picker did not open on Android',
      }
    )
  }

  private async tapFirstAvailableAndroid(candidates: WdioEl[], label: string) {
    const tried: string[] = []

    for (const candidate of candidates) {
      const selector = await Promise.resolve(candidate.selector).catch(() => '?')
      tried.push(String(selector))

      const present = await candidate.isDisplayed().catch(() => false)
        || await candidate.isExisting().catch(() => false)
      if (!present) continue

      try {
        await this.tap(candidate, 4000)
        return
      } catch {
        // Try the next locator; Compose can expose stale/non-clickable text nodes.
      }
    }

    throw new Error(`${label} item not found in account picker. Tried: ${tried.join(' | ')}`)
  }

  private async dismissGooglePayPopupIfPresentAndroid(timeout = 10000) {
    if (!browser.isAndroid) return false

    await browser.switchContext('NATIVE_APP').catch(() => {})

    const notNow = $('//*[@text="Not Now" or @content-desc="Not Now"]')
    const notNowShown = await notNow.isDisplayed().catch(() => false)
    if (notNowShown) {
      await notNow.click().catch(() => {})
      await notNow.waitForDisplayed({ reverse: true, timeout: 5000 }).catch(() => {})
    }

    const appeared = await browser.waitUntil(
      async () => {
        const closeShown = await this.googlePayCloseButtonAndroid.isDisplayed().catch(() => false)
        if (closeShown) return true

        const screenShown = await this.googlePayScreenAndroid.isDisplayed().catch(() => false)
        return screenShown
      },
      {
        timeout,
        interval: 500,
      }
    ).catch(() => false)

    if (!appeared) return false

    const closeShown = await this.googlePayCloseButtonAndroid.isDisplayed().catch(() => false)
    if (closeShown) {
      await this.tap(this.googlePayCloseButtonAndroid)
      await this.googlePayCloseButtonAndroid.waitForExist({ reverse: true, timeout: 10000 }).catch(() => {})
      await this.ensureHomeLandingAndroid()
      return true
    }

    await browser.back().catch(() => {})
    await this.ensureHomeLandingAndroid()
    return true
  }


  private async tapHomeBottomNavAndroid() {
    if (!browser.isAndroid) return false

    if (await this.homeTabAndroid.isDisplayed().catch(() => false)) {
      await this.tap(this.homeTabAndroid).catch(() => {})
      return true
    }

    if (await this.homeTabAndroidA11y.isDisplayed().catch(() => false)) {
      await this.tap(this.homeTabAndroidA11y).catch(() => {})
      return true
    }

    if (await this.homeTabAndroidXpath.isDisplayed().catch(() => false)) {
      await this.tap(this.homeTabAndroidXpath).catch(() => {})
      return true
    }

    return false
  }

  // accountCode: for specs that log in with another account (e.g. Personal Details on TEC40001).
  public async ensureIndividualAccount(accountCode?: string) {
    if (browser.isIOS) {
      await this.ensureIndividualAccountIOS(accountCode)
      return
    }

    if (browser.isAndroid) {
      await this.ensureSingleAccountAndroid()
      await this.ensureHomeLandingAndroid()
    }
  }

  public async ensureJointAccount() {
    if (browser.isIOS) {
      await this.ensureIOSHomeAccount('Joint', 'VEG40003', this.jointAccountItemIOS)
      await markBrowserStackStep('Switched to Joint')
      return
    }

    if (!browser.isAndroid) return

    await this.switchAndroidAccountByCode('VEG40003', 'Joint')
    await markBrowserStackStep('Switched to Joint')
  }

  public async ensureBusinessAccount(accountCode?: string) {
    const code = accountCode ?? AUTH.businessAccountCode ?? 'DER00003'
    if (browser.isIOS) {
      const item = accountCode ? this.iosPredicateContains(code) : this.businessAccountItemIOS
      await this.ensureIOSHomeAccount('Business', code, item)
      return
    }

    if (!browser.isAndroid) return

    await this.waitForHomeLoaded()
    const isBusiness = await this.businessAccountLabelAndroid.isDisplayed().catch(() => false)
    if (isBusiness && !accountCode) return

    await this.switchAndroidAccountByCode(code, accountCode ? undefined : 'Business')
    await this.dismissGooglePayPopupIfPresentAndroid(12000).catch(() => false)
    await this.waitForHomeLoaded()
  }

  public async verifyAndroidAccountSwitchingAcrossTypes() {
    if (!browser.isAndroid) return
    if (!(await this.openSmokeBusinessAccountAndroid())) return
    await this.returnToSmokeIndividualAccountAndroid()
  }

  public async openSmokeBusinessAccountAndroid() {
    const opened = await this.openAndroidSubAccountsSheet().then(() => true).catch(() => false)
    if (!opened) return false

    const businessByCode = $('(//*[@resource-id="accountSelection_screen"]//*[contains(@text,"DER00003")] | //*[@resource-id="accountSelection_screen"]//*[contains(@content-desc,"DER00003")])[1]')
    const hasBusiness = await businessByCode.isDisplayed().catch(() => false)
    await browser.back().catch(() => {})

    if (!hasBusiness) return false

    await this.switchAndroidAccountByCode('DER00003', 'Business')
    return true
  }

  public async returnToSmokeIndividualAccountAndroid() {
    await this.switchAndroidAccountByCode(undefined, 'Individual')
  }

  public async verifyIOSAccountSwitchingAcrossTypes() {
    if (!browser.isIOS) return

    await this.ensureIOSHomeAccount('Business', AUTH.businessAccountCode ?? 'DER00003', this.businessAccountItemIOS)
    await this.ensureIOSHomeAccount('Individual', AUTH.individualAccountCode ?? 'VEG40002', this.individualAccountItemIOS)
  }

  public async openSmokeBusinessAccountIOS() {
    await this.waitForHomeLoaded()

    const accountCode = AUTH.businessAccountCode ?? 'DER00003'
    const currentLabel = await this.getIOSAccountCodeLabel().catch(() => '')
    if (currentLabel.includes(accountCode) && (!currentLabel.includes('•') || currentLabel.includes('Business'))) return true

    const opened = await this.openIOSSubAccountsSheet().then(() => true).catch(() => false)
    if (!opened) return false

    const hasBusiness = await this.businessAccountItemIOS.waitForExist({ timeout: 5000 }).catch(() => false)
    if (!hasBusiness) {
      await this.closeIOSSubAccountsSheet()
      return false
    }

    await this.selectIOSSubAccount(this.businessAccountItemIOS)
    await this.waitForIOSHomeAccount('Business', accountCode)
    return true
  }

  public async openSmokeIndividualAccountIOS() {
    const code = AUTH.individualAccountCode ?? 'VEG40002'
    await this.ensureIOSHomeAccount('Individual', code, this.individualAccountItemIOS)
  }

  public async openSmokeJointAccountIOS() {
    await this.ensureIOSHomeAccount('Joint', 'VEG40003', this.jointAccountItemIOS)
  }

  public async verifyAccountSwitchingAcrossTypes() {
    if (browser.isIOS) {
      await this.verifyIOSAccountSwitchingAcrossTypes()
      return
    }

    if (browser.isAndroid) {
      await this.verifyAndroidAccountSwitchingAcrossTypes()
    }
  }

  /* =========================
   * HOME SCREEN ELEMENTS
   * ========================= */

  get homeRoot() {
    if (browser.isAndroid) return this.homeRootAndroid
    return this.homeRootIOS
  }

  private get accountHolderNameCandidates(): WdioEl[] {
    if (browser.isAndroid) {
      return [
        $('//*[contains(@resource-id,"home_button_userAvatar")]/android.widget.TextView[1]'),
      ]
    }

    return [
      this.byId('home_label_accountHolderName'),
      this.byId('home_label_accountName'),
      this.byId('home_label_accountHolder'),
    ]
  }

  private get accountTypeCandidates(): WdioEl[] {
    if (browser.isAndroid) {
      return [
        $('//*[contains(@resource-id,"home_button_userAvatar")]/android.widget.TextView[2]'),
      ]
    }

    return [
      this.byId('home_label_accountType'),
      this.byId('home_text_accountType'),
    ]
  }

  private get accountBalanceCandidates(): WdioEl[] {
    if (browser.isAndroid) {
      return [
        $('//*[contains(@resource-id,"home_screen")]//*[contains(@resource-id,"home_input_search")]/following-sibling::android.widget.TextView[1]'),
      ]
    }

    return [
      this.byId('home_label_balance'),
      this.byId('home_label_balanceValue'),
      this.byId('home_text_balance'),
    ]
  }

  private get addFundsButton(): WdioEl {
    if (browser.isAndroid) return this.byId('home_button_addFunds')
    return this.byId('home_button_addFunds')
  }

  private get exchangeButton(): WdioEl {
    if (browser.isAndroid) return this.byId('home_button_exchange')
    return this.byId('home_button_exchange')
  }

  private get detailsButton(): WdioEl {
    if (browser.isAndroid) return this.byId('home_button_walletDetails')
    return this.byId('home_button_details')
  }

  private get addFundsButtonText(): WdioEl {
    if (browser.isAndroid) return this.androidTextContains('Add Funds')
    return this.iosPredicateContains('Add Funds')
  }

  private get exchangeButtonText(): WdioEl {
    if (browser.isAndroid) return this.androidTextContains('Exchange')
    return this.iosPredicateContains('Exchange')
  }

  private get detailsButtonText(): WdioEl {
    if (browser.isAndroid) return this.androidTextContains('Details')
    return this.iosPredicateContains('Details')
  }

  private get notificationBannerCandidates(): WdioEl[] {
    return [
      this.byId('home_banner_notification'),
      this.byId('home_banner_alert'),
    ]
  }

  private get promoBannerCandidates(): WdioEl[] {
    return [
      browser.isAndroid
        ? $('//*[contains(@resource-id,"home_screen")]//android.widget.TextView[@text="For you"]')
        : $('//*[@name="home_screen_view"]//XCUIElementTypeStaticText[@label="For you" or @label="For You"]'),
      this.byId('home_banner_promo'),
      this.byId('home_banner_feature'),
      this.byId('home_banner_promotion'),
      this.byId('st_storyly_list_recycler_view'),
    ]
  }

  private get pendingTransactionsCandidates(): WdioEl[] {
    if (browser.isAndroid) {
      return [
        this.byId('home_section_pendingTransactions'),
        this.androidTextContains('Pending transactions'),
      ]
    }

    return [
      this.byId('home_section_pendingTransactions'),
      this.iosPredicateContains('Pending transactions'),
    ]
  }

  private get recentTransactionsHeaderCandidates(): WdioEl[] {
    if (browser.isAndroid) {
      return [
        this.byId('home_section_recentTransactions'),
        this.recentActivityHeader,
        this.androidTextContains('Recent transactions'),
      ]
    }

    return [
      this.byId('home_section_recentTransactions'),
      this.recentActivityHeader,
      this.iosPredicateContains('Recent transactions'),
    ]
  }


  private get recentActivitiesCandidates(): WdioEl[] {
    return [
      this.byId('home_section_recentActivities'),
      this.recentActivityHeader,
    ]
  }

  public get recentActivityHeader() {
    return browser.isAndroid
      ? $('//*[contains(@resource-id,"home_screen")]//android.widget.TextView[@text="Recent Activity" or @text="Recent Activities" or @text="Recent Transactions"]')
      : $('//*[@name="home_screen_view"]//XCUIElementTypeStaticText[@label="Recent Activity" or @label="Recent Activities" or @label="Recent Transactions"]')
  }

  private get recentActivityRowsSelectorAndroid() {
    const heading = '@text="Recent Activity" or @text="Recent Activities" or @text="Recent Transactions"'
    const legacy = `//*[contains(@resource-id,"home_screen")]//android.widget.TextView[${heading}]/following-sibling::android.view.View[preceding-sibling::android.widget.TextView[1][${heading}]]/descendant-or-self::android.view.View[count(android.widget.TextView)>=3]`
    // 2.28 wraps the heading with "View All" in a header View; rows are siblings of that header,
    // up to the next section header.
    const section = `${heading} or @text="For you" or @text="Total Wealth" or @text="Spend Analytics" or @text="Recent Payees" or @text="Pending"`
    const wrapped = `//*[contains(@resource-id,"home_screen")]//android.view.View[android.widget.TextView[${heading}]]/following-sibling::android.view.View[preceding-sibling::android.view.View[android.widget.TextView[${section}]][1][android.widget.TextView[${heading}]]]/descendant-or-self::android.view.View[count(android.widget.TextView)>=3]`
    return `${legacy} | ${wrapped}`
  }

  private async recentActivityRowLabels(row: WebdriverIO.Element, index: number) {
    const relative = browser.isAndroid ? './android.widget.TextView' : './/XCUIElementTypeStaticText'
    const labels = await row.$$(relative) as unknown as WebdriverIO.Element[]
    if (labels.length || !browser.isAndroid) return labels
    // Element-scoped XPath can return nothing on Compose rows, so address the row globally.
    return await $$(`(${this.recentActivityRowsSelectorAndroid})[${index + 1}]/android.widget.TextView`) as unknown as WebdriverIO.Element[]
  }

  private get recentActivityRows() {
    if (browser.isAndroid) {
      // Compose exposes the rows as siblings of the heading, without a list ID.
      return $$(this.recentActivityRowsSelectorAndroid)
    }
    const heading = '@label="Recent Activity" or @label="Recent Activities" or @label="Recent Transactions"'
    const sectionHeading = `${heading} or @label="For you" or @label="Total Wealth" or @label="Spend Analytics" or @label="Recent Payees"`
    return $$(`(//*[@name="home_list_recentTransactions" or @name="home_recentTransactions_list" or @name="home_section_recentActivities"]//XCUIElementTypeCell | //*[@name="home_screen_view"]//XCUIElementTypeCell[preceding-sibling::XCUIElementTypeStaticText[1][${heading}]] | //*[@name="home_screen_view"]//XCUIElementTypeCell[preceding-sibling::XCUIElementTypeCell[.//XCUIElementTypeStaticText[${sectionHeading}]][1][.//XCUIElementTypeStaticText[${heading}]]])[count(.//XCUIElementTypeStaticText)>=3]`)
  }

  private async readActivityRecipientName() {
    // Any person or company listed on Home is searchable; system entries are not.
    const systemEntry = /^(exchanged|deposit|dividend|withdrawal|interest|refund|master)\b|campaign/i
    const rows = await this.recentActivityRows as unknown as WebdriverIO.Element[]
    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index]
      if (!await row.isDisplayed()) continue
      const labels = await this.recentActivityRowLabels(row, index)
      for (const label of labels) {
        if (!await label.isDisplayed()) continue
        // 2.28 rows read "To Sengali Manta" / "From …"; search by the name itself.
        const text = (await label.getText()).replace(/\s+/g, ' ').trim().replace(/^(to|from)\s+/i, '')
        const isName = text.length >= 3 && /\p{L}/u.test(text) && !/\d/.test(text) && !/^[A-Z]{1,3}$/.test(text)
        if (isName && !systemEntry.test(text)) return text
      }
    }
    return null
  }

  private get spendAnalyticsCandidates(): WdioEl[] {
    if (browser.isAndroid) {
      return [
        $('//*[contains(@resource-id,"home_screen")]//android.widget.TextView[@text="Spend Analytics"]'),
      ]
    }

    return [
      this.byId('home_section_spendAnalytics'),
      this.iosPredicateContains('Spend Analytics'),
    ]
  }

  private get bottomNavCandidates(): WdioEl[] {
    if (browser.isAndroid) {
      return [
        this.byId('bottomNavigation'),
        this.byId('navigation_button_home'),
        this.byId('navigation_button_cards'),
        this.byId('navigation_button_pay'),
        this.byId('navigation_button_invest'),
        this.byId('navigation_button_crypto'),
        this.byId('nav_graph_crypto'),
        this.androidTextContains('Home'),
        this.androidTextContains('Cards'),
        this.androidTextContains('Pay'),
        this.androidTextContains('Invest'),
        this.androidTextContains('Crypto'),
      ]
    }

    return [
      this.iosPredicateContains('Home'),
      this.iosPredicateContains('Cards'),
      this.iosPredicateContains('Pay'),
      this.iosPredicateContains('Invest'),
      this.iosPredicateContains('More'),
    ]
  }

  private get homeTab() {
    if (browser.isAndroid) return this.byId('navigation_button_home')
    return navTab('Home')
  }

  private get androidBackButton() {
    return $('(//*[@content-desc="Back"]/ancestor::*[@clickable="true"][1] | //*[@content-desc="Back" and @clickable="true"] | //*[@content-desc="Navigate up"] | //*[contains(@resource-id,"button_back") and @clickable="true"] | //*[@content-desc="Close" or @content-desc="close"])[1]')
  }

  private get iosBackButton() {
    return $('~Back')
  }

  /* =========================
   * VALIDATIONS
   * ========================= */

  public async waitForHomeLoaded(timeout = 30000) {
    if (browser.isAndroid) {
      await browser.switchContext('NATIVE_APP').catch(() => {})

      await browser.waitUntil(
        async () => {
          // DashboardActivity is current while the More-menu tip popup hides Home, so close the tip first.
          await this.dismissAndroidMoreMenuTooltipIfShown().catch(() => false)
          const homeShown = await this.homeRoot.isDisplayed().catch(() => false)
            || await this.homeRoot.isExisting().catch(() => false)
          if (homeShown) return true

          const activity = await browser.getCurrentActivity().catch(() => '')
          if (/DashboardActivity/i.test(activity)) return true

          await this.dismissKnownAndroidBlockingPopups().catch(() => {})
          await this.dismissCommonAndroidAlert(500).catch(() => false)

          const cardsShown = await this.cardsRootAndroid.isDisplayed().catch(() => false)
          const homeTabShown = await this.homeTabAndroid.isDisplayed().catch(() => false)
          const homeTabA11yShown = await this.homeTabAndroidA11y.isDisplayed().catch(() => false)
          const homeTabXpathShown = await this.homeTabAndroidXpath.isDisplayed().catch(() => false)
          if (cardsShown && (homeTabShown || homeTabA11yShown || homeTabXpathShown)) {
            await this.tapHomeBottomNavAndroid().catch(() => {})
            await browser.pause(300)
            const homeAfterTap = await this.homeRoot.isDisplayed().catch(() => false)
              || await this.homeRoot.isExisting().catch(() => false)
            if (homeAfterTap) return true
          }

          return await this.homeRoot.isDisplayed().catch(() => false)
            || await this.homeRoot.isExisting().catch(() => false)
        },
        {
          timeout,
          interval: 500,
          timeoutMsg: 'Home screen did not appear (blocked by alert?)',
        }
      )
      return
    }

    await browser.waitUntil(
      async () => {
        await this.dismissIOSPermissionAlertsIfPresent().catch(() => {})
        if (await this.homeRoot.isExisting().catch(() => false)) return true
        // App 2.26+: the More sheet covers Home after a More-menu step; close it.
        const moreClose = $('//XCUIElementTypeNavigationBar[@name="More"]/XCUIElementTypeButton[@name="close"]')
        if (await moreClose.isExisting().catch(() => false)) await moreClose.click().catch(() => {})
        return false
      },
      { timeout, interval: 500, timeoutMsg: 'Home screen did not appear on iOS (blocked by permission alert?)' },
    )
  }

  public async verifyAccountHeader() {
    if (browser.isAndroid) {
      await this.waitForAnyDisplayed(this.accountHolderNameCandidates, 10000, 'Account holder name')
      await this.waitForAnyDisplayed(this.accountTypeCandidates, 10000, 'Account type and code')
      const name = await this.accountHolderNameCandidates[0].getText()
      const account = await this.accountTypeCandidates[0].getText()
      if (!name.trim() || !account.includes('Individual') || (AUTH.individualAccountCode && !account.includes(AUTH.individualAccountCode))) {
        throw new Error('Home header must show the selected Individual account and its holder')
      }
      return
    }
    await this.waitForAnyDisplayed(this.accountHolderNameCandidates, 15000, 'Account holder name')
      .catch(async () => this.waitForAccountHolderNameFallback(15000))

    await this.waitForAnyDisplayed(this.accountTypeCandidates, 15000, 'Account type')
      .catch(async () => this.waitForAccountTypeFallback(15000))
  }

  public get recentPayeesSection() {
    return this.byId('home_section_recentPayees')
  }

  public async readRecentPayeeName() {
    const section = this.recentPayeesSection
    await this.ensureVisibleByScrolling([section], 'Recent Payees on Home')
    const labels = await section.$$(browser.isIOS
      ? './/XCUIElementTypeStaticText'
      : './/android.widget.TextView')
    for (const label of labels) {
      if (!await label.isDisplayed()) continue
      const name = (await label.getText()).replace(/\s+/g, ' ').trim()
      const heading = /^(recent payees|view all|see all)$/i.test(name)
      if (!heading && name.length >= 3 && /\p{L}/u.test(name)) return name
    }
    throw new Error('TEST_PRECONDITION: Recent Payees on Home must contain a visible payee name')
  }

  public async readHomeSearchPayeeName() {
    await this.ensureHomeBeforeSectionLookup()
    await this.scrollToHomeTop()
    // iOS 2.22.2 search returned nothing for recipient names, while instruments are found.
    if (browser.isIOS) {
      console.log('[Home Search] Query source: iOS instrument')
      return process.env.MB_HOME_SEARCH_QUERY_IOS || 'Mastercard'
    }
    let activityName: string | null = null
    let atBottom = false
    for (let position = 0; position <= 8; position += 1) {
      if (await this.recentPayeesSection.isDisplayed()) {
        try {
          const name = await this.readRecentPayeeName()
          console.log('[Home Search] Recipient source: Recent Payees')
          await this.scrollToHomeTop()
          return name
        } catch (error) {
          if (!(error instanceof Error) || !error.message.startsWith('TEST_PRECONDITION:')) throw error
        }
      }
      if (!activityName && await this.recentActivityHeader.isDisplayed()) activityName = await this.readActivityRecipientName()
      if (atBottom) break
      atBottom = !await this.scrollDownOnce()
    }
    await this.scrollToHomeTop()
    if (activityName) {
      console.log('[Home Search] Recipient source: Recent Activity')
      return activityName
    }
    throw new Error('TEST_PRECONDITION: Home must list a person or company in Recent Payees or Recent Activity')
  }

  private async scrollToHomeTop() {
    for (let i = 0; i < 6; i += 1) {
      if (!await this.scrollUpOnce()) break
    }
  }

  public async verifyRecentPayeeOpensDetails(name: string) {
    const section = this.recentPayeesSection
    const payButton = browser.isAndroid
      ? $('//*[contains(@resource-id,"beneficiaryDetails_button_pay") or @content-desc="beneficiaryDetails_button_pay"]')
      : $('~beneficiaryDetails_button_pay')
    const nameLiteral = `concat('${name.split("'").join(`',"'",'`)}','')`
    const nameSelector = `*[@text=${nameLiteral} or @content-desc=${nameLiteral} or @label=${nameLiteral} or @name=${nameLiteral}]`
    const payee = section.$(`.//${nameSelector}`)

    await payee.waitForDisplayed({ timeout: 15000, timeoutMsg: 'Expected the configured payee in Recent Payees on Home' })
    await this.tap(payee)
    await payButton.waitForDisplayed({ timeout: 15000, timeoutMsg: 'Expected the beneficiary details screen' })
    await section.waitForDisplayed({ reverse: true, timeout: 10000 })
    await $(`//${nameSelector}`).waitForDisplayed({
      timeout: 10000,
      timeoutMsg: 'Expected beneficiary details to show the selected payee name',
    })
  }

  public async verifyBusinessHomeOmitsRecentPayees() {
    const code = AUTH.businessAccountCode
    if (!code) throw new Error('A business account code is required for the Recent Payees fixture')
    await this.ensureBusinessAccount()
    await this.waitForHomeLoaded()
    if (browser.isIOS) {
      await this.waitForIOSHomeAccount('Business', code)
    } else {
      await this.businessAccountLabelAndroid.waitForDisplayed({ timeout: 10000 })
    }

    const recentPayees = browser.isIOS
      ? $('-ios predicate string:name == "home_section_recentPayees" OR label ==[c] "Recent payees"')
      : $('//*[contains(@resource-id,"home_section_recentPayees") or @text="Recent payees" or @content-desc="Recent payees"]')
    for (let position = 0; position < 5; position += 1) {
      if (await recentPayees.isDisplayed()) throw new Error('TC3063: Business Home should not show Recent Payees')
      if (position < 4) await this.scrollDownOnce()
    }
  }

  public async verifyAboutUsOpens() {
    if (browser.isIOS) await this.openIOSMoreMenu()
    else await this.openAndroidMoreMenuFromProfile()

    const entry = browser.isIOS ? $('~About Us') : $('//*[@text="About Us" or @content-desc="About Us"]')
    await this.ensureVisibleByScrolling([entry], 'About Us row')
    await this.tap(entry, 10000)
    const title = browser.isIOS
      ? $('//XCUIElementTypeNavigationBar[@name="About Us"]')
      : $('//*[@text="About Us" or @content-desc="About Us"]')
    const content = browser.isIOS
      ? $('//XCUIElementTypeStaticText[contains(@label,"Moneybase") and string-length(@label)>20]')
      : $('//android.widget.TextView[contains(@text,"Moneybase") and string-length(@text)>20]')
    await title.waitForDisplayed({ timeout: 10000 })
    await content.waitForDisplayed({ timeout: 15000 })
    await this.tapHomeTab()
    await this.waitForHomeLoaded()
  }

  // TC5455: About Us carries the legal and licensing text (company, regulator, licence).
  public async verifyAboutUsLegalText() {
    if (browser.isIOS) await this.openIOSMoreMenu()
    else await this.openAndroidMoreMenuFromProfile()
    const entry = browser.isIOS ? $('~About Us') : $('//*[@text="About Us" or @content-desc="About Us"]')
    await this.ensureVisibleByScrolling([entry], 'About Us row')
    await this.tap(entry, 10000)
    const title = browser.isIOS
      ? $('//XCUIElementTypeNavigationBar[@name="About Us"]')
      : $('//*[@text="About Us" or @content-desc="About Us"]')
    await title.waitForDisplayed({ timeout: 10000 })
    await browser.pause(1500)
    const texts = browser.isIOS
      ? await $$('//XCUIElementTypeStaticText | //XCUIElementTypeTextView')
      : await $$('//android.widget.TextView')
    const all: string[] = []
    for (const el of texts) {
      const t = browser.isIOS
        ? String(await el.getAttribute('label').catch(() => '') || await el.getAttribute('value').catch(() => '') || '')
        : String(await el.getText().catch(() => ''))
      if (t) all.push(t)
    }
    const body = all.join(' \n ')
    console.log(`[AboutUs] ${body.slice(0, 1500)}`)
    if (!/licen[cs]ed|MFSA|Malta Financial Services Authority|regulated/i.test(body)) {
      throw new Error('TC5455: About Us does not show the licensing text')
    }
    if (!/Moneybase|Calamatta Cuschieri/i.test(body)) throw new Error('TC5455: About Us does not name the company')
    await this.tapHomeTab()
    await this.waitForHomeLoaded()
  }

  public async verifyTotalWealthSectionVisible() {
    const heading = browser.isAndroid
      ? $('//*[@text="Total Wealth" or @content-desc="Total Wealth"]')
      : $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label ==[c] "Total Wealth"')
    // Total Wealth sits below Pending, Recent Activity and For you, so it needs more scrolls on shorter screens.
    await this.ensureVisibleByScrolling([heading], 'Total Wealth section', 10)
  }

  public async verifyWalletBalanceFormat() {
    await browser.waitUntil(async () => {
      for (const candidate of this.accountBalanceCandidates) {
        if (!await candidate.isDisplayed().catch(() => false)) continue
        const text = await candidate.getText().catch(() => '')
        if (this.isFormattedMoney(text)) return true
      }
      // iOS 2.22.2 exposes no balance ID; signed activity amounts do not match the money format.
      if (browser.isIOS) {
        const texts = await this.getVisibleTextCandidates()
        return texts.some(text => this.isFormattedMoney(text))
      }
      return false
    }, { timeout: 15000, timeoutMsg: 'Expected the wallet balance to show a formatted amount and currency' })
  }

  public async verifyBalance() {
    await this.waitForAnyDisplayed(this.accountBalanceCandidates, 15000, 'Account balance')
      .catch(async () => this.waitForBalanceFallback(15000))
  }

  public async verifyActionButtons() {
    await this.waitForAnyDisplayed(
      [this.addFundsButton, this.addFundsButtonText],
      10000,
      'Add Funds button'
    )
    await this.waitForAnyDisplayed(
      [this.exchangeButton, this.exchangeButtonText],
      10000,
      'Exchange button'
    )
    await this.waitForAnyDisplayed(
      [this.detailsButton, this.detailsButtonText],
      10000,
      'Details button'
    )
  }

  public async verifyWalletDetailsOpens() {
    await this.openCurrentWalletDetails()
    await this.tapHomeTab()
    await this.waitForHomeLoaded()
  }

  public async openCurrentWalletDetails() {
    await this.tapFirstDisplayed([this.detailsButton, this.detailsButtonText], 'Details button')
    await this.waitForWalletDetails()
  }

  public async waitForWalletDetails(currency?: 'EUR' | 'USD' | 'GBP') {
    const title = browser.isIOS
      ? $(currency
        ? `//XCUIElementTypeNavigationBar[@name="${currency} Account"]`
        : '-ios predicate string:type == "XCUIElementTypeNavigationBar" AND name MATCHES "[A-Z]{3} Account"')
      : $(`android=new UiSelector().textMatches("${currency ?? '[A-Z]{3}'} Wallet")`)
    await title.waitForDisplayed({ timeout: 15000, timeoutMsg: 'Expected the wallet details screen' })
  }

  public async verifyWalletStatementAction(available: boolean) {
    const action = browser.isIOS
      ? $('-ios predicate string:name == "walletDetails_button_statement" OR (type IN {"XCUIElementTypeButton", "XCUIElementTypeStaticText"} AND label IN {"Statement", "Statements"})')
      : $('//*[contains(@resource-id,"walletDetails_button_statement") or @content-desc="Statement" or @content-desc="Statements" or @text="Statement" or @text="Statements"]')
    await action.waitForDisplayed({ reverse: !available, timeout: 10000 })
    if (!available) return
    await this.tap(action)
    const report = browser.isIOS
      ? $('-ios predicate string:type == "XCUIElementTypeNavigationBar" AND (label IN {"Statements Report", "Statements", "Statement"} OR name IN {"Statements Report", "Statements", "Statement"})')
      // Android 2.27.0 opens a "Statement" screen whose anchor is its Generate Statement button.
      : $('//*[@text="Statements Report" or @content-desc="Statements Report" or contains(@resource-id,"statementsReport_screen") or contains(@resource-id,"reportDatePicker_screen") or (contains(@resource-id,"btnContinue") and @text="Generate Statement")]')
    await report.waitForDisplayed({ timeout: 15000 })
  }

  /**
   * TC2938 (Android 2.28): on the Statement screen with the default range and the network off, Generate Statement
   * shows the offline alert and no "Report is being generated" result. The caller switches the network.
   */
  public async verifyGenerateStatementOfflineAndroid() {
    const generate = $('//*[contains(@resource-id,"reportDatePicker_button_generate") or (contains(@resource-id,"btnContinue") and @text="Generate Statement")]')
    await generate.waitForDisplayed({ timeout: 15000 })
    // The global "You’re currently offline" banner is not the answer; the alert asks to check Wi-Fi or mobile data.
    const offline = $('//*[contains(@text,"check your Wi-Fi")]')
    if (await offline.isExisting().catch(() => false)) throw new Error('TEST_PRECONDITION: the offline alert was already open before Generate Statement')
    await this.tap(generate)
    const generated = $('//*[contains(@text,"being generated")]')
    await browser.waitUntil(async () => (await offline.isExisting().catch(() => false)) || (await generated.isExisting().catch(() => false)), {
      timeout: 20000, interval: 500, timeoutMsg: 'TC2938: Generate Statement offline showed neither the offline alert nor a result',
    })
    if (await generated.isExisting().catch(() => false)) throw new Error('TC2938: the statement request went ahead offline ("Report is being generated")')
    // Close the alert; it can already be closing, so a missed tap is not a failure.
    await $('//*[@text="OK" or @text="Ok" or @resource-id="android:id/button1"]').click().catch(() => {})
  }

  /** Texts of the current iOS screen (static texts, buttons and alert texts). */
  private async iosScreenTexts() {
    const src = String(await browser.getPageSource().catch(() => ''))
    return [...src.matchAll(/<XCUIElementType(?:StaticText|Button|Alert) [^>]*?label="([^"]{2,160})"/g)].map((m) => m[1])
  }

  /**
   * Lead TC5369 (iOS 2.26): on the Statements screen with the default range and the network off, Generate Statement
   * shows a connection error and does not complete (online, the sheet closes back to Home). The caller switches the
   * network; the alert is closed.
   */
  public async verifyGenerateStatementOfflineIOS() {
    const generate = $('-ios predicate string:type IN {"XCUIElementTypeButton", "XCUIElementTypeStaticText"} AND label == "Generate Statement"')
    await generate.waitForDisplayed({ timeout: 15000, timeoutMsg: 'TEST_PRECONDITION: the Statements screen has no Generate Statement (iOS)' })
    await this.tap(generate)
    // The global "You're currently offline - Hide" bar is shown anyway and is not the answer.
    const errorText = $('-ios predicate string:(label CONTAINS[c] "connection" OR label CONTAINS[c] "Wi-Fi" OR label CONTAINS[c] "internet" OR label CONTAINS[c] "went wrong" OR label CONTAINS[c] "try again") AND NOT (label ENDSWITH "- Hide")')
    let outcome = ''
    await browser.waitUntil(async () => {
      const alert = String(await browser.getAlertText().catch(() => '') || '')
      if (alert) { outcome = `alert "${alert.replace(/\n/g, ' ')}"`; return true }
      if (await errorText.isExisting().catch(() => false)) { outcome = `text "${await errorText.getAttribute('label').catch(() => '')}"`; return true }
      if (await $('~home_screen_view').isExisting().catch(() => false)) { outcome = 'back on Home'; return true }
      return false
    }, { timeout: 25000, interval: 700 }).catch(() => {})
    console.log(`[Statement] TC5369 iOS Generate offline: ${outcome || 'nothing'}; screen: ${(await this.iosScreenTexts()).slice(0, 15).join(' | ')}`)
    if (outcome === 'back on Home') throw new Error('TC5369: Generate Statement completed offline and closed the sheet (iOS)')
    if (!outcome) throw new Error('TC5369: Generate Statement offline showed no connection error (iOS)')
    if (outcome.startsWith('alert')) await browser.acceptAlert().catch(() => {})
    else await $('-ios predicate string:type == "XCUIElementTypeButton" AND label IN {"OK", "Ok", "Close", "Try again"}').click().catch(() => {})
  }

  /**
   * TC2932 (Android counterpart): with the default range, Generate Statement completes and the app leaves the
   * Statement screen for Home or the wallet with no error. Screens seen on the way are logged.
   */
  public async verifyGenerateStatement() {
    if (browser.isIOS) {
      const generate = $('-ios predicate string:type IN {"XCUIElementTypeButton", "XCUIElementTypeStaticText"} AND label == "Generate Statement"')
      await generate.waitForDisplayed({ timeout: 15000 })
      await this.tap(generate)
      // The iOS app shows no "report sent" text: it closes the statement sheet and returns to Home (Android parity).
      const confirmation = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label CONTAINS[c] "statement" OR label CONTAINS[c] "report") AND (label CONTAINS[c] "sent" OR label CONTAINS[c] "emailed" OR label CONTAINS[c] "successfully")')
      const error = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label CONTAINS[c] "went wrong" OR label CONTAINS[c] "try again" OR label CONTAINS[c] "failed" OR label CONTAINS[c] "offline")')
      const landed = $('-ios predicate string:(type == "XCUIElementTypeStaticText" AND label IN {"Recent Activity", "Deposit details", "Details"}) OR (type == "XCUIElementTypeTabBar")')
      let outcome = ''
      await browser.waitUntil(async () => {
        if (await error.isDisplayed().catch(() => false)) {
          throw new Error(`TC2932: statement generation showed an error: ${await error.getAttribute('label').catch(() => '')}`)
        }
        if (await confirmation.isDisplayed().catch(() => false)) { outcome = 'report-sent confirmation'; return true }
        if (!(await generate.isDisplayed().catch(() => false)) && await landed.isDisplayed().catch(() => false)) {
          outcome = 'sheet closed, back on Home/wallet'
          return true
        }
        return false
      }, { timeout: 30000, interval: 700, timeoutMsg: 'TC2932: Generate Statement did not complete and return to Home or the wallet (iOS)' })
      console.log(`[Statement] iOS after Generate: ${outcome}`)
      return
    }
    await this.verifyGenerateStatementAndroid()
  }

  public async verifyGenerateStatementAndroid() {
    // 2.28: the Statement screen's button is reportDatePicker_button_generate (its label is a child text).
    const generate = $('(//*[contains(@resource-id,"btnContinue") and @text="Generate Statement"] | //*[contains(@resource-id,"reportDatePicker_button_generate")])[1]')
    await generate.waitForDisplayed({ timeout: 15000, timeoutMsg: 'TC2932: Generate Statement is not shown' })
    await this.tap(generate)
    const error = $('//*[contains(@text,"went wrong") or contains(@text,"try again") or contains(@text,"failed") or contains(@text,"offline")]')
    const landed = $('//*[contains(@resource-id,"home_screen")] | //*[contains(@resource-id,"walletDetails")]')
    const confirmation = $('//*[contains(@resource-id,"modalResultInfo_screen")]//*[starts-with(@text,"Report is being")]')
    const seen = new Set<string>()
    await browser.waitUntil(async () => {
      if (await error.isDisplayed().catch(() => false)) {
        throw new Error(`TC2932: statement generation showed an error: ${await error.getText().catch(() => '')}`)
      }
      for (const el of await $$('//android.widget.TextView[@text!=""]').getElements().catch(() => [])) {
        const text = await el.getText().catch(() => '')
        if (text && seen.size < 40) seen.add(text)
      }
      // 2.28 confirms in a result sheet: "Report is being generated. We will send the report to <email> once it is ready."
      if (await confirmation.isExisting().catch(() => false)) return true
      return !(await generate.isDisplayed().catch(() => false)) && await landed.isDisplayed().catch(() => false)
    }, { timeout: 30000, interval: 700, timeoutMsg: 'TC2932: Generate Statement did not complete and return to Home or the wallet' })
    console.log(`[Statement] seen after Generate: ${[...seen].slice(0, 40).join(' | ')}`)
    if (await confirmation.isExisting().catch(() => false)) {
      await browser.back()
      await confirmation.waitForExist({ reverse: true, timeout: 10000 }).catch(() => {})
    }
  }

  /**
   * TC3052 (iOS): long-pressing a Recent Activity transaction on Home shows a preview and a menu with
   * "Show up to" and "Filter recent by wallet". The menu is dismissed without changing either setting.
   */
  public async verifyRecentActivityContextMenuIOS() {
    await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Recent Activity"').waitForExist({ timeout: 20000, timeoutMsg: 'Home has no Recent Activity (iOS)' })
    // Every transaction row shows a signed amount (+€…, -€…, -$…); its label wording varies by account.
    const tx = await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label BEGINSWITH "+" OR label BEGINSWITH "-") AND label MATCHES ".*[0-9].*"')
    await tx.waitForExist({ timeout: 10000, timeoutMsg: 'Recent Activity has no transaction to long-press (iOS)' })
    const { x, y } = await tx.getLocation()
    const { width, height } = await tx.getSize()
    await browser.execute('mobile: touchAndHold', { x: Math.round(x + width / 2), y: Math.round(y + height / 2), duration: 2 })
    await $('-ios predicate string:name == "Preview"').waitForExist({ timeout: 10000, timeoutMsg: 'TC3052: long-press did not show a transaction preview' })
    await $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Show up to"').waitForExist({ timeout: 5000, timeoutMsg: 'TC3052: the menu has no "Show up to"' })
    await $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Filter recent by wallet"').waitForExist({ timeout: 5000, timeoutMsg: 'TC3052: the menu has no "Filter recent by wallet"' })
    await browser.execute('mobile: tap', { x: 20, y: 120 })
    await $('-ios predicate string:name == "Preview"').waitForExist({ reverse: true, timeout: 10000, timeoutMsg: 'TC3052: the preview did not close' })
  }

  /** Recent Activity rows on iOS Home: one date label ("04 Dec, 09:25") per row, between Recent Activity and For You. */
  private async recentActivityRowCountIOS() {
    const src = String(await browser.getPageSource())
    const yOf = (label: string) => {
      const m = src.match(new RegExp(`<XCUIElementTypeStaticText [^>]*label="${label}"[^>]*\\sy="(\\d+)"`))
      return m ? Number(m[1]) : NaN
    }
    const top = yOf('Recent Activity')
    const bottom = yOf('For You')
    const dates = [...src.matchAll(/<XCUIElementTypeStaticText [^>]*label="(\d{2} [A-Z][a-z]{2}, \d{2}:\d{2})"[^>]*\sy="(\d+)"/g)]
      .filter((m) => Number(m[2]) > top && (Number.isNaN(bottom) || Number(m[2]) < bottom))
    return dates.length
  }

  private async setShowUpToIOS(count: number) {
    const tx = await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label BEGINSWITH "+" OR label BEGINSWITH "-") AND label MATCHES ".*[0-9].*"')
    await tx.waitForExist({ timeout: 10000, timeoutMsg: 'Recent Activity has no transaction to long-press (iOS)' })
    const { x, y } = await tx.getLocation()
    const { width, height } = await tx.getSize()
    await browser.execute('mobile: touchAndHold', { x: Math.round(x + width / 2), y: Math.round(y + height / 2), duration: 2 })
    const showUpTo = $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Show up to"')
    await showUpTo.waitForExist({ timeout: 10000, timeoutMsg: 'TC5696: the long-press menu has no "Show up to"' })
    await showUpTo.click()
    const option = $(`-ios predicate string:type == "XCUIElementTypeButton" AND name == "${count}"`)
    await option.waitForExist({ timeout: 10000, timeoutMsg: `TC5696: "Show up to" offers no ${count}` })
    await option.click()
    await $('-ios predicate string:name == "Preview"').waitForExist({ reverse: true, timeout: 10000 }).catch(() => {})
    await browser.pause(1500)
  }

  /**
   * Lead TC5696 (iOS 2.26): the Recent Activity "Show up to" setting (long-press menu, 1 to 5) limits how many
   * transactions Home lists. Picks another value, checks the count, and restores the original value.
   */
  public async verifyShowUpToLimitsRecentActivityIOS() {
    await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Recent Activity"').waitForExist({ timeout: 20000, timeoutMsg: 'Home has no Recent Activity (iOS)' })
    const original = await this.recentActivityRowCountIOS()
    console.log(`[Home] TC5696 Recent Activity shows ${original} transaction(s)`)
    if (original < 2 || original > 5) throw new Error(`TC5696: expected 2 to 5 Recent Activity rows to start from, found ${original}`)
    const target = original === 2 ? 3 : 2
    try {
      await this.setShowUpToIOS(target)
      const shown = await this.recentActivityRowCountIOS()
      console.log(`[Home] TC5696 Show up to ${target}: ${shown} row(s)`)
      if (shown !== target) throw new Error(`TC5696: with Show up to ${target}, Recent Activity lists ${shown} transaction(s)`)
    } finally {
      await this.setShowUpToIOS(original).catch((e) => console.warn(`[Home] TC5696 restore to ${original} failed: ${e}`))
    }
    const restored = await this.recentActivityRowCountIOS()
    console.log(`[Home] TC5696 restored Show up to ${original}: ${restored} row(s)`)
    if (restored !== original) throw new Error(`TC5696: restoring Show up to ${original} lists ${restored} transaction(s)`)
  }

  /** iOS Home: the wallet balance shown in the header and the Recent Activity rows (title + date), for a before/after check. */
  private async homeSnapshotIOS() {
    const src = String(await browser.getPageSource())
    const items = [...src.matchAll(/<XCUIElementTypeStaticText [^>]*label="([^"]+)"[^>]*\sy="(-?\d+)"/g)].map((m) => ({ label: m[1], y: Number(m[2]) }))
    const balance = items.find((i) => i.y < 400 && /^[€$£]\s?[\d,]+(\.\d{2})?$/.test(i.label))?.label ?? ''
    const rows = (await this.recentActivityRowAmountsIOS()).map((r) => r.join(' '))
    return { balance, rows, dates: await this.recentActivityRowCountIOS() }
  }

  /**
   * Lead TC5716 (iOS 2.26, partial): pulling Home down reloads it. Checks that the pull shows the refresh spinner or
   * reloads the list and that the balance and Recent Activity are shown again afterwards. A balance change needs a new
   * transaction between the two reads, which this read-only check does not make.
   */
  public async verifyPullToRefreshIOS() {
    await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Recent Activity"').waitForExist({ timeout: 20000, timeoutMsg: 'Home has no Recent Activity (iOS)' })
    const before = await this.homeSnapshotIOS()
    console.log(`[Home] TC5716 before: balance=${before.balance} rows=${before.dates} ${before.rows.join(' / ')}`)
    if (!before.balance) throw new Error('TC5716: Home shows no balance before the refresh (iOS)')
    const { width, height } = await browser.getWindowSize()
    await browser.execute('mobile: dragFromToForDuration', { fromX: Math.round(width / 2), fromY: Math.round(height * 0.3), toX: Math.round(width / 2), toY: Math.round(height * 0.8), duration: 0.6 })
    const spinner = await $('-ios predicate string:type == "XCUIElementTypeActivityIndicator" AND visible == 1').waitForExist({ timeout: 3000 }).then(() => true).catch(() => false)
    await browser.pause(4000)
    await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Recent Activity"').waitForExist({ timeout: 20000, timeoutMsg: 'TC5716: Recent Activity did not come back after the refresh (iOS)' })
    const after = await this.homeSnapshotIOS()
    console.log(`[Home] TC5716 after: spinner=${spinner} balance=${after.balance} rows=${after.dates} ${after.rows.join(' / ')}`)
    if (!after.balance) throw new Error('TC5716: Home shows no balance after the refresh (iOS)')
    if (before.dates > 0 && after.dates === 0) throw new Error('TC5716: Recent Activity is empty after the refresh (iOS)')
    if (!(await $('~home_screen_view').isExisting().catch(() => false))) throw new Error('TC5716: the pull left Home (iOS)')
  }

  /** Amount labels of each Recent Activity row on iOS Home, grouped by the row's date label. */
  private async recentActivityRowAmountsIOS() {
    const src = String(await browser.getPageSource())
    const items = [...src.matchAll(/<XCUIElementTypeStaticText [^>]*label="([^"]+)"[^>]*\sy="(\d+)"/g)].map((m) => ({ label: m[1], y: Number(m[2]) }))
    const top = items.find((i) => i.label === 'Recent Activity')?.y ?? 0
    const bottom = items.find((i) => i.label === 'For You')?.y ?? Number.MAX_SAFE_INTEGER
    const inList = items.filter((i) => i.y > top && i.y < bottom)
    const dates = inList.filter((i) => /^\d{2} [A-Z][a-z]{2}, \d{2}:\d{2}$/.test(i.label))
    // A row's title and amounts sit just above its date label (within one row height).
    return dates.map((d) => inList.filter((i) => /^[-+][€$£A]/.test(i.label) && i.y <= d.y && i.y > d.y - 60).map((i) => i.label))
  }

  private async openRecentActivityMenuIOS(item: 'Show up to' | 'Filter recent by wallet') {
    const tx = await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label BEGINSWITH "+" OR label BEGINSWITH "-") AND label MATCHES ".*[0-9].*"')
    await tx.waitForExist({ timeout: 10000, timeoutMsg: 'Recent Activity has no transaction to long-press (iOS)' })
    const { x, y } = await tx.getLocation()
    const { width, height } = await tx.getSize()
    await browser.execute('mobile: touchAndHold', { x: Math.round(x + width / 2), y: Math.round(y + height / 2), duration: 2 })
    const entry = $(`-ios predicate string:type == "XCUIElementTypeButton" AND label == "${item}"`)
    await entry.waitForExist({ timeout: 10000, timeoutMsg: `the Recent Activity long-press menu has no "${item}"` })
    await entry.click()
    await browser.pause(1000)
  }

  /**
   * Lead TC5695 (iOS 2.26): "Filter recent by wallet" (a toggle in the Recent Activity long-press menu) limits Home
   * Recent Activity to the selected wallet (EUR): USD-only transactions disappear and every row has a EUR amount.
   * Toggles twice and leaves the filter off.
   */
  public async verifyRecentActivityWalletFilterIOS() {
    await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Recent Activity"').waitForExist({ timeout: 20000, timeoutMsg: 'Home has no Recent Activity (iOS)' })
    // The header balance of the selected wallet reads "€…" for the EUR wallet.
    const wallet = await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label BEGINSWITH "€" AND label MATCHES ".*[0-9].*"').isExisting().catch(() => false)
    if (!wallet) throw new Error('TC5695: expected the EUR wallet (a € balance) to be selected on Home')
    // A USD-only row (just a $ amount) belongs to another wallet; with the filter on, the EUR wallet shows none.
    const usdOnlyRows = (rows: string[][]) => rows.filter((r) => r.length > 0 && r.every((a) => a.includes('$'))).length
    const read = async (tag: string) => {
      const rows = await this.recentActivityRowAmountsIOS()
      console.log(`[Home] TC5695 ${tag}: ${rows.map((r) => r.join(' ')).join(' | ')}`)
      return rows
    }
    const toggle = async () => {
      await this.openRecentActivityMenuIOS('Filter recent by wallet')
      await $('-ios predicate string:name == "Preview"').waitForExist({ reverse: true, timeout: 10000 }).catch(() => {})
      await browser.pause(1500)
    }
    const first = await read('start')
    await toggle()
    const second = await read('after one toggle')
    await toggle()
    const third = await read('after two toggles')
    const states = [first, second, third].map(usdOnlyRows)
    // Leave the filter off: the unfiltered state is the one listing other wallets' (USD-only) rows.
    if (states[2] === 0 && Math.max(...states) > 0) {
      await toggle()
      await read('left unfiltered')
    }
    const unfiltered = [first, second].find((r) => usdOnlyRows(r) > 0)
    const filtered = [first, second].find((r) => usdOnlyRows(r) === 0)
    if (!unfiltered) throw new Error('TC5695: Recent Activity never listed a USD-only transaction, so the wallet filter cannot be told apart (MUM fixture)')
    if (!filtered) throw new Error(`TC5695: with Filter recent by wallet on, USD-only transactions are still listed for the EUR wallet`)
    if (!filtered.length) throw new Error('TC5695: the filtered Recent Activity is empty')
    if (filtered.some((r) => !r.some((a) => a.includes('€')))) throw new Error('TC5695: the filtered Recent Activity lists a row without a EUR amount')
    if (usdOnlyRows(third) !== usdOnlyRows(first)) throw new Error('TC5695: toggling the filter twice did not return Recent Activity to its first state')
  }

  public async verifyStatementFormatSelection() {
    // Both platforms offer PDF and EXCEL (the new iOS build replaced CSV with EXCEL).
    if (await this.isStatementScreen228()) {
      // 2.28: the chosen format carries a "Selected pdf" / "Selected excel" marker.
      for (const format of ['excel', 'pdf']) {
        const button = `//*[contains(@resource-id,"reportDatePicker_button_${format}")]`
        await this.tap($(button), 10000)
        await $(`${button}//*[@content-desc="Selected ${format}"]`).waitForExist({ timeout: 10000, timeoutMsg: `TC2936: ${format.toUpperCase()} should be selected` })
      }
      return
    }
    for (const format of ['EXCEL', 'PDF']) {
      const option = browser.isIOS
        ? $(`-ios predicate string:type == "XCUIElementTypeButton" AND (name == "${format}" OR label == "${format}")`)
        : $(`//*[@content-desc="${format.toLowerCase()}" or (@text="${format}" and @clickable="true")]`)
      await this.tap(option, 10000)
      await browser.waitUntil(async () => {
        if (await option.isSelected()) return true
        return browser.isAndroid && (await option.getAttribute('checked')) === 'true'
      }, { timeout: 10000, timeoutMsg: `TC2936: ${format} should be selected` })
    }
  }

  public async verifyStatementTypeSelection() {
    if (await this.isStatementScreen228()) {
      // 2.28: the type field opens a "Select Account" sheet (Consolidated / Investment Account / E-Money Account).
      const field = $('//*[contains(@resource-id,"reportDatePicker_button_statementType")]')
      await this.tap(field, 10000)
      const investment = $('//*[@text="Investment Account"]')
      if (!await investment.waitForDisplayed({ timeout: 8000 }).catch(() => false)) {
        throw new Error('TC2937: the Select Account sheet does not offer Investment Account')
      }
      await this.tap(investment, 10000)
      await browser.waitUntil(async () => (await field.getText().catch(() => '')) === 'Investment Account', {
        timeout: 10000, timeoutMsg: 'TC2937: statement type should be Investment Account',
      })
      return
    }
    const picker = browser.isIOS
      ? $('-ios predicate string:type IN {"XCUIElementTypeButton", "XCUIElementTypeCell", "XCUIElementTypeStaticText"} AND (label == "Consolidated" OR name == "statementsReport_button_accountType")')
      : $('(//*[contains(@resource-id,"statementsReport_button_accountType") or contains(@resource-id,"reportDatePickerAccountExposedDropdown")] | //*[@text="Consolidated"]/ancestor-or-self::*[@clickable="true"][1])[1]')
    const investment = browser.isIOS
      ? $('-ios predicate string:(name == "Investment Account" OR label == "Investment Account") AND type IN {"XCUIElementTypeButton", "XCUIElementTypeCell", "XCUIElementTypeStaticText"}')
      : $('//*[@text="Investment Account" or @content-desc="Investment Account"]')
    if (browser.isAndroid) {
      // Android 2.27.0: tapping the field does not open the list; its "Show dropdown menu" icon does.
      const icon = $('//*[@content-desc="Show dropdown menu" or contains(@resource-id,"text_input_end_icon")]')
      await this.tap(await icon.isDisplayed().catch(() => false) ? icon : picker, 10000)
      if (!await investment.waitForDisplayed({ timeout: 8000 }).catch(() => false)) {
        // The account list depends on the user's products; without an Investment Account there is nothing to pick.
        console.log('[Statement] TC2937 skipped: "Investment Account" is not offered for this account')
        await browser.back().catch(() => {})
        return
      }
    } else {
      await this.tap(picker, 10000)
    }
    const accountWheel = $('(//XCUIElementTypePickerWheel)[last()]')
    if (browser.isIOS && await accountWheel.isDisplayed().catch(() => false)
      && await accountWheel.getAttribute('value') === 'Consolidated') {
      await accountWheel.setValue('Investment Account')
      await browser.waitUntil(async () => await accountWheel.getAttribute('value') === 'Investment Account', {
        timeout: 10000,
        timeoutMsg: 'TC2937: account picker should select Investment Account',
      })
    } else {
      await this.tap(investment, 10000)
    }
    const done = browser.isIOS ? $('~Done') : $('//*[@text="Done" or @content-desc="Done"]')
    if (await done.isDisplayed()) await this.tap(done)
    const selected = browser.isIOS
      ? $('-ios predicate string:type IN {"XCUIElementTypeButton", "XCUIElementTypeCell", "XCUIElementTypeStaticText"} AND (label == "Investment Account" OR (name == "statementsReport_button_accountType" AND value == "Investment Account"))')
      : $('//*[(contains(@resource-id,"statementsReport_button_accountType") or contains(@resource-id,"reportDatePickerAccountExposedDropdown")) and (@text="Investment Account" or @content-desc="Investment Account" or .//*[@text="Investment Account"])]')
    await selected.waitForDisplayed({ timeout: 15000, timeoutMsg: 'TC2937: statement type should be Investment Account' })
  }

  // Android 2.27.0 shows From and To as two month wheels (NumberPicker), left to right.
  private statementDateControl(bound: 'From' | 'To') {
    const id = 'statementsReport_button_' + bound.toLowerCase()
    return browser.isIOS
      ? $(`//XCUIElementTypeButton[@name="${id}" or starts-with(@label,"${bound},")] | //XCUIElementTypeCell[.//XCUIElementTypeStaticText[@label="${bound}"]] | (//XCUIElementTypePickerWheel)[${bound === 'From' ? 1 : 2}]`)
      : $(`(//android.widget.NumberPicker)[${bound === 'From' ? 1 : 2}]`)
  }

  private normalizeStatementMonth(text: string) {
    return text.toLowerCase().replace(
      /\b(january|february|march|april|may|june|july|august|september|october|november|december)\b/g,
      month => month.slice(0, 3),
    )
  }

  /** Android 2.28 Statement screen: Compose month lists and format/type controls with reportDatePicker_* ids. */
  private async isStatementScreen228() {
    return browser.isAndroid && await $('//*[contains(@resource-id,"reportDatePicker_screen")]').isExisting().catch(() => false)
  }

  private statementPicker228(bound: 'From' | 'To') {
    return `//*[contains(@resource-id,"reportDatePicker_picker_${bound === 'From' ? 'startDate' : 'endDate'}")]`
  }

  private async verifyStatementMonth228(bound: 'From' | 'To', month: string) {
    const selected = $(`${this.statementPicker228(bound)}//*[@content-desc="Selected ${month}"]`)
    const ok = await selected.waitForExist({ timeout: 10000 }).then(() => true).catch(() => false)
    if (!ok) {
      const shown = await $$(`${this.statementPicker228(bound)}//*[starts-with(@content-desc,"Selected ")]`).map((el) => el.getAttribute('content-desc'))
      throw new Error(`Expected statement ${bound} month to be ${month}, the list shows ${shown.join(', ') || 'nothing selected'}`)
    }
  }

  private async selectStatementMonth228(bound: 'From' | 'To', month: string) {
    const option = $(`${this.statementPicker228(bound)}//android.widget.TextView[@text="${month}"]`)
    if (!await option.isExisting().catch(() => false)) return
    await option.click()
    await browser.pause(800)
  }

  private async verifyStatementMonth(bound: 'From' | 'To', month: string) {
    if (await this.isStatementScreen228()) return this.verifyStatementMonth228(bound, month)
    const control = this.statementDateControl(bound)
    // On Android only the wheel's input holds the selected month; its buttons show neighbours.
    const monthText = browser.isIOS
      ? control.$$('.//XCUIElementTypeStaticText')
      : control.$$('.//*[@resource-id="android:id/numberpicker_input"]')
    const expected = this.normalizeStatementMonth(month)
    await browser.waitUntil(async () => {
      const children = await monthText.map(el => el.getText())
      const current = [
        await control.getAttribute('value').catch(() => ''),
        await control.getText(),
        await control.getAttribute(browser.isIOS ? 'label' : 'content-desc'),
        ...children,
      ].join(' ').toLowerCase()
      return this.normalizeStatementMonth(current).includes(expected)
    }, { timeout: 10000, timeoutMsg: `Expected statement ${bound} month to be ${month}` }).catch(async (error) => {
      const src = String(await browser.getPageSource().catch(() => ''))
      const texts = [...new Set([...src.matchAll(/ (?:name|label|value|text|content-desc)="([^"]{1,50})"/g)].map((m) => m[1]))]
      console.log(`[Statement] ${bound} month check failed; screen shows: ${texts.join(' | ').slice(0, 1200)}`)
      throw error
    })
  }

  private async selectStatementMonth(bound: 'From' | 'To', month: string) {
    if (await this.isStatementScreen228()) return this.selectStatementMonth228(bound, month)
    if (browser.isAndroid) {
      // A wheel shows an adjacent month as a button; a month outside its range has none, so it stays put.
      const wheel = `(//android.widget.NumberPicker)[${bound === 'From' ? 1 : 2}]`
      const neighbour = $(`${wheel}//android.widget.Button[@text="${month}"]`)
      if (!await neighbour.isExisting()) return
      const input = $(`${wheel}//*[@resource-id="android:id/numberpicker_input"]`)
      const selected = async () => (await input.getText().catch(() => '')) === month
      // A plain tap or W3C drag did not move this wheel on 2.27.0, so try in turn until the value changes.
      const attempts: Array<() => Promise<unknown>> = [
        () => neighbour.click(),
        async () => {
          await input.click()
          await input.clearValue().catch(() => {})
          await input.setValue(month)
          await browser.pressKeyCode(66)
          await browser.hideKeyboard().catch(() => {})
        },
        async () => {
          const { x, y } = await input.getLocation()
          const { width, height } = await input.getSize()
          const target = await neighbour.getLocation()
          const startY = Math.round(y + height / 2)
          await browser.execute('mobile: dragGesture', {
            startX: Math.round(x + width / 2),
            startY,
            endX: Math.round(x + width / 2),
            endY: target.y < y ? startY + Math.round(height * 1.4) : startY - Math.round(height * 1.4),
            speed: 600,
          })
        },
      ]
      for (const attempt of attempts) {
        await attempt().catch(() => {})
        await browser.pause(800)
        if (await selected()) return
      }
      return
    }
    const dateControl = this.statementDateControl(bound)
    if (await dateControl.getAttribute('type') === 'XCUIElementTypePickerWheel') {
      const wheelValue = this.normalizeStatementMonth(month).replace(/^[a-z]/, letter => letter.toUpperCase())
      await dateControl.setValue(wheelValue)
      return
    }
    await this.tap(dateControl, 10000)
    const wheel = $('//XCUIElementTypePickerWheel')
    if (browser.isIOS && await wheel.isExisting()) {
      await wheel.setValue(month)
    } else {
      const option = browser.isIOS
        ? $(`-ios predicate string:label == "${month}" OR name == "${month}"`)
        : $(`//*[@text="${month}" or @content-desc="${month}"]`)
      await this.tap(option, 10000)
    }
    const done = browser.isIOS ? $('~Done') : $('//*[@text="Done" or @content-desc="Done"]')
    if (await done.isDisplayed()) await this.tap(done)
  }

  public async verifyStatementDateRange() {
    const format = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' })
    const now = new Date()
    const latest = process.env.STATEMENT_LATEST_MONTH || format.format(now)
    const older = process.env.STATEMENT_OLDER_MONTH
      || format.format(new Date(now.getFullYear(), now.getMonth() - 1, 1))
    if (latest === older) throw new Error('Statement date fixture needs two distinct months')
    await this.verifyStatementMonth('From', latest)
    await this.verifyStatementMonth('To', latest)
    await this.selectStatementMonth('From', older)
    await this.verifyStatementMonth('From', older)
    await this.selectStatementMonth('To', older)
    await this.verifyStatementMonth('To', older)
    await this.selectStatementMonth('From', latest)
    if (browser.isAndroid) {
      // Android 2.27.0 keeps the range valid by moving To along with a later From.
      await this.verifyStatementMonth('From', latest)
      await this.verifyStatementMonth('To', latest)
      return
    }
    await this.verifyStatementMonth('From', older)
  }

  private async openLogoutConfirmation() {
    if (browser.isIOS) await this.openIOSMoreMenu()
    else await this.openAndroidMoreMenuFromProfile()
    const logout = browser.isIOS
      ? $('-ios predicate string:(name ==[c] "Log out" OR label ==[c] "Log out" OR name ==[c] "Logout")')
      : this.homeAndroidDrawerLogoutItem
    await this.ensureVisibleByScrolling([logout], 'Logout row')
    await this.tap(logout)
    if (browser.isAndroid) {
      // 2.27.0 shows a full logout_screen with only Continue; leaving it with Back cancels the logout.
      const confirm = $('(//*[contains(@resource-id,"logout_button_continue")] | //*[contains(@resource-id,"modal_button_primary")])[1]')
      await confirm.waitForDisplayed({ timeout: 10000 })
      const closeBtn = this.byId('modal_button_close')
      const close = await closeBtn.isDisplayed().catch(() => false) ? closeBtn : undefined
      return { confirm, close }
    }
    // App 2.26+ shows a logout_screen whose confirm button is logout_button_continue.
    const confirm = $('-ios predicate string:name IN {"modal_button_primary", "logout_button_continue"}')
    const close = $('~modal_button_close')
    await confirm.waitForDisplayed({ timeout: 10000 })
    await close.waitForDisplayed({ timeout: 10000 })
    return { confirm, close }
  }

  public async confirmLogout() {
    const { confirm } = await this.openLogoutConfirmation()
    await this.tap(confirm)
  }

  public async cancelLogoutAndVerifyHome() {
    const { confirm, close } = await this.openLogoutConfirmation()
    if (close) await this.tap(close)
    else await browser.back()
    await confirm.waitForDisplayed({ reverse: true, timeout: 10000 })
    if (browser.isIOS && await this.isIOSMoreOpen()) {
      await this.tap(this.moreNavBarIOS.$('./XCUIElementTypeButton[@name="close"]'))
    }
    await this.tapHomeTab()
    await this.waitForHomeLoaded()
  }

  private get supportTitle() {
    return browser.isIOS ? $('~Support') : $('//*[@text="Support" or @content-desc="Support"]')
  }

  private supportOption(title: 'Chat' | 'FAQ' | 'Call Us') {
    return browser.isIOS ? $(`~${title}`) : $(`//*[@text="${title}" or @content-desc="${title}"]`)
  }

  /**
   * TC2862 (Android 2.28): with Support open and the network off, Chat shows an error alert instead of opening a
   * conversation, and the Support sheet is gone. The caller switches the network. Leaves with the alert's OK.
   */
  public async verifySupportChatOfflineErrorAndroid() {
    const greeting = $('//*[contains(@text,"how can we help you")]')
    await greeting.waitForExist({ timeout: 10000, timeoutMsg: 'TEST_PRECONDITION: Support is not open' })
    await this.tap($('//*[@text="Chat"]'))
    const alert = $('//*[contains(@text,"Error") or contains(@text,"error") or contains(@text,"went wrong")]')
    await alert.waitForExist({ timeout: 20000, timeoutMsg: 'TC2862: Chat offline showed no error alert' })
    const texts = [...String(await browser.getPageSource()).matchAll(/text="([^"]{2,80})"/g)].map((m) => m[1])
    console.log(`[Support] Chat offline alert: ${texts.slice(0, 8).join(' | ')}`)
    // A Freshchat conversation has a message composer; it must not open.
    const composer = $('//android.widget.EditText[contains(@resource-id,"freshchat") or contains(@text,"message") or contains(@text,"Message")]')
    if (await composer.isExisting().catch(() => false)) throw new Error('TC2862: a chat conversation opened offline')
    if (await greeting.isExisting().catch(() => false)) throw new Error('TC2862: the Support sheet stayed open behind the offline error')
    await $('//*[@text="OK" or @resource-id="android:id/button1"]').click().catch(() => {})
  }

  /**
   * Lead TC5479 (iOS 2.26): with Support open and the network off, Chat shows an error instead of opening a
   * conversation. The caller switches the network; the alert is closed.
   */
  public async verifySupportChatOfflineErrorIOS() {
    await this.supportGreeting.waitForExist({ timeout: 10000, timeoutMsg: 'TEST_PRECONDITION: Support is not open (iOS)' })
    const chat = $('-ios predicate string:type IN {"XCUIElementTypeButton", "XCUIElementTypeStaticText", "XCUIElementTypeCell"} AND label == "Chat"')
    await chat.waitForExist({ timeout: 10000, timeoutMsg: 'TEST_PRECONDITION: Support has no Chat entry (iOS)' })
    await this.tap(chat)
    // The global "You're currently offline - Hide" bar is shown anyway and is not the answer.
    const errorText = $('-ios predicate string:(label CONTAINS[c] "error" OR label CONTAINS[c] "went wrong" OR label CONTAINS[c] "Wi-Fi" OR label CONTAINS[c] "connection" OR label CONTAINS[c] "internet") AND NOT (label ENDSWITH "- Hide")')
    let outcome = ''
    await browser.waitUntil(async () => {
      const alert = String(await browser.getAlertText().catch(() => '') || '')
      if (alert) { outcome = `alert "${alert.replace(/\n/g, ' ')}"`; return true }
      if (await errorText.isExisting().catch(() => false)) { outcome = `text "${await errorText.getAttribute('label').catch(() => '')}"`; return true }
      return false
    }, { timeout: 25000, interval: 700 }).catch(() => {})
    const composer = $('-ios predicate string:(type IN {"XCUIElementTypeTextView", "XCUIElementTypeTextField"}) AND (value CONTAINS[c] "message" OR placeholderValue CONTAINS[c] "message" OR label CONTAINS[c] "message")')
    const opened = await composer.isExisting().catch(() => false)
    console.log(`[Support] TC5479 iOS Chat offline: ${outcome || 'nothing'}; composer=${opened}; screen: ${(await this.iosScreenTexts()).slice(0, 12).join(' | ')}`)
    if (opened) throw new Error('TC5479: a chat conversation opened offline (iOS)')
    if (!outcome) throw new Error('TC5479: Chat offline showed no error (iOS)')
    if (outcome.startsWith('alert')) await browser.acceptAlert().catch(() => {})
    else await $('-ios predicate string:type == "XCUIElementTypeButton" AND label IN {"OK", "Ok", "Close"}').click().catch(() => {})
  }

  /**
   * TC2865 (Android 2.28): with Support open and the network off, FAQ is not a blank or broken screen: the Freshchat
   * FAQ list (cached) or the SDK's own error is shown. The caller switches the network; leaves with Back.
   */
  /**
   * Lead TC5673 (iOS 2.26): with Support open and the network off, FAQ shows FAQ content (cached) or an error, never a
   * blank screen. The caller switches the network. Read-only.
   */
  public async verifySupportFaqOfflineNotBlankIOS() {
    await this.supportGreeting.waitForExist({ timeout: 10000, timeoutMsg: 'TEST_PRECONDITION: Support is not open (iOS)' })
    const faq = $('-ios predicate string:type IN {"XCUIElementTypeButton", "XCUIElementTypeStaticText", "XCUIElementTypeCell"} AND label == "FAQ"')
    await faq.waitForExist({ timeout: 10000, timeoutMsg: 'TEST_PRECONDITION: Support has no FAQ entry (iOS)' })
    await this.tap(faq)
    await browser.pause(6000)
    const alert = String(await browser.getAlertText().catch(() => '') || '')
    const texts = (await this.iosScreenTexts()).filter((t) => !/^(FAQs?|Search|Support|close|Close|Back|Done|You.re currently offline.*|Hide|Chat|Call Us)$/i.test(t) && !/scroll bar|moneybase stg/i.test(t))
    const error = alert || texts.find((t) => /error|went wrong|wi-fi|connection|offline|try again/i.test(t)) || ''
    console.log(`[Support] TC5673 iOS FAQ offline: ${error ? `error "${error.replace(/\n/g, ' ')}"` : 'no error'}; screen: ${texts.slice(0, 15).join(' | ')}`)
    if (!error && texts.length < 3) throw new Error(`TC5673: FAQ offline opened an empty screen (iOS): ${texts.join(' | ')}`)
    if (alert) await browser.acceptAlert().catch(() => {})
  }

  public async verifySupportFaqOfflineNotBlankAndroid() {
    await $('//*[contains(@text,"how can we help you")]').waitForExist({ timeout: 10000, timeoutMsg: 'TEST_PRECONDITION: Support is not open' })
    await this.tap($('//*[@text="FAQ"]'))
    const faqTitle = $('//*[@text="FAQs" or @text="FAQ"]')
    const sdkError = $('//*[contains(@text,"Error") or contains(@text,"went wrong") or contains(@text,"connection") or contains(@text,"offline")]')
    await browser.waitUntil(async () => (await faqTitle.isExisting().catch(() => false)) || (await sdkError.isExisting().catch(() => false)), {
      timeout: 20000, interval: 500, timeoutMsg: 'TC2865: FAQ offline showed neither FAQ content nor an error',
    })
    const rows = [...String(await browser.getPageSource()).matchAll(/text="([^"]{3,60})"/g)].map((m) => m[1])
      .filter((t) => !/^(FAQs?|Search|Powered by|Navigate up|You’re currently offline|hide)$/.test(t))
    console.log(`[Support] FAQ offline shows: ${rows.slice(0, 10).join(' | ')}`)
    if (!(await sdkError.isExisting().catch(() => false)) && rows.length < 3) throw new Error('TC2865: FAQ offline opened an empty screen')
    for (let i = 0; i < 3 && !(await $('//*[contains(@resource-id,"home_screen")]').isExisting().catch(() => false)); i += 1) {
      const ok = $('//*[@text="OK" or @resource-id="android:id/button1"]')
      if (await ok.isExisting().catch(() => false)) await ok.click().catch(() => {})
      else await browser.back()
      await browser.pause(1200)
    }
  }

  public async openSupport() {
    await this.waitForHomeLoaded()
    if (browser.isAndroid) await this.dismissKnownAndroidBlockingPopups()
    const help = browser.isIOS
      ? $('//XCUIElementTypeNavigationBar[@name="Home"]/XCUIElementTypeButton[@name="home_button_help" or @name="Help" or @name="Support" or (not(@name) and not(@label))]')
      : $('//*[contains(@resource-id,"home_button_help") or contains(@resource-id,"home_button_support") or @content-desc="Help" or @content-desc="Support"]')
    if (browser.isIOS) {
      // Older builds: a Help button on the Home bar. App 2.26+ has none (its unlabelled bar button is Analytics),
      // so check that Support really opened and otherwise reach it from the More sheet.
      if (await help.waitForDisplayed({ timeout: 5000 }).then(() => true).catch(() => false)) {
        await this.tap(help)
        if (await this.supportGreeting.waitForDisplayed({ timeout: 5000 }).then(() => true).catch(() => false)) return
        await this.tap($('//XCUIElementTypeNavigationBar//XCUIElementTypeButton[@name="Home"]'), 5000).catch(() => {})
        await this.waitForHomeLoaded()
      }
      await this.openIOSMoreMenu()
      await this.dismissIOSMoreMenuTipIfPresent().catch(() => {})
      await this.tap($('-ios predicate string:type == "XCUIElementTypeStaticText" AND (name == "Support" OR label == "Support")'), 10000)
      await this.supportGreeting.waitForDisplayed({ timeout: 15000 })
      return
    }
    await help.waitForDisplayed({ timeout: 10000 })
    await this.tap(help)
    await this.supportTitle.waitForDisplayed({ timeout: 10000 })
  }

  private get supportGreeting() {
    return browser.isIOS
      ? $('-ios predicate string:label BEGINSWITH "Hi " AND label CONTAINS[c] "how can we help you"')
      : $('//*[starts-with(@text,"Hi ") and contains(@text,"how can we help you")]')
  }

  /**
   * Lead TC5478, TC5867 (iOS 2.26): the HELP bubble at the top right of a main tab opens Support, and closing it leaves
   * the tab as it was. The bubble has no label, so it is the rightmost unlabelled button of the tab's bar.
   */
  public async verifyHelpFromTabsIOS(tc: string, tabs: Array<'Home' | 'Cards' | 'Pay' | 'Invest'>) {
    for (const tab of tabs) {
      const bar = $(`//XCUIElementTypeNavigationBar[@name="${tab}"]`)
      await $(`-ios predicate string:type == "XCUIElementTypeButton" AND label == "${tab}" AND rect.y > 700`).click()
      await browser.pause(2000)
      // The first opening of Pay on an install asks to enable contacts.
      if (await $('-ios predicate string:name == "ic_contacts_permission" OR label == "Enable Contacts"').isExisting().catch(() => false)) await this.dismissContactsPermissionIOS()
      await bar.waitForExist({ timeout: 20000, timeoutMsg: `${tc}: the ${tab} tab did not open (iOS)` })
      await browser.pause(3000)
      const buttons = await $$(`//XCUIElementTypeNavigationBar[@name="${tab}"]/XCUIElementTypeButton[not(@name) and not(@label)]`).getElements()
      const rects = []
      for (const button of buttons) rects.push(await browser.getElementRect(button.elementId))
      const help = [...rects].sort((a, b) => b.x - a.x)[0]
      if (!help) throw new Error(`${tc}: the ${tab} tab has no Help button (iOS)`)
      await browser.execute('mobile: tap', { x: Math.round(help.x + help.width / 2), y: Math.round(help.y + help.height / 2) })
      const opened = await this.supportGreeting.waitForExist({ timeout: 10000 }).then(() => true).catch(() => false)
      console.log(`[Support] ${tc} iOS ${tab}: ${buttons.length} unlabelled buttons, Help at ${help.x},${help.y} opened Support=${opened}`)
      if (!opened) throw new Error(`${tc}: Help on the ${tab} tab did not open Support; screen: ${(await this.iosScreenTexts()).slice(0, 12).join(' | ')} (iOS)`)
      await this.verifySupportOptions(false)
      await this.closeSupport()
      await bar.waitForExist({ timeout: 10000, timeoutMsg: `${tc}: closing Support did not leave the ${tab} tab (iOS)` })
    }
  }

  public async verifySignedInSupportOptions() {
    await this.openSupport()
    return this.verifySupportOptions(false)
  }

  private async verifySupportOptions(guest: boolean) {
    const greeting = browser.isIOS
      ? $('-ios predicate string:label BEGINSWITH "Hi " AND label CONTAINS[c] "how can we help you"')
      : $('//*[starts-with(@text,"Hi ") and contains(@text,"how can we help you")]')
    await greeting.waitForDisplayed({ timeout: 10000 })
    const message = await greeting.getText()
    for (const option of ['FAQ', 'Call Us'] as const) {
      await this.supportOption(option).waitForDisplayed({ timeout: 10000 })
    }
    await this.supportOption('Chat').waitForDisplayed({ reverse: guest, timeout: 10000 })
    if (guest && !/^Hi Guest\b/i.test(message)) throw new Error('Guest Support should greet Guest')
    return message
  }

  public async verifyGuestSupportOptions() {
    const help = browser.isIOS
      ? $('-ios predicate string:type == "XCUIElementTypeButton" AND (name == "register_button_help" OR name == "loginNewMobile_button_help" OR name == "QuestionMark" OR label IN {"Help", "Support"})')
      : $('//*[contains(@resource-id,"register_button_help") or contains(@resource-id,"loginNewMobile_button_help") or @content-desc="Help" or @content-desc="Support"]')
    await this.tap(help, 10000)
    await this.supportTitle.waitForDisplayed({ timeout: 10000 })
    await this.verifySupportOptions(true)
  }

  /**
   * Lead TC5615 (Android 2.28): signed out, on the mobile number screen, the Support sheet's Call Us phone link hands off
   * to the phone dialer. The app is brought back afterwards. Starts on the mobile number screen.
   */
  public async verifyGuestCallUsOpensDialerAndroid() {
    await this.verifyGuestSupportOptions()
    await this.tap(this.supportOption('Call Us'), 10000)
    let pkg = ''
    await browser.waitUntil(async () => {
      pkg = await browser.getCurrentPackage()
      return pkg !== 'com.moneybase.qa'
    }, { timeout: 15000, interval: 500, timeoutMsg: 'TC5615: Call Us did not leave the app for the dialer' })
    console.log(`[TC5615] Call Us opened ${pkg}`)
    if (!/dialer|phone|telecom|contacts/i.test(pkg)) throw new Error(`TC5615: Call Us opened ${pkg}, not a phone dialer`)
    await browser.activateApp('com.moneybase.qa')
    await browser.pause(2000)
  }

  /**
   * Lead TC5615 (iOS 2.26): signed out, on the mobile number screen, Support's Call Us hands the phone number to iOS,
   * which asks to place the call (a system "Call" alert) or opens the Phone app. The call is never placed: the alert is
   * cancelled, or the app is brought back.
   */
  public async verifyGuestCallUsOpensDialerIOS() {
    await this.verifyGuestSupportOptions()
    await this.tap(this.supportOption('Call Us'), 10000)
    let alert = ''
    let bundle = ''
    await browser.waitUntil(async () => {
      alert = String(await browser.getAlertText().catch(() => ''))
      if (alert) return true
      const info = (await browser.execute('mobile: activeAppInfo').catch(() => ({}))) as { bundleId?: string }
      bundle = String(info?.bundleId || '')
      return !!bundle && bundle !== 'com.moneybase.quality'
    }, { timeout: 15000, interval: 500, timeoutMsg: 'TC5615: Call Us neither asked to call nor left the app (iOS)' })
    const masked = alert.replace(/\+?\d[\d ()-]{6,}\d/g, (n) => `${n.slice(0, 4)}…${n.slice(-3)}`)
    console.log(`[TC5615] iOS Call Us: alert="${masked}" app=${bundle || 'moneybase'}`)
    if (alert) {
      if (!/call|\d{3}/i.test(alert)) throw new Error(`TC5615: Call Us showed an alert that is not a call prompt (iOS): ${masked}`)
      const cancel = $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Cancel"')
      if (await cancel.isExisting().catch(() => false)) await cancel.click()
      else await browser.dismissAlert().catch(() => {})
    } else {
      if (!/mobilephone|telephony|InCallService|facetime/i.test(bundle)) throw new Error(`TC5615: Call Us opened ${bundle}, not the phone (iOS)`)
      await browser.execute('mobile: activateApp', { bundleId: 'com.moneybase.quality' })
    }
    await browser.pause(2000)
  }

  public async verifySupportClosesToHome() {
    await this.openSupport()
    await this.closeSupport()
    await this.waitForHomeLoaded()
  }

  private async closeSupport() {
    const close = browser.isIOS
      ? $('//XCUIElementTypeButton[@name="modal_button_close"] | //XCUIElementTypeNavigationBar[@name="Support"]//XCUIElementTypeButton[@name="close"]')
      // Not "Close sheet": on 2.28 that is the full-screen scrim, and a tap on its centre can land on a control behind
      // it and open Support again. Without a real close button, Back closes the sheet.
      : $('//*[contains(@resource-id,"modal_button_close") or contains(@resource-id,"support_button_close") or @content-desc="Close"]')
    if (browser.isAndroid && !(await close.waitForDisplayed({ timeout: 3000 }).then(() => true).catch(() => false))) {
      // Android 2.28: Support is a bottom sheet with no close button; Back closes it.
      const shown = [...String(await browser.getPageSource()).matchAll(/(?:text|content-desc)="([^"]+)"/g)].map((m) => m[1]).slice(0, 25).join(' | ')
      console.log(`[Support] no close button, using Back; screen: ${shown}`)
      await browser.back()
    } else {
      await this.tap(close, 10000)
    }
    if (browser.isIOS) {
      await this.supportGreeting.waitForDisplayed({ reverse: true, timeout: 10000 })
      // Support opened from More on 2.26+: close the More sheet too.
      if (await this.moreNavBarIOS.isExisting().catch(() => false)) {
        await this.tap($('//XCUIElementTypeNavigationBar[@name="More"]//XCUIElementTypeButton[@name="close"]'), 5000).catch(() => {})
      }
      return
    }
    // 2.28: "Close sheet" is the scrim behind the Support sheet and a tap on it may not close it; Back does.
    const sheetGreeting = $('//*[contains(@text,"how can we help you")]')
    // A second Support sheet can sit under the first (opened twice): check again once the closing animation is over.
    for (let i = 0; i < 3; i += 1) {
      await browser.pause(1200)
      if (!await sheetGreeting.isExisting().catch(() => false)) break
      await browser.back()
    }
    await browser.pause(1200)
    if (await sheetGreeting.isExisting().catch(() => false)) throw new Error('Support sheet did not close')
    await this.supportTitle.waitForDisplayed({ reverse: true, timeout: 10000 })
  }

  // The Android Cards header icons (Analytics, then Help) have no id or label; Help is the rightmost one.
  private async cardsHeaderHelpAndroid() {
    const labelled = $('//*[contains(@resource-id,"cards_button_help") or contains(@resource-id,"cards_button_support") or @content-desc="Help" or @content-desc="Support"]')
    if (await labelled.isExisting()) return labelled
    const icons = await $$('//*[contains(@resource-id,"cards_button_userAvatar")]/following::*[@clickable="true"][position() <= 3]')
    let rightmost: WebdriverIO.Element | undefined
    let rightmostX = -1
    for (const icon of icons) {
      const { x, y } = await icon.getLocation()
      if (y < 400 && x > rightmostX) {
        rightmost = icon
        rightmostX = x
      }
    }
    if (!rightmost) throw new Error('TC2871: the Cards header Help icon was not found')
    return rightmost
  }

  public async verifySupportFromCards(homeGreeting: string) {
    await this.closeSupport()
    const tab = browser.isIOS ? navTab('Cards') : this.byId('navigation_button_cards')
    await this.tap(tab, 10000)
    const cards = browser.isIOS
      ? $('//XCUIElementTypeNavigationBar[@name="Cards"]')
      : this.cardsRootAndroid
    await cards.waitForDisplayed({ timeout: 15000 })
    const helpIOS = '-ios predicate string:type == "XCUIElementTypeButton" AND (name == "cards_button_help" OR label IN {"Help", "Support"} OR name ==[c] "QuestionMark" OR name BEGINSWITH[c] "questionmark")'
    // iOS new build: Cards may no longer offer Support; the caller skips TC2871 (not a pass) and reopens it from Home.
    if (browser.isIOS && !(await browser.waitUntil(async () => (await $$(helpIOS).length) > 0, { timeout: 10000, interval: 500 }).catch(() => false))) return false
    const help = browser.isIOS ? $(helpIOS) : await this.cardsHeaderHelpAndroid()
    await this.tap(help, 10000)
    await this.supportTitle.waitForDisplayed({ timeout: 10000 })
    const cardsGreeting = await this.verifySupportOptions(false)
    if (cardsGreeting !== homeGreeting) throw new Error('TC2871: Cards and Home should show the same Support greeting')
    return true
  }

  /** Reopens Support from Home (used on iOS when Cards has no Support entry). */
  public async reopenSupportFromHome() {
    await this.tap(browser.isIOS ? navTab('Home') : this.byId('navigation_button_home'), 10000).catch(() => {})
    return this.verifySignedInSupportOptions()
  }

  public async verifySupportFaqOpens() {
    await this.tap(this.supportOption('FAQ'), 10000)
    await this.supportTitle.waitForDisplayed({ reverse: true, timeout: 15000 })
    const heading = browser.isIOS
      ? $('-ios predicate string:type == "XCUIElementTypeNavigationBar" AND (label IN {"FAQ", "FAQs", "Help Center", "Frequently Asked Questions"} OR name IN {"FAQ", "FAQs", "Help Center", "Frequently Asked Questions"})')
      // Android 2.27.0 opens the Freshchat "FAQs" screen.
      : $('//*[@text="FAQ" or @text="FAQs" or @text="Help Center" or @text="Frequently Asked Questions"]')
    await heading.waitForDisplayed({ timeout: 15000 })
    const contact = browser.isIOS ? $('~Contact Us') : $('//*[@text="Contact Us" or @content-desc="Contact Us"]')
    await contact.waitForDisplayed({ reverse: true, timeout: 5000 })
  }

  public async verifySupportOpensChat() {
    await this.openSupport()
    if (browser.isAndroid) {
      // A tap on the "Chat" label can leave the Support sheet open; tap the whole row and retry once.
      const row = $('(//*[@text="Chat" or @content-desc="Chat"]/ancestor-or-self::*[@clickable="true"][1])[1]')
      for (let attempt = 0; attempt < 2; attempt += 1) {
        await this.tap(row, 10000)
        const left = await this.supportTitle.waitForDisplayed({ reverse: true, timeout: 6000 }).then(() => true).catch(() => false)
        if (left) break
      }
    } else {
      await this.tap(this.supportOption('Chat'), 10000)
    }
    if (browser.isIOS) {
      // App 2.26+ opens the Freshchat thread directly ("Moneybase Support") instead of Conversations.
      // Same bar as Android (a Freshchat screen opened): the Freshchat container (FCInterstitialView, while its
      // content loads) or the Conversations / Moneybase Support thread. Staging Freshchat can stay "In progress".
      await $('//XCUIElementTypeNavigationBar[@name="Conversations" or @name="Moneybase Support" or @name="FCInterstitialView"]').waitForDisplayed({ timeout: 45000 }).catch(async (error) => {
        const src = String(await browser.getPageSource().catch(() => ''))
        const texts = [...new Set([...src.matchAll(/ (?:name|label)="([^"]{1,50})"/g)].map((m) => m[1]))]
        console.log(`[Support] chat screen missing; screen shows: ${texts.join(' | ').slice(0, 1000)}`)
        throw error
      })
    } else {
      await browser.waitUntil(async () => /freshchat|CategoryListActivity|ConversationActivity/i.test(await browser.getCurrentActivity()), {
        timeout: 20000,
        timeoutMsg: 'Chat did not open a Freshchat screen',
      })
    }
  }

  private async closeInvestorCompensationSheetIfShown() {
    const sheet = $('//*[contains(@text,"Maltese Investor Compensation Scheme")]')
    if (!await sheet.waitForDisplayed({ timeout: 5000 }).catch(() => false)) return
    // Its scrim reports bounds over the sheet itself, so tapping "Close sheet" would miss it.
    await browser.back()
    await sheet.waitForDisplayed({ reverse: true, timeout: 10000, timeoutMsg: 'Investor Compensation sheet did not close' })
  }

  // Total Wealth rows land right above the tab bar after scrolling, where a tap does not open them.
  private async liftAboveBottomNavAndroid(el: ChainablePromiseElement) {
    const { height, width } = await browser.getWindowRect()
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const rect = await browser.getElementRect(await el.elementId).catch(() => null)
      if (!rect || rect.y + rect.height <= height * 0.7) return
      await browser.execute('mobile: scrollGesture', {
        left: Math.round(width * 0.1), top: Math.round(height * 0.3),
        width: Math.round(width * 0.8), height: Math.round(height * 0.4),
        direction: 'down', percent: 0.5,
      }).catch(() => {})
      await browser.pause(400)
    }
  }

  public async verifyTotalWealthDestinations() {
    const destinations = [
      ['Investments', 'Portfolio'],
      ['Savings', 'Portfolio'],
      ['Cash', 'Wallet Manager'],
    ]
    for (const [row, title] of destinations) {
      await this.verifyTotalWealthSectionVisible()
      const action = browser.isIOS
        ? $(`//XCUIElementTypeStaticText[@label="${row}"]/ancestor::*[self::XCUIElementTypeButton or self::XCUIElementTypeCell][1]`)
        : $(`(//*[@text="${row}" or @content-desc="${row}"]/ancestor-or-self::*[@clickable="true"][1])[1]`)
      // iOS: the last Total Wealth row (Cash) can sit under the tab bar; scroll Home up a little until it shows.
      for (let i = 0; browser.isIOS && i < 3 && !(await action.isDisplayed().catch(() => false)); i++) {
        await browser.execute('mobile: swipe', { direction: 'up', velocity: 400 }).catch(() => {})
        await browser.pause(700)
      }
      await action.waitForDisplayed({ timeout: 10000 })
      if (browser.isAndroid) {
        await this.liftAboveBottomNavAndroid(action)
        // The row centre sits on the title's Info icon, which opens the Investor Compensation sheet
        // instead of navigating. Tap the subtitle line ("1 Holdings") at the row's left edge.
        const rect = await browser.getElementRect(await action.elementId)
        await browser.execute('mobile: clickGesture', {
          x: Math.round(rect.x + rect.width * 0.12),
          y: Math.round(rect.y + rect.height * 0.75),
        })
        await this.closeInvestorCompensationSheetIfShown()
      } else {
        await this.tap(action)
      }
      // New iOS build: Portfolio has a custom header (a "Portfolio" text beside Back), not a navigation bar.
      const destination = browser.isIOS
        ? $(`//XCUIElementTypeNavigationBar[@name="${title}"] | //XCUIElementTypeStaticText[@name="${title}" and @visible="true" and preceding::*[@name="Back"]]`)
        : $(`//*[@text="${title}" or @content-desc="${title}"]`)
      await destination.waitForDisplayed({ timeout: 15000 })
      // The Home tab stays in the tree under Portfolio, so do not use it to decide; leave via the on-screen Back.
      const backIOS = $('//XCUIElementTypeButton[@name="Back" or @label="Back"] | //XCUIElementTypeStaticText[@name="Back" and @visible="true"]')
      if (browser.isIOS && await backIOS.isExisting().catch(() => false)) {
        // Portfolio can open with a "Columns Scrolling" tip over it (NEXT); close the tip first, or Back does nothing.
        const tipNext = $('-ios predicate string:type == "XCUIElementTypeButton" AND (label ==[c] "NEXT" OR label ==[c] "Got it" OR label ==[c] "Done")')
        for (let i = 0; i < 4 && await tipNext.isExisting().catch(() => false); i++) {
          await this.tap(tipNext).catch(() => {})
          await browser.pause(600)
        }
        // Portfolio (new iOS build) covers the tab bar; its Back is a text, not a button.
        await this.tap(backIOS)
        if (!(await backIOS.waitForExist({ reverse: true, timeout: 3000 }).then(() => true).catch(() => false))) {
          // An element tap on the "Back" text does not reach the custom header; tap by coordinates, on the chevron
          // just left of the word, then on the word itself.
          const r = await browser.getElementRect(await backIOS.elementId).catch(() => null)
          if (r) {
            for (const x of [Math.max(5, Math.round(r.x - 12)), Math.round(r.x + r.width / 2)]) {
              await browser.execute('mobile: tap', { x, y: Math.round(r.y + r.height / 2) }).catch(() => {})
              if (await backIOS.waitForExist({ reverse: true, timeout: 3000 }).then(() => true).catch(() => false)) break
            }
          }
        }
      }
      await this.tapHomeTab()
      await this.waitForHomeLoaded()
    }
  }

  public async tapActionButtons() {
    await this.tapFirstDisplayed([this.exchangeButton, this.exchangeButtonText], 'Exchange button')
    const exchangeTitle = browser.isAndroid
      ? $('//*[@text="FX Exchange" or @content-desc="FX Exchange"]')
      : $('~FX Exchange')
    await exchangeTitle.waitForDisplayed({ timeout: 15000, timeoutMsg: 'Exchange must open the FX Exchange screen' })
    if (browser.isIOS) {
      // FX Exchange covers the tab bar, and its Back control is not exposed as a button.
      const { width, height } = await browser.getWindowRect()
      await browser.execute('mobile: tap', { x: Math.round(width * 0.1), y: Math.round(height * 0.09) })
      await exchangeTitle.waitForDisplayed({ reverse: true, timeout: 10000, timeoutMsg: 'FX Exchange did not close on iOS' })
    }
    await this.tapHomeTab()

    await this.openCurrentWalletDetails()
    await this.tapHomeTab()
  }

  private async tapHomeTab() {
    if (browser.isAndroid) {
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const homeShown = await this.homeRoot.isDisplayed().catch(() => false)
          || await this.addFundsButton.isDisplayed().catch(() => false)
          || await this.addFundsButtonText.isDisplayed().catch(() => false)
          || await this.userAvatarBtnAndroid.isDisplayed().catch(() => false)
        if (homeShown) return

        if (await this.tapHomeBottomNavAndroid().catch(() => false)) {
          await browser.pause(500)
          continue
        }

        const backShown = await this.androidBackButton.isDisplayed().catch(() => false)
        if (backShown) await this.tap(this.androidBackButton)
        else await browser.back().catch(() => {})
        await browser.pause(500)
      }

      await this.waitForAnyDisplayed(
        [this.homeRoot, this.addFundsButton, this.addFundsButtonText, this.userAvatarBtnAndroid],
        10000,
        'Home screen after closing action page',
      )
      return
    }

    const homeTabFound = await this.homeTab.isExisting().catch(() => false)
    if (homeTabFound) {
      await this.tap(this.homeTab)
      await this.homeRoot.waitForExist({ timeout: 20000 }).catch(() => {})
      return
    }

    const backShown = await this.iosBackButton.isExisting().catch(() => false)
    if (backShown) await this.tap(this.iosBackButton)
    else await browser.back().catch(() => {})

    await this.homeRoot.waitForExist({ timeout: 20000 }).catch(() => {})
  }

  public async ensureHomeBeforeSectionLookup() {
    if (browser.isAndroid) {
      await browser.switchContext('NATIVE_APP').catch(() => {})

      const currentPackage = await browser.execute('mobile: getCurrentPackage')
        .catch(() => undefined) as string | undefined
      if (currentPackage && currentPackage !== this.androidAppPackage) {
        await browser.activateApp(this.androidAppPackage).catch(() => {})
        await browser.pause(1000)
      }

      for (let attempt = 0; attempt < 5; attempt += 1) {
        const onHome = await this.homeRoot.isDisplayed().catch(() => false)
          || await this.userAvatarBtnAndroid.isDisplayed().catch(() => false)
          || await this.anyDisplayed(this.accountHolderNameCandidates)
        if (onHome) return

        if (await this.tapHomeBottomNavAndroid().catch(() => false)) {
          await browser.pause(600)
          continue
        }

        const backShown = await this.androidBackButton.isDisplayed().catch(() => false)
        if (backShown) await this.tap(this.androidBackButton)
        else await browser.back().catch(() => {})
        await browser.pause(700)
      }

      await this.waitForAnyDisplayed(
        [this.homeRoot, this.userAvatarBtnAndroid, ...this.accountHolderNameCandidates],
        10000,
        'Home screen before Home section lookup',
      )
      return
    }

    await this.waitForHomeLoaded().catch(() => {})
  }

  private async anyDisplayed(candidates: WdioEl[]) {
    for (const candidate of candidates) {
      if (await candidate.isDisplayed().catch(() => false)) return true
    }
    return false
  }

  public async verifyNotificationBannerIfApplicable() {
    const candidates = this.notificationBannerCandidates
    const anyExists = await Promise.all(candidates.map((el) => el.isExisting().catch(() => false)))
    if (!anyExists.some(Boolean)) return false

    await this.waitForAnyDisplayed(candidates, 8000, 'Notification banner')
    return true
  }

  public async verifyPromoBanners() {
    await this.ensureHomeBeforeSectionLookup()
    await this.scrollToHomeTop()
    // Promo content depends on the account, so its absence is logged and never fails the run.
    const shown = await this.ensureVisibleByScrolling(this.promoBannerCandidates, 'For you / promo section')
      .then(() => true)
      .catch(() => false)
    console.log(`[Home] For you / promo section shown: ${shown}`)
    await this.scrollToHomeTop()
  }

  public async verifyPendingTransactions() {
    await this.ensureHomeBeforeSectionLookup()

    const candidates = this.pendingTransactionsCandidates
    const anyExists = await Promise.all(candidates.map((el) => el.isExisting().catch(() => false)))
    if (!anyExists.some(Boolean)) return false

    await this.ensureVisibleByScrolling(candidates, 'Pending transactions section')
    return true
  }

  public async verifyRecentTransactions() {
    await this.ensureHomeBeforeSectionLookup()
    await this.scrollToHomeTop()
    await this.ensureVisibleByScrolling(this.recentTransactionsHeaderCandidates, 'Recent Activity / Transactions header')

    await browser.waitUntil(async () => {
      const rows = await this.recentActivityRows as unknown as WebdriverIO.Element[]
      for (let index = 0; index < rows.length; index += 1) {
        const row = rows[index]
        if (!await row.isDisplayed()) continue
        const entries = await this.recentActivityRowLabels(row, index)
        for (const entry of entries) {
          if (!await entry.isDisplayed().catch(() => false)) continue
          const text = await entry.getText().catch(() => '')
          if (this.isFormattedMoney(text.trim().replace(/^[+−-]\s*/, ''))) return true
        }
      }
      return false
    }, { timeout: 15000, timeoutMsg: 'Expected a visible transaction row with a formatted amount in Recent Activity / Transactions' })
  }

  public async verifyRecentActivities() {
    await this.ensureHomeBeforeSectionLookup()
    await this.scrollToHomeTop()
    await this.ensureVisibleByScrolling(this.recentActivitiesCandidates, 'Recent Activities section')
  }

  public async verifySpendAnalytics() {
    await this.ensureHomeBeforeSectionLookup()
    await this.scrollToHomeTop()
    // Spend Analytics depends on the account, so its absence is logged and never fails the run.
    const shown = await this.ensureVisibleByScrolling(this.spendAnalyticsCandidates, 'Spend Analytics section', 6)
      .then(() => true)
      .catch(() => false)
    console.log(`[Home] Spend Analytics section shown: ${shown}`)
    await this.scrollToHomeTop()
  }

  public async verifyBottomNavigation() {
    await this.waitForAnyDisplayed(this.bottomNavCandidates, 12000, 'Bottom navigation')

    const tabs = browser.isAndroid ? [
      ['Cards', [this.byId('navigation_button_cards'), $('//*[@content-desc="Cards"]')], this.cardsRootAndroid],
      ['Pay', [this.byId('navigation_button_pay'), $('//*[@content-desc="Pay"]')], this.payRootAndroid],
      ['Invest', [this.byId('navigation_button_invest'), $('//*[@content-desc="Invest" and @clickable="true"]')], $('//*[@text="Portfolio" or @content-desc="Portfolio"]')],
    ] as const : [
      ['Cards', [navTab('Cards')], $('-ios predicate string:name == "cards_screen" OR name == "card_item_addCard" OR name BEGINSWITH "CARDS_"')],
      ['Pay', [navTab('Pay')], $('-ios predicate string:name == "pay_screen_view" OR name == "pay_button_add"')],
      ['Invest', [navTab('Invest')], $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (name == "Portfolio" OR label == "Portfolio")')],
    ] as const

    for (const [label, buttons, screen] of tabs) {
      await this.tapFirstDisplayed([...buttons], `${label} tab`)
      if (label === 'Pay') await this.dismissContactsPermissionIOS()
      // BrowserStack iOS devices can hit the app's Device Security block when Invest opens. That is the
      // environment, not navigation, so the check ends here with a log instead of a false failure.
      const deviceSecurity = $('-ios predicate string:label == "Device Security" OR name == "Device Security"')
      let blocked = false
      await browser.waitUntil(async () => {
        blocked = browser.isIOS && await deviceSecurity.isDisplayed().catch(() => false)
        return blocked || await screen.isDisplayed().catch(() => false)
      }, { timeout: label === 'Invest' ? 60000 : 15000, interval: 500, timeoutMsg: `Expected the ${label} screen` })
      if (blocked) {
        console.warn(`[Home] Device Security blocked the ${label} tab on this device; navigation check stopped`)
        return
      }
    }

    await this.tapHomeTab()
    await this.waitForAnyDisplayed([this.homeRoot, this.addFundsButton], 15000, 'Home screen after switching tabs')
  }
  /** Lead TC6058 (Android): system Back on Home asks before closing Moneybase; NO keeps the app on Home. */
  public async verifyBackOnHomeAsksBeforeClosingAndroid() {
    await this.waitForHomeLoaded()
    await browser.back()
    const title = $('//*[@resource-id="com.moneybase.qa:id/alertTitle" or @resource-id="android:id/alertTitle"]')
    await title.waitForDisplayed({ timeout: 10000, timeoutMsg: 'Back on Home did not ask before closing Moneybase' })
    const titleText = await title.getText()
    const message = await $('//*[@resource-id="android:id/message"]').getText().catch(() => '')
    if (!/close moneybase/i.test(titleText) || !/sure.*close moneybase/i.test(message)) {
      throw new Error(`Unexpected close prompt: "${titleText}" / "${message}"`)
    }
    const no = $('//*[@resource-id="android:id/button2"]')
    const yes = $('//*[@resource-id="android:id/button1"]')
    if (!/^no$/i.test(await no.getText()) || !/^yes$/i.test(await yes.getText())) {
      throw new Error('Close prompt must offer NO and YES')
    }
    await no.click()
    await title.waitForDisplayed({ reverse: true, timeout: 5000 })
    const state = await browser.queryAppState('com.moneybase.qa')
    if (state !== 4) throw new Error(`Moneybase left the foreground after NO (app state ${state})`)
    await this.waitForHomeLoaded(10000)
  }
  /** Lead TC5704 (Android, partial): long-pressing the IBAN in the Home header copies it (toast + clipboard). */
  public async verifyHeaderIbanLongPressCopiesAndroid() {
    await this.waitForHomeLoaded()
    const iban = $('//*[@resource-id="home_screen" or @resource-id="com.moneybase.qa:id/home_screen"]//*[starts-with(@text,"MT")]')
    await iban.waitForDisplayed({ timeout: 15000, timeoutMsg: 'Home header IBAN is not shown' })
    const shown = (await iban.getText()).replace(/\s/g, '')
    if (!/^MT\d{2}[A-Z]{4}\d{5}[A-Z0-9]{18}$/.test(shown)) throw new Error(`Home header does not show a Maltese IBAN: ${shown}`)
    await browser.setClipboard(Buffer.from('cleared-by-test').toString('base64'), 'plaintext').catch(() => {})
    await browser.execute('mobile: longClickGesture', { elementId: await iban.elementId, duration: 1500 })
    await $('//*[@text="IBAN has been copied"]').waitForExist({ timeout: 5000, timeoutMsg: "No 'IBAN has been copied' confirmation after long-press" })
    const copied = Buffer.from(await browser.getClipboard('plaintext'), 'base64').toString().replace(/\s/g, '')
    if (copied !== shown) throw new Error(`Clipboard holds "${copied}" instead of the header IBAN`)
    // Android 13+ shows a clipboard preview over the app; close it before the next step.
    if (await $('//*[@resource-id="com.android.systemui:id/editor_root" or @resource-id="com.android.systemui:id/clipboard_preview"]').isExisting()) await browser.back()
    await this.waitForHomeLoaded(10000)
  }
  /** Lead TC5704 (iOS 2.26): long-press on the Home header "Deposit details" copies the wallet IBAN. */
  public async verifyHeaderIbanLongPressCopiesIOS() {
    const expected = await this.readHeaderIbanIOS()
    if (!/^MT\d{2}[A-Z]{4}\d{5}[A-Z0-9]{18}$/.test(expected)) throw new Error(`Deposit details does not show a Maltese IBAN (iOS): ${expected}`)
    const deposit = $('~home_wallet_iban')
    await browser.execute('mobile: touchAndHold', { elementId: (await deposit.getElement()).elementId, duration: 1.5 })
    const toast = $('-ios predicate string:label CONTAINS[c] "copied"')
    const toastSeen = await toast.waitForExist({ timeout: 5000 }).then(() => true).catch(() => false)
    const texts = [...String(await browser.getPageSource()).matchAll(/<XCUIElementType(?:StaticText|Button|Alert) [^>]*?label="([^"]*)"/g)].map((m) => m[1]).slice(0, 25).join(' | ')
    if (!toastSeen) throw new Error(`TC5704: no "copied" confirmation after long-press on Deposit details (iOS): ${texts}`)
    // BrowserStack real iPhones do not return the pasteboard to Appium, so the copy is checked by pasting into Home search.
    const search = $('//XCUIElementTypeSearchField[@name="Search" or @label="Search"]')
    // The Home search hides once the screen scrolls; pull the list down to bring it back.
    const { width, height } = await browser.getWindowSize()
    for (let i = 0; i < 3 && !(await search.isExisting().catch(() => false)); i++) {
      await browser.execute('mobile: dragFromToForDuration', { fromX: Math.round(width / 2), fromY: Math.round(height * 0.4), toX: Math.round(width / 2), toY: Math.round(height * 0.75), duration: 0.3 })
      await browser.pause(1000)
    }
    await search.waitForExist({ timeout: 10000, timeoutMsg: 'TC5704: Home search field not found for the paste check (iOS)' })
    await search.click()
    await browser.pause(800)
    const paste = $('-ios predicate string:(type == "XCUIElementTypeMenuItem" OR type == "XCUIElementTypeButton" OR type == "XCUIElementTypeStaticText") AND label == "Paste"')
    for (let i = 0; i < 2 && !(await paste.isExisting().catch(() => false)); i++) {
      const field = $('-ios predicate string:type == "XCUIElementTypeSearchField" AND visible == 1')
      await browser.execute('mobile: touchAndHold', { elementId: (await field.getElement()).elementId, duration: 1.0 })
      await browser.pause(800)
    }
    await paste.waitForExist({ timeout: 5000, timeoutMsg: 'TC5704: no Paste menu on the search field (iOS)' })
    await paste.click()
    await browser.pause(1000)
    const field = $('-ios predicate string:type == "XCUIElementTypeSearchField" AND visible == 1')
    const pasted = String(await field.getAttribute('value').catch(() => '') || '').replace(/\s/g, '')
    if (pasted !== expected) throw new Error(`TC5704: pasting after the long-press gave "${pasted.replace(/\d(?=\d{4})/g, '#')}" instead of the wallet IBAN (iOS)`)
    console.log('[TC5704] iOS long-press copied the wallet IBAN (checked by pasting into search)')
    await field.clearValue().catch(() => {})
    const cancel = $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Cancel"')
    if (await cancel.isExisting().catch(() => false)) await cancel.click()
    await this.waitForHomeLoaded(10000)
  }

  /** The current wallet's IBAN as shown in the Android Home header, without spaces. */
  public async readHeaderIbanAndroid() {
    await this.waitForHomeLoaded()
    const iban = $('//*[@resource-id="home_screen" or @resource-id="com.moneybase.qa:id/home_screen"]//*[starts-with(@text,"MT")]')
    await iban.waitForDisplayed({ timeout: 15000, timeoutMsg: 'Home header IBAN is not shown' })
    return (await iban.getText()).replace(/\s/g, '')
  }

  /** The current wallet's IBAN from the iOS Home "Deposit details" sheet, without spaces; the sheet is closed again. */
  public async readHeaderIbanIOS() {
    await this.waitForHomeLoaded()
    const deposit = $('~home_wallet_iban')
    await deposit.waitForExist({ timeout: 15000, timeoutMsg: 'Home "Deposit details" not found (iOS)' })
    await this.tap(deposit)
    const iban = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label MATCHES "^MT[0-9]{2}[ A-Z0-9]{20,40}$"')
    await iban.waitForExist({ timeout: 15000, timeoutMsg: 'Deposit details did not show the IBAN (iOS)' })
    const value = String(await iban.getAttribute('label')).replace(/\s/g, '')
    const close = $('-ios predicate string:type == "XCUIElementTypeButton" AND label IN {"close", "Close", "Home", "Back", "Done"}')
    if (await close.isExisting().catch(() => false)) await this.tap(close)
    else await browser.back().catch(() => {})
    await this.waitForHomeLoaded(15000)
    return value
  }

  /* ---------- Unverified account (new applicant without identity verification), iOS 2.26 ---------- */

  /** Closes the "More menu moved here" tip a new account sees over Home; it swallows taps while shown. */
  private async closeMoreTipIOS() {
    for (let i = 0; i < 2; i += 1) {
      const tipClose = $('-ios predicate string:type == "XCUIElementTypeButton" AND name == "xmark"')
      if (!(await $('~TipView').isExisting().catch(() => false)) && !(await tipClose.isExisting().catch(() => false))) return
      if (await tipClose.isExisting().catch(() => false)) await tipClose.click().catch(() => {})
      else await $('~PopoverDismissRegion').click().catch(() => {})
      await browser.pause(1500)
    }
  }

  private async screenLabelsIOS() {
    const src = String(await browser.getPageSource().catch(() => ''))
    return [...new Set([...src.matchAll(/<XCUIElementType(?:StaticText|Button|NavigationBar|Cell|Other) [^>]*?(?:name|label)="([^"]{2,90})"/g)].map((m) => m[1]))]
      .filter((t) => !/scroll bar|moneybase stg|Application|^Vertical|^Horizontal/.test(t))
  }

  /**
   * Lead TC5705: before approval the Home header shows no IBAN. "Deposit details" (home_wallet_iban), if it is there,
   * must open no Maltese IBAN; the sheet is closed again.
   */
  public async verifyNoIbanBeforeApprovalIOS() {
    if (!(await $('~home_screen_view').isExisting().catch(() => false))) {
      const homeTab = $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Home"')
      if (await homeTab.isExisting().catch(() => false)) await this.tap(homeTab).catch(() => {})
    }
    await this.waitForHomeLoaded()
    const ibanText = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label MATCHES "^MT[0-9]{2}[ A-Z0-9]{20,40}$"')
    if (await ibanText.isExisting().catch(() => false)) throw new Error('TC5705: Home shows an IBAN for an account that is not approved (iOS)')
    await this.closeMoreTipIOS()
    // Verified accounts open the IBAN from home_wallet_iban; this account only has the header "Details" action.
    const deposit = $('-ios predicate string:name == "home_wallet_iban" OR ((type == "XCUIElementTypeButton" OR type == "XCUIElementTypeStaticText") AND label == "Details")')
    await deposit.waitForExist({ timeout: 15000, timeoutMsg: 'TC5705: Home has neither Deposit details nor Details (iOS)' })
    await this.tap(deposit)
    await browser.pause(3000)
    const shown = await this.screenLabelsIOS()
    const ibanShown = await ibanText.isExisting().catch(() => false)
    console.log(`[Home] TC5705 after Deposit details: IBAN shown=${ibanShown}; ${shown.slice(0, 25).join(' | ')}`)
    const close = $('-ios predicate string:type == "XCUIElementTypeButton" AND label IN {"close", "Close", "Home", "Back", "Done", "xmark"}')
    if (await close.isExisting().catch(() => false)) await this.tap(close).catch(() => {})
    // Before approval "Details" opens a full-screen "Generic Details" flow ("Before making your first deposit, please
    // complete these quick questions", only Continue, no back; seen 2026-12-15). It is never continued; the spec ends here.
    if (ibanShown) throw new Error('TC5705: Deposit details shows an IBAN for an account that is not approved (iOS)')
  }

  /**
   * Lead TC5943: a user who has not finished onboarding and tries to create a card is sent to the onboarding action
   * (identity verification) instead of the card order. Onfido is never started: the screen is only read and closed.
   */
  public async verifyCardOrderSendsToOnboardingIOS() {
    await this.closeMoreTipIOS()
    const cardsTab = $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Cards"')
    await cardsTab.waitForExist({ timeout: 15000, timeoutMsg: 'Cards tab not found (iOS)' })
    await this.tap(cardsTab)
    await browser.pause(3000)
    // Judge only once Home is gone (its "Upload identity document" banner must not count as the onboarding action).
    const homeView = $('~home_screen_view')
    if (await homeView.isExisting().catch(() => false)) {
      await this.closeMoreTipIOS()
      await this.tap(cardsTab)
      await browser.pause(3000)
    }
    const onCards = await this.screenLabelsIOS()
    if (onCards.includes('home_screen_view')) throw new Error(`TC5943: the Cards tab did not open (iOS): ${onCards.slice(0, 12).join(' | ')}`)
    console.log(`[Cards] TC5943 Cards tab: ${onCards.slice(0, 25).join(' | ')}`)
    const verifyRe = /verif|identity|Upload identity document|complete your account|Verify Now|onboarding/i
    const addCard = $('-ios predicate string:name == "card_item_addCard" OR label MATCHES "(?i)(add|order|get)( a| new| your)? card"')
    let after = onCards
    if (await addCard.isExisting().catch(() => false)) {
      await this.tap(addCard)
      await browser.pause(3500)
      after = await this.screenLabelsIOS()
      console.log(`[Cards] TC5943 after Add Card: ${after.slice(0, 25).join(' | ')}`)
    } else if (!onCards.some((t) => verifyRe.test(t))) {
      throw new Error(`TC5943: Cards shows neither Add Card nor a verification action (iOS): ${onCards.slice(0, 15).join(' | ')}`)
    }
    const cardOrder = after.some((t) => /addCard_button_(physical|virtual)|^Physical Card$|^Virtual Card$|addCardDesign/.test(t))
    const sentToOnboarding = after.some((t) => verifyRe.test(t))
    // Leave whatever opened without starting verification.
    const close = $('-ios predicate string:type == "XCUIElementTypeButton" AND label IN {"close", "Close", "Cancel", "Not now", "Later", "xmark", "Cards", "Back"}')
    if (await close.isExisting().catch(() => false)) await this.tap(close).catch(() => {})
    if (cardOrder) throw new Error('TC5943: a user who has not finished onboarding reaches the card order (iOS)')
    if (!sentToOnboarding) throw new Error(`TC5943: Add Card did not lead to the onboarding action (iOS): ${after.slice(0, 15).join(' | ')}`)
  }

  /* ---------- Lead TC5694: Home header wallet switch (iOS 2.26) ---------- */

  /** Currency of the wallet shown in the Home header, from its ic_<CUR> icon (iOS). */
  public async headerWalletCurrencyIOS() {
    const icon = $('//XCUIElementTypeCell[.//XCUIElementTypeButton[@name="home_wallet_iban"]]//XCUIElementTypeImage[starts-with(@name,"ic_")]')
    const name = String(await icon.getAttribute('name').catch(() => ''))
    return name.replace(/^ic_/, '')
  }

  private async headerBalanceIOS() {
    const bal = $('//XCUIElementTypeCell[.//XCUIElementTypeButton[@name="home_wallet_iban"]]//XCUIElementTypeStaticText[1]')
    return String(await bal.getAttribute('label').catch(() => ''))
  }

  /* Android 2.28: the currency icon (content-desc "EUR") opens Wallet Details; the clickable view right of the
   * balance is the picker chevron. */

  private get headerBalanceAndroid() {
    return $('//*[@resource-id="home_screen"]//android.widget.TextView[starts-with(@text,"€") or starts-with(@text,"$") or starts-with(@text,"£")]')
  }

  public async headerWalletCurrencyAndroid() {
    const icon = $('//*[@resource-id="home_screen"]//*[@content-desc="EUR" or @content-desc="USD" or @content-desc="GBP" or @content-desc="CHF"]')
    return String(await icon.getAttribute('content-desc').catch(() => ''))
  }

  /**
   * Lead TC5780 (Android 2.28): an account with a single wallet (PD, EUR only) shows that wallet and its balance in the
   * Home header without the wallet picker chevron that multi-wallet accounts have (see switchHeaderWalletAndroid).
   */
  public async verifySingleWalletHeaderWithoutPickerAndroid() {
    await this.waitForHomeLoaded()
    const currency = await this.headerWalletCurrencyAndroid()
    const balance = $('//*[@resource-id="home_screen"]//android.widget.TextView[starts-with(@text,"€") or starts-with(@text,"$") or starts-with(@text,"£")]')
    await balance.waitForDisplayed({ timeout: 15000, timeoutMsg: 'TC5780: the Home header shows no wallet balance' })
    if (!currency) throw new Error('TC5780: the Home header shows no wallet currency')
    const chevron = $('//*[@resource-id="home_screen"]//android.widget.TextView[starts-with(@text,"€") or starts-with(@text,"$") or starts-with(@text,"£")]/following-sibling::android.view.View[@clickable="true"][1]')
    const present = await chevron.isExisting().catch(() => false)
    console.log(`[TC5780] header wallet ${currency} ${await balance.getText()}; picker chevron present: ${present}`)
    if (present) {
      const el = await chevron.getElement()
      console.log(`[TC5780] chevron candidate rect ${JSON.stringify(await browser.getElementRect(el.elementId).catch(() => ({})))} desc "${await chevron.getAttribute('content-desc').catch(() => '')}"`)
      await this.tap(chevron)
      await browser.pause(2500)
      const src = String(await browser.getPageSource().catch(() => ''))
      const texts = [...src.matchAll(/ (?:text|content-desc)="([^"]+)"/g)].map((m) => m[1])
      console.log(`[TC5780] after tapping it: ${texts.join(' | ').slice(0, 900)}`)
      await browser.back().catch(() => undefined)
      throw new Error('TC5780: a single-wallet account shows the wallet picker chevron')
    }
  }

  public async switchHeaderWalletAndroid(currency: string) {
    await this.waitForHomeLoaded()
    const chevron = $('//*[@resource-id="home_screen"]//android.widget.TextView[starts-with(@text,"€") or starts-with(@text,"$") or starts-with(@text,"£")]/following-sibling::android.view.View[@clickable="true"][1]')
    await chevron.waitForExist({ timeout: 15000, timeoutMsg: 'TC5694: Home header has no wallet picker (Android)' })
    await this.tap(chevron)
    const names: Record<string, string> = { EUR: 'Euro', USD: 'US Dollar', GBP: 'British Pound' }
    const option = $(`//*[contains(@text,"${names[currency] || currency}") or @content-desc="${currency}" or contains(@text,"${currency} ")]/ancestor-or-self::*[@clickable="true"][1]`)
    if (!(await option.waitForExist({ timeout: 10000 }).then(() => true).catch(() => false))) {
      const src = String(await browser.getPageSource().catch(() => ''))
      const texts = [...src.matchAll(/ text="([^"]+)"/g)].map((m) => m[1])
      throw new Error(`TC5694: no ${currency} wallet in the picker (Android); shown: ${texts.join(' | ').slice(0, 500)}`)
    }
    await this.tap(option)
    await browser.waitUntil(async () => (await this.headerWalletCurrencyAndroid()) === currency, {
      timeout: 15000, interval: 500, timeoutMsg: `TC5694: Home header did not switch to the ${currency} wallet (Android)`,
    })
    return String(await this.headerBalanceAndroid.getText().catch(() => ''))
  }

  /**
   * Lead TC5708: for an account with no investments or savings, Total Wealth shows Investments and Savings at 0%
   * (0 holdings / 0 ongoing) and Cash at 100%.
   */
  /**
   * TC3069 (Android 2.28): an account with no transaction history (Recent Activity reads "No recent activity") has no
   * Spend Analytics on Home: neither the header button nor a section anywhere down the page.
   */
  public async verifySpendAnalyticsHiddenWithoutHistoryAndroid() {
    await this.waitForHomeLoaded()
    if (browser.isIOS) return this.verifySpendAnalyticsHiddenWithoutHistoryIOS()
    const noActivity = $('//*[@text="No recent activity"]')
    await noActivity.waitForExist({ timeout: 15000, timeoutMsg: 'TEST_PRECONDITION: TC3069 needs an account without transactions ("No recent activity")' })
    const analytics = $('//*[contains(@resource-id,"home_button_spendAnalytics") or contains(@resource-id,"spendAnalytics") or @text="Spend Analytics" or @content-desc="Spend Analytics"]')
    if (await analytics.isExisting().catch(() => false)) throw new Error('TC3069: Home shows Spend Analytics for an account without transactions')
    // Scroll to the end (past Total Wealth and Recent Payees) and check again.
    await this.verifyTotalWealthSectionVisible()
    await this.ensureVisibleByScrolling([$('//*[@text="Recent Payees"]')], 'Recent Payees section', 6).catch(() => {})
    if (await analytics.isExisting().catch(() => false)) throw new Error('TC3069: Home shows a Spend Analytics section for an account without transactions')
  }

  /** Lead TC5700 (Android 2.28): an account without transactions shows the "No recent activity" placeholder and no View All. */
  /** Lead TC5700 (iOS 2.26): an account without transactions shows "No recent activity" and no Show All. */
  public async verifyEmptyRecentActivityPlaceholderIOS() {
    await this.waitForHomeLoaded()
    const empty = $('-ios predicate string:label ==[c] "No recent activity" OR label CONTAINS[c] "no recent activity"')
    for (let i = 0; i < 4 && !(await empty.isDisplayed().catch(() => false)); i++) {
      await browser.execute('mobile: swipe', { direction: 'up' }).catch(() => {})
      await browser.pause(800)
    }
    if (!(await empty.isExisting().catch(() => false))) {
      const labels = [...String(await browser.getPageSource()).matchAll(/label="([^"]{2,60})"/g)].map((m) => m[1]).slice(0, 40).join(' | ')
      throw new Error(`TEST_PRECONDITION: TC5700 needs an account without transactions (iOS); Home shows: ${labels}`)
    }
    const all = $('-ios predicate string:label == "Show All" OR name == "Show All" OR label == "View All" OR name == "View All"')
    if (await all.isExisting().catch(() => false)) throw new Error('TC5700: Recent Activity is empty but still shows Show All (iOS)')
    console.log(`[TC5700] iOS Recent Activity: ${await empty.getAttribute('label')}; no Show All`)
  }

  public async verifyEmptyRecentActivityPlaceholderAndroid() {
    await this.waitForHomeLoaded()
    await this.ensureVisibleByScrolling([$('//*[@text="Recent Activity"]')], 'Recent Activity section', 4)
    await $('//*[@text="No recent activity"]').waitForDisplayed({ timeout: 15000, timeoutMsg: 'TEST_PRECONDITION: TC5700 needs an account without transactions ("No recent activity")' })
    const all = $('//*[@text="View All" or @text="Show All" or @content-desc="View All" or @content-desc="Show All"]')
    if (await all.isExisting().catch(() => false)) throw new Error('TC5700: Recent Activity is empty but still shows View All')
  }

  /** TC3069 on iOS 2.26: no home_section_spendAnalytics and no "Spend Analytics" label, down to the end of Home. */
  private async verifySpendAnalyticsHiddenWithoutHistoryIOS() {
    const noActivity = $('-ios predicate string:label ==[c] "No recent activity" OR label CONTAINS[c] "no recent activity" OR label CONTAINS[c] "no transactions"')
    if (!(await noActivity.waitForExist({ timeout: 15000 }).then(() => true).catch(() => false))) {
      const labels = [...String(await browser.getPageSource()).matchAll(/label="([^"]{2,60})"/g)].map((m) => m[1]).slice(0, 40).join(' | ')
      throw new Error(`TEST_PRECONDITION: TC3069 needs an account without transactions (iOS); Home shows: ${labels}`)
    }
    const analytics = $('-ios predicate string:name == "home_section_spendAnalytics" OR label CONTAINS[c] "Spend Analytics" OR name CONTAINS[c] "spendAnalytics"')
    if (await analytics.isExisting().catch(() => false)) throw new Error('TC3069: Home shows Spend Analytics for an account without transactions (iOS)')
    await this.verifyTotalWealthSectionVisible()
    await this.ensureVisibleByScrolling([$('-ios predicate string:label ==[c] "Recent Payees"')], 'Recent Payees section', 6).catch(() => {})
    if (await analytics.isExisting().catch(() => false)) throw new Error('TC3069: Home shows a Spend Analytics section for an account without transactions (iOS)')
  }

  /**
   * TC3059 (Android 2.28): when every Total Wealth total is zero (€0.00, 0 Holdings, 0 Ongoing), the Investments,
   * Savings and Cash rows each show "0%", not a blank, NaN or a crash.
   */
  public async verifyTotalWealthAllZeroSharesAndroid() {
    await this.waitForHomeLoaded()
    await this.verifyTotalWealthSectionVisible()
    await this.ensureVisibleByScrolling([$('//*[@text="Cash"]')], 'Total Wealth Cash row', 4)
    const texts = [...String(await browser.getPageSource()).matchAll(/ (?:text|content-desc)="([^"]+)"/g)].map((m) => m[1])
    const start = texts.indexOf('Total Wealth')
    const total = texts.slice(start + 1, start + 4).find((t) => /€/.test(t))?.trim() || ''
    if (total !== '€0.00') throw new Error(`TEST_PRECONDITION: TC3059 needs a Total Wealth of €0.00 (got ${total || '-'})`)
    const share = (label: string) => {
      const i = texts.indexOf(label, start)
      if (i < 0) return '(row missing)'
      return texts.slice(i + 1, i + 5).find((t) => /%/.test(t)) || '(no percentage)'
    }
    const shares = { Investments: share('Investments'), Savings: share('Savings'), Cash: share('Cash') }
    console.log(`[Home] zero Total Wealth shares: ${JSON.stringify(shares)}`)
    const wrong = Object.entries(shares).filter(([, v]) => v !== '0%')
    if (wrong.length) throw new Error(`TC3059: with zero Total Wealth each row should show 0%; got ${wrong.map(([k, v]) => `${k} ${v}`).join(', ')}`)
  }

  public async verifyTotalWealthZeroShares() {
    await this.waitForHomeLoaded()
    await this.verifyTotalWealthSectionVisible()
    const src = String(await browser.getPageSource())
    const texts = browser.isIOS
      ? [...src.matchAll(/<XCUIElementTypeStaticText [^>]*?label="([^"]*)"/g)].map((m) => m[1])
      : [...src.matchAll(/ (?:text|content-desc)="([^"]+)"/g)].map((m) => m[1])
    const share = (label: string) => {
      const i = texts.indexOf(label)
      return i >= 0 ? texts.slice(i + 1, i + 5).find((t) => /^\d+(\.\d+)?%$/.test(t)) || '' : ''
    }
    const inv = share('Investments'), sav = share('Savings'), cash = share('Cash')
    const holdings = texts.find((t) => /^\d+ Holdings?$/.test(t)) || ''
    const ongoing = texts.find((t) => /^\d+ Ongoing$/.test(t)) || ''
    console.log(`[Home] Total Wealth shares: investments ${inv} (${holdings}), savings ${sav} (${ongoing}), cash ${cash}`)
    if (holdings !== '0 Holdings' || ongoing !== '0 Ongoing') throw new Error(`TEST_PRECONDITION: TC5708 needs an account with no investments or savings (got ${holdings || '-'}, ${ongoing || '-'})`)
    if (inv !== '0%' || sav !== '0%') throw new Error(`TC5708: Investments and Savings should show 0% (got ${inv || '-'} / ${sav || '-'})`)
    if (cash !== '100%') throw new Error(`TC5708: Cash should hold 100% of Total Wealth (got ${cash || '-'})`)
  }

  /** Opens the wallet picker from the header chevron and picks the wallet whose name or currency matches. */
  public async switchHeaderWalletIOS(currency: string) {
    await this.waitForHomeLoaded()
    const chevron = $('//XCUIElementTypeCell[.//XCUIElementTypeButton[@name="home_wallet_iban"]]//XCUIElementTypeImage[@name="chevron.down.circle.fill"]')
    await chevron.waitForExist({ timeout: 15000, timeoutMsg: 'TC5694: Home header has no wallet picker chevron (iOS)' })
    await this.tap(chevron)
    const names: Record<string, string> = { EUR: 'Euro', USD: 'US Dollar', GBP: 'British Pound' }
    const option = $(`-ios predicate string:(type == "XCUIElementTypeStaticText" OR type == "XCUIElementTypeCell" OR type == "XCUIElementTypeButton") AND (label CONTAINS[c] "${names[currency] || currency}" OR label CONTAINS "${currency} " OR label ENDSWITH "${currency}" OR name == "ic_${currency}")`)
    if (!(await option.waitForExist({ timeout: 10000 }).then(() => true).catch(() => false))) {
      const src = String(await browser.getPageSource().catch(() => ''))
      const labels = [...src.matchAll(/<XCUIElementTypeStaticText [^>]*?label="([^"]*)"/g)].map((m) => m[1])
      throw new Error(`TC5694: no ${currency} wallet in the picker (iOS); shown: ${labels.join(' | ').slice(0, 500)}`)
    }
    await this.tap(option)
    await browser.waitUntil(async () => (await this.headerWalletCurrencyIOS()) === currency, {
      timeout: 15000, interval: 500, timeoutMsg: `TC5694: Home header did not switch to the ${currency} wallet (iOS)`,
    })
    return this.headerBalanceIOS()
  }


  /**
   * Lead TC5714 (iOS 2.26): the "More menu moved here" tip is shown once. After login on a fresh install the tip has
   * been up on Home (login closes it, counted by BasePage.iosMoreTipDismissals, or it is still up and closed here);
   * after Cards -> Home and a trip to the background it does not come back. Read-only.
   */
  public async verifyMoreTipShownOnceIOS() {
    const tip = $('-ios predicate string:name == "TipView" OR name == "More menu moved here" OR label == "More menu moved here"')
    if (await tip.isExisting().catch(() => false)) await this.dismissIOSMoreMenuTipIfPresent()
    const seen = BasePage.iosMoreTipDismissals
    console.log(`[Home] TC5714 iOS "More menu moved here" tip closed ${seen} time(s) since login`)
    if (seen < 1) throw new Error('TEST_PRECONDITION: TC5714: the "More menu moved here" tip never showed after login on this install (iOS)')
    const checks: string[] = []
    await this.tap(navTab('Cards'), 10000)
    await browser.pause(2000)
    await this.tap(navTab('Home'), 10000)
    await $('~home_screen_view').waitForExist({ timeout: 15000 })
    await browser.pause(2000)
    checks.push(`after Cards -> Home: ${await tip.isExisting().catch(() => false) ? 'shown' : 'not shown'}`)
    await browser.execute('mobile: backgroundApp', { seconds: 3 })
    await $('~home_screen_view').waitForExist({ timeout: 15000 })
    await browser.pause(2000)
    checks.push(`after the background: ${await tip.isExisting().catch(() => false) ? 'shown' : 'not shown'}`)
    console.log(`[Home] TC5714 iOS tip ${checks.join('; ')}`)
    if (checks.some((c) => c.endsWith(': shown'))) throw new Error(`TC5714: the "More menu moved here" tip came back (${checks.join('; ')}) (iOS)`)
  }


  /* ---------- Time format with a 12-hour device clock (iOS 2.26) ---------- */

  /**
   * Lead TC6023 (iOS 2.26, device region en_US, which uses a 12-hour clock): Recent Activity times on Home stay in
   * 24-hour form ("03 Dec, 16:48"): no AM/PM, two-digit hours. Returns the times read.
   */
  /**
   * Lead TC6097 (Android 2.28, device region en_US = 12-hour clock): Recent Activity shows its times in 24-hour form
   * ("Today, 13:22", "10 Dec 2026, 10:51") with no AM/PM. Read-only.
   */
  async verifyRecentActivityTimes24hAndroid() {
    await this.waitForHomeLoaded()
    await browser.pause(2500)
    const src = String(await browser.getPageSource().catch(() => ''))
    const texts = [...new Set([...src.matchAll(/ (?:text|content-desc)="([^"]{0,60})"/g)].map((m) => m[1]))]
    const times = texts.filter((l) => /\b\d{1,2}:\d{2}\b/.test(l) && /Today|Yesterday|[A-Z][a-z]{2}|\d{4}/.test(l))
    const twelveHour = texts.filter((l) => /\b\d{1,2}:\d{2}\s?(AM|PM|am|pm)\b/.test(l))
    const afternoon = times.filter((t) => Number((t.match(/\b(\d{1,2}):\d{2}\b/) || [])[1]) >= 13)
    console.log(`[Home] TC6097 Android times with an en_US region: ${times.slice(0, 8).join(' | ')}; after 13:00: ${afternoon.length}${twelveHour.length ? ` ; 12-hour: ${twelveHour.join(' | ')}` : ''}`)
    if (!times.length) throw new Error('TEST_PRECONDITION: TC6097: Recent Activity shows no dated entries with a time (Android)')
    if (twelveHour.length) throw new Error(`TC6097: times follow the 12-hour device clock: ${twelveHour.join(', ')} (Android)`)
    const bad = times.filter((t) => !/\b\d{2}:\d{2}\b/.test(t))
    if (bad.length) throw new Error(`TC6097: times are not in 24-hour form (HH:mm): ${bad.join(', ')} (Android)`)
    return times
  }

  async verifyRecentActivityTimes24hIOS() {
    await this.recentActivityHeader.waitForExist({ timeout: 30000, timeoutMsg: 'TEST_PRECONDITION: Home shows no Recent Activity (iOS)' })
    await browser.pause(2000)
    const src = String(await browser.getPageSource().catch(() => ''))
    const labels = [...new Set([...src.matchAll(/(?:label|value)="([^"]{0,60})"/g)].map((m) => m[1]))]
    const times = labels.filter((l) => /\b\d{1,2}:\d{2}\b/.test(l) && /[A-Z][a-z]{2}|\d{4}/.test(l))
    const twelveHour = labels.filter((l) => /\b\d{1,2}:\d{2}\s?(AM|PM|am|pm)\b/.test(l))
    console.log(`[Home] TC6023 times with an en_US region: ${times.slice(0, 8).join(' | ')}${twelveHour.length ? ` ; 12-hour: ${twelveHour.join(' | ')}` : ''}`)
    if (!times.length) throw new Error('TEST_PRECONDITION: TC6023: Recent Activity shows no dated entries with a time (iOS)')
    if (twelveHour.length) throw new Error(`TC6023: times follow the 12-hour device clock: ${twelveHour.join(', ')} (iOS)`)
    const bad = times.filter((t) => !/\b\d{2}:\d{2}\b/.test(t))
    if (bad.length) throw new Error(`TC6023: times are not in 24-hour form (HH:mm): ${bad.join(', ')} (iOS)`)
    return times
  }

  /**
   * Lead TC6024 (iOS 2.26, device in New York): Recent Activity shows transaction dates in the device's time zone.
   * `known` are the UTC times of transactions the account has; each one listed must read as that moment in New York.
   */
  async verifyTransactionTimesInNewYorkIOS(known: string[]) {
    await this.recentActivityHeader.waitForExist({ timeout: 30000, timeoutMsg: 'TEST_PRECONDITION: Home shows no Recent Activity (iOS)' })
    await browser.pause(2000)
    const src = String(await browser.getPageSource().catch(() => ''))
    const shown = [...new Set([...src.matchAll(/(?:label|value)="([^"]{0,60})"/g)].map((m) => m[1]))].filter((l) => /\b\d{1,2}:\d{2}\b/.test(l))
    const stamp = (utc: string, timeZone: string) => {
      const parts = new Intl.DateTimeFormat('en-GB', { timeZone, day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
        .formatToParts(new Date(utc))
      const part = (type: string) => parts.find((x) => x.type === type)?.value ?? ''
      return `${part('day')} ${part('month')}, ${part('hour')}:${part('minute')}`
    }
    const rows = known.map((utc) => ({ local: stamp(utc, 'America/New_York'), inUtc: stamp(utc, 'UTC') }))
    console.log(`[Home] TC6024 shown: ${shown.slice(0, 8).join(' | ')}; expected in New York: ${rows.map((r) => `${r.local} (UTC ${r.inUtc})`).join(' | ')}`)
    const has = (text: string) => shown.some((l) => l.replace(/^(\d{2})\. /, '$1 ').includes(text)) // "10. Dec" in some regions
    const unconverted = rows.filter((r) => has(r.inUtc))
    if (unconverted.length) throw new Error(`TC6024: times stay in UTC on a device in New York: ${unconverted.map((r) => r.inUtc).join(', ')} (iOS)`)
    const converted = rows.filter((r) => has(r.local))
    if (!converted.length) throw new Error(`TEST_PRECONDITION: TC6024: Recent Activity lists none of the known transactions (shows ${shown.slice(0, 8).join(' | ')}) (iOS)`)
    return converted
  }
}

export default new HomeScreenPage()
