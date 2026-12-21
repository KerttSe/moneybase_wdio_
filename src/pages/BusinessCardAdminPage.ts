import BasePage from './BasePage'
import homeScreenPage from './HomeScreenPage'
import { $, browser } from '@wdio/globals'

const BH_ACCOUNT_CODE = process.env.BH_ACCOUNT_CODE || 'SED00004'
const BH_OTHER_USER_NAME = process.env.BH_OTHER_USER_NAME || 'Dmytri Kerteusz'

class BusinessCardAdminPage extends BasePage {
  // ── Account switcher ─────────────────────────────────────────────────────

  private get userAvatarAndroid() {
    return $('(//*[@resource-id="home_button_userAvatar"] | //*[contains(@content-desc,"avatar") or contains(@resource-id,"userAvatar")])[1]')
  }

  private get subAccountsSheetAndroid() {
    return $('//*[@text="Sub Accounts" or @content-desc="Sub Accounts"]')
  }

  private get seDeKeItemAndroid() {
    return $('(//*[contains(@content-desc,"SeDeKE") or contains(@content-desc,"SED00004")] | //android.view.View[@clickable="true"][.//android.widget.TextView[contains(@text,"SeDeKE") or contains(@text,"SED00004")]])[1]')
  }

  private get seDeKeItemIOS() {
    return $('-ios predicate string:label CONTAINS "SeDeKE" OR name CONTAINS "SeDeKE" OR label CONTAINS "SED00004" OR name CONTAINS "SED00004"')
  }

  private get accountChipAndroid() {
    return $(`(//*[contains(@content-desc,"${BH_ACCOUNT_CODE}")] | //*[contains(@text,"${BH_ACCOUNT_CODE}")])[1]`)
  }

  private get profilePickerCodeLabelIOS() {
    return $('~profilePicker_label_accountCode')
  }

  private get profilePickerUserNameLabelIOS() {
    return $('~profilePicker_label_userName')
  }

  private get subAccountsTitleIOS() {
    return $('~Sub Accounts')
  }

  private get homeRootIOS() {
    return $('~home_screen_view')
  }

  private async getIOSAccountCodeLabel() {
    return (
      await this.profilePickerCodeLabelIOS
        .getAttribute('label')
        .catch(async () => await this.profilePickerCodeLabelIOS.getText().catch(() => ''))
    ).trim()
  }

  private async waitForIOSSeDeKEHome(timeout = 30000) {
    await browser.waitUntil(
      async () => {
        // App 2.26+: after switching from the More sheet, More stays open over Home; close it.
        const moreClose = $('//XCUIElementTypeNavigationBar[@name="More"]/XCUIElementTypeButton[@name="close"]')
        if (await moreClose.isExisting().catch(() => false)) await moreClose.click().catch(() => {})
        const homeShown = await this.homeRootIOS.isExisting().catch(() => false)
        const chipShown = await this.profilePickerCodeLabelIOS.isExisting().catch(() => false)
        if (!homeShown || !chipShown) return false

        const label = await this.getIOSAccountCodeLabel()
        return label.includes(BH_ACCOUNT_CODE) && (!label.includes('•') || label.includes('Business'))
      },
      {
        timeout,
        interval: 500,
        timeoutMsg: `Home screen did not switch to Business account (${BH_ACCOUNT_CODE}) on iOS`,
      },
    )
  }

  private async openIOSSubAccountsSheet() {
    await this.homeRootIOS.waitForExist({ timeout: 30000, timeoutMsg: 'Home screen did not load on iOS' })
    await this.profilePickerCodeLabelIOS.waitForExist({ timeout: 20000 })

    const tapAttempts = [
      async () => this.tap(this.profilePickerUserNameLabelIOS),
      async () => this.tap(this.profilePickerCodeLabelIOS),
      async () => {
        const location = await this.profilePickerCodeLabelIOS.getLocation()
        const size = await this.profilePickerCodeLabelIOS.getSize()
        await browser.execute('mobile: tap', {
          x: Math.max(24, location.x - 34),
          y: location.y + Math.round(size.height / 2),
        })
      },
    ]

    for (const attempt of tapAttempts) {
      await attempt().catch(() => {})
      const opened = await this.subAccountsTitleIOS.waitForExist({ timeout: 3000 }).catch(() => false)
      if (opened) return
    }

    // App 2.26+: Home name/code open More; the account picker is the unlabelled direct button of the More bar.

    const morePicker = $('(//XCUIElementTypeNavigationBar[@name="More"]/XCUIElementTypeButton[not(@name) and not(@label)])[1]')

    if (await morePicker.isExisting().catch(() => false)) {

      await morePicker.click().catch(() => {})

      if (await this.subAccountsTitleIOS.waitForExist({ timeout: 5000 }).catch(() => false)) return

    }

    await this.subAccountsTitleIOS.waitForExist({ timeout: 15000, timeoutMsg: 'Sub Accounts sheet did not open on iOS' })
  }

  // ── More tab ─────────────────────────────────────────────────────────────

  private get moreTabIOS() {
    return $('~More')
  }

  // ── Administration item (in More menu) ───────────────────────────────────

  private get administrationItemIOS() {
    return $('-ios predicate string:name == "Administration" OR label == "Administration"')
  }

  private get administrationItemAndroid() {
    return $('(//android.view.View[@clickable="true"][.//android.widget.TextView[@text="Administration"]] | //android.view.View[contains(@content-desc,"Administration")] | //*[contains(@content-desc,"Administration")])[1]')
  }

  // ── Manage Cards screen confirmation ─────────────────────────────────────

  private get manageCardsNavBarIOS() {
    return $('//XCUIElementTypeNavigationBar[@name="Manage Cards"]')
  }

  private get manageCardsTitleAndroid() {
    return $('//*[contains(@text,"Manage Cards") or contains(@content-desc,"Manage Cards")]')
  }

  private get manageCardsTitleAndroidCompose() {
    return $('//*[contains(@content-desc,"Manage Cards")]')
  }

  // ── Card list items (other user's card) ──────────────────────────────────

  private get otherUserCardIOS() {
    return $(
      `//XCUIElementTypeStaticText[contains(@name,"${BH_OTHER_USER_NAME}") or contains(@label,"${BH_OTHER_USER_NAME}")]/ancestor::XCUIElementTypeCell[1]`,
    )
  }

  private get otherUserCardAndroid() {
    return $(
      `(//*[contains(@content-desc,"${BH_OTHER_USER_NAME}")] | //android.view.View[@clickable="true"][.//android.widget.TextView[contains(@text,"${BH_OTHER_USER_NAME}")]])[1]`,
    )
  }

  // ── Card details actions ──────────────────────────────────────────────────
  // Android Freeze/Unfreeze buttons use content-desc (Compose UI, no resourceId)

  private get freezeBtnIOS() {
    return $('~cards_button_freeze')
  }

  private get freezeLabelIOS() {
    return $(
      '//XCUIElementTypeStaticText[(@name="Freeze" or @label="Freeze" or @value="Freeze") and not(ancestor::XCUIElementTypeNavigationBar)]',
    )
  }

  private get unfreezeBtnIOS() {
    return $('~cards_button_unfreeze')
  }

  private get unfreezeLabelIOS() {
    return $(
      '//XCUIElementTypeStaticText[(@name="Unfreeze" or @label="Unfreeze" or @value="Unfreeze") and not(ancestor::XCUIElementTypeNavigationBar)]',
    )
  }

  private get freezeBtnAndroid() {
    return $('(//*[@content-desc="Freeze" or @text="Freeze"] | //*[contains(@content-desc,"Freeze") and not(contains(@content-desc,"Unfreeze"))] | //android.widget.TextView[@text="Freeze"]/ancestor::*[@clickable="true"][1] | //*[@text="Freeze"]/ancestor::*[@clickable="true"][1])[1]')
  }

  private get unfreezeBtnAndroid() {
    return $('(//*[@content-desc="Unfreeze" or @text="Unfreeze"] | //*[contains(@content-desc,"Unfreeze")] | //android.widget.TextView[@text="Unfreeze"]/ancestor::*[@clickable="true"][1] | //*[@text="Unfreeze"]/ancestor::*[@clickable="true"][1])[1]')
  }

  private get cardActionsMarkerAndroid() {
    return $('//*[contains(@text,"Freeze") or contains(@content-desc,"Freeze") or contains(@text,"Unfreeze") or contains(@content-desc,"Unfreeze") or contains(@text,"Card Security") or contains(@content-desc,"Card Security") or contains(@text,"View PIN") or contains(@content-desc,"View PIN")]')
  }

  // ── State checks ──────────────────────────────────────────────────────────

  private async isFreezeVisibleIOS() {
    return (
      (await this.freezeBtnIOS.isExisting().catch(() => false)) ||
      (await this.freezeLabelIOS.isExisting().catch(() => false))
    )
  }

  private async isUnfreezeVisibleIOS() {
    return (
      (await this.unfreezeBtnIOS.isExisting().catch(() => false)) ||
      (await this.unfreezeLabelIOS.isExisting().catch(() => false))
    )
  }

  private async tapIOSCardAction(
    label: 'Freeze' | 'Unfreeze',
    waitFor: () => Promise<boolean>,
    timeoutMsg: string,
  ) {
    const el = label === 'Freeze' ? this.freezeBtnIOS : this.unfreezeBtnIOS
    const fallback = label === 'Freeze' ? this.freezeLabelIOS : this.unfreezeLabelIOS

    for (const candidate of [el, fallback]) {
      if (!(await candidate.isExisting().catch(() => false))) continue

      const location = await candidate.getLocation()
      const size = await candidate.getSize()
      await browser
        .execute('mobile: tap', {
          x: Math.round(location.x + size.width / 2),
          y: Math.round(location.y + size.height / 2),
        })
        .catch(async () => {
          await candidate.click().catch(() => {})
        })

      const done = await browser.waitUntil(waitFor, { timeout: 15000, interval: 500 }).catch(() => false)
      if (done) return
    }

    throw new Error(timeoutMsg)
  }

  // ── Public methods ────────────────────────────────────────────────────────

  public async ensureSeDeKEAccount() {
    await browser.switchContext('NATIVE_APP').catch(() => {})

    if (browser.isIOS) {
      const chip = this.profilePickerCodeLabelIOS
      if (await chip.isExisting().catch(() => false)) {
        const text = await this.getIOSAccountCodeLabel().catch(() => '')
        if (text.includes(BH_ACCOUNT_CODE)) return
      }
      await this.openIOSSubAccountsSheet()
      await this.seDeKeItemIOS.waitForExist({ timeout: 10000, timeoutMsg: 'SeDeKE account item not found in iOS picker' })
      await this.tap(this.seDeKeItemIOS)
      await this.subAccountsTitleIOS.waitForExist({ reverse: true, timeout: 15000 }).catch(() => {})
      await this.waitForIOSSeDeKEHome()
      return
    }

    await this.switchAndroidAccountByCode(BH_ACCOUNT_CODE, 'Business')
  }

  public async openAdministration() {
    await browser.switchContext('NATIVE_APP').catch(() => {})

    if (browser.isIOS) {
      // App 2.26+ has no More tab; More opens from the Home profile header.
      if (await this.moreTabIOS.waitForExist({ timeout: 5000 }).then(() => true).catch(() => false)) await this.tap(this.moreTabIOS)
      else await homeScreenPage.openIOSMoreMenu()
    } else {
      await this.openAndroidMoreMenuWithItem(this.administrationItemAndroid, 'Administration item')
    }
    await browser.pause(500)

    const adminItem = browser.isIOS ? this.administrationItemIOS : this.administrationItemAndroid
    await adminItem.waitForExist({
      timeout: 15000,
      timeoutMsg: 'Administration item not found in More section',
    })
    await this.tap(adminItem)
    await browser.pause(500)
  }

  public async openManageCards() {
    if (browser.isIOS) {
      await this.manageCardsNavBarIOS.waitForExist({
        timeout: 15000,
        timeoutMsg: 'Manage Cards screen did not open on iOS',
      })
      return
    }

    await browser.waitUntil(
      async () =>
        await this.manageCardsTitleAndroid.isExisting().catch(() => false) ||
        await this.manageCardsTitleAndroidCompose.isExisting().catch(() => false),
      {
        timeout: 15000,
        interval: 500,
        timeoutMsg: 'Manage Cards screen did not open on Android',
      }
    )
  }

  public async openOtherUserCard() {
    const card = browser.isIOS ? this.otherUserCardIOS : this.otherUserCardAndroid
    await card.waitForExist({
      timeout: 15000,
      timeoutMsg: `Card for "${BH_OTHER_USER_NAME}" not found in Manage Cards list`,
    })
    await this.tap(card)

    await browser.waitUntil(
      async () =>
        browser.isIOS
          ? (await this.isFreezeVisibleIOS()) || (await this.isUnfreezeVisibleIOS())
          : (await this.freezeBtnAndroid.isExisting().catch(() => false)) ||
            (await this.unfreezeBtnAndroid.isExisting().catch(() => false)) ||
            (await this.cardActionsMarkerAndroid.isExisting().catch(() => false)),
      {
        timeout: 20000,
        interval: 500,
        timeoutMsg: `Card Details actions did not appear for "${BH_OTHER_USER_NAME}"`,
      },
    )
  }

  public async freezeCard() {
    if (browser.isIOS) {
      const alreadyFrozen = await this.isUnfreezeVisibleIOS()
      if (alreadyFrozen) {
        await this.tapIOSCardAction(
          'Unfreeze',
          async () => this.isFreezeVisibleIOS(),
          'Could not restore card to active before freeze test',
        )
      }
      await this.tapIOSCardAction(
        'Freeze',
        async () => this.isUnfreezeVisibleIOS(),
        'Unfreeze button did not appear after freezing card on iOS',
      )
      return
    }

    const alreadyFrozen = await this.unfreezeBtnAndroid.isExisting().catch(() => false)
    if (alreadyFrozen) {
      await this.tap(this.unfreezeBtnAndroid)
      await this.freezeBtnAndroid.waitForExist({ timeout: 15000 })
    }

    await this.tap(this.freezeBtnAndroid)
    await this.unfreezeBtnAndroid.waitForExist({
      timeout: 15000,
      timeoutMsg: 'Unfreeze button did not appear after freezing card on Android',
    })
  }

  public async verifyCardFrozen() {
    if (browser.isIOS) {
      await browser.waitUntil(async () => this.isUnfreezeVisibleIOS(), {
        timeout: 10000,
        interval: 500,
        timeoutMsg: 'Card not shown as frozen (Unfreeze button not visible) on iOS',
      })
      return
    }
    await browser.waitUntil(
      async () => await this.unfreezeBtnAndroid.isExisting().catch(() => false),
      {
        timeout: 10000,
        interval: 500,
        timeoutMsg: 'Card not shown as frozen (Unfreeze button not visible) on Android',
      },
    )
  }

  public async unfreezeCard() {
    if (browser.isIOS) {
      await this.tapIOSCardAction(
        'Unfreeze',
        async () => this.isFreezeVisibleIOS(),
        'Freeze button did not appear after unfreezing card on iOS',
      )
      return
    }
    await this.tap(this.unfreezeBtnAndroid)
    await this.freezeBtnAndroid.waitForExist({
      timeout: 15000,
      timeoutMsg: 'Freeze button did not appear after unfreezing card on Android',
    })
  }

  public async verifyCardUnfrozen() {
    if (browser.isIOS) {
      await browser.waitUntil(async () => this.isFreezeVisibleIOS(), {
        timeout: 10000,
        interval: 500,
        timeoutMsg: 'Card not shown as active (Freeze button not visible) on iOS',
      })
      return
    }
    await browser.waitUntil(
      async () => await this.freezeBtnAndroid.isExisting().catch(() => false),
      {
        timeout: 10000,
        interval: 500,
        timeoutMsg: 'Card not shown as active (Freeze button not visible) on Android',
      },
    )
  }

  /**
   * Lead TC5972 (iOS 2.26): on the employee's card (Manage Cards -> other user's card -> Security) the administrator
   * can change each security option (Swipe Payments, Online Transactions, ATM Withdrawals, Contactless Payments).
   * Every switch is flipped once and flipped straight back; the spec fails if any switch does not end as it started.
   */
  public async verifyAdminChangesEachEmployeeSecurityOptionIOS() {
    const security = $('-ios predicate string:type IN {"XCUIElementTypeButton", "XCUIElementTypeStaticText", "XCUIElementTypeCell"} AND label == "Security"')
    await security.waitForExist({ timeout: 15000, timeoutMsg: 'TC5972: the employee card has no Security action (iOS)' })
    await this.tap(security)
    await $('-ios predicate string:label == "Card Security" OR label ==[c] "SINGLE CARD SECURITY"').waitForExist({ timeout: 20000, timeoutMsg: 'TC5972: Card Security did not open for the employee card (iOS)' })
    await browser.pause(2000)
    const options = ['Swipe Payments', 'Online Transactions', 'ATM Withdrawals', 'Contactless Payments']
    const switches = async () => {
      const src = String(await browser.getPageSource().catch(() => ''))
      // Each option title is followed in the tree by its own switch.
      const tokens = [...src.matchAll(/<XCUIElementType(StaticText|Switch) ([^>]*?)\/?>/g)].map((m) => {
        const attr = (n: string) => (m[2].match(new RegExp(`\\b${n}="([^"]*)"`)) || [])[1] || ''
        return { type: m[1], label: attr('label'), name: attr('name'), value: attr('value'), x: Number(attr('x')), y: Number(attr('y')), w: Number(attr('width')), h: Number(attr('height')) }
      })
      const found: { option: string, value: string, x: number, y: number }[] = []
      let current = ''
      for (const t of tokens) {
        if (t.type === 'StaticText' && options.includes(t.label)) current = t.label
        else if (t.type === 'Switch' && current && !found.some((f) => f.option === current)) {
          found.push({ option: current, value: t.value, x: t.x + t.w / 2, y: t.y + t.h / 2 })
          current = ''
        }
      }
      return found
    }
    const tapAt = async (x: number, y: number) => {
      await browser.action('pointer', { parameters: { pointerType: 'touch' } }).move({ x: Math.round(x), y: Math.round(y) }).down().pause(80).up().perform()
    }
    const valueOf = async (option: string) => ((await switches()).find((s) => s.option === option) || { value: '?' }).value
    const changed: string[] = []
    const problems: string[] = []
    for (const option of options) {
      let sw = (await switches()).find((s) => s.option === option)
      if (!sw) {
        await browser.execute('mobile: swipe', { direction: 'up' }).catch(() => {})
        await browser.pause(1000)
        sw = (await switches()).find((s) => s.option === option)
      }
      if (!sw) { problems.push(`${option}: no switch`); continue }
      const start = sw.value
      await tapAt(sw.x, sw.y)
      let flipped = ''
      await browser.waitUntil(async () => { flipped = await valueOf(option); return flipped !== start && flipped !== '?' }, { timeout: 15000, interval: 700 }).catch(() => {})
      const alert = String(await browser.getAlertText().catch(() => '') || '')
      if (alert) { console.log(`[BusinessCardAdmin] TC5972 alert after ${option}: "${alert}"`); await browser.dismissAlert().catch(() => {}) }
      if (flipped !== start && flipped !== '?') {
        changed.push(`${option} ${start}->${flipped}`)
        const now = (await switches()).find((s) => s.option === option)
        if (now) await tapAt(now.x, now.y)
      } else problems.push(`${option}: stayed ${start}`)
      let end = ''
      await browser.waitUntil(async () => { end = await valueOf(option); return end === start }, { timeout: 15000, interval: 700 }).catch(() => {})
      if (end !== start) problems.push(`${option}: not restored (${start} -> ${end})`)
      console.log(`[BusinessCardAdmin] TC5972 iOS ${option}: start=${start} flipped=${flipped} end=${end}`)
    }
    await $('//XCUIElementTypeNavigationBar//XCUIElementTypeButton[@label="Card Details" or @name="BackButton"]').click().catch(() => {})
    if (problems.length) throw new Error(`TC5972: ${problems.join('; ')} (iOS)`)
    if (changed.length !== options.length) throw new Error(`TC5972: only ${changed.length} of ${options.length} options could be changed (iOS)`)
  }
}

export default new BusinessCardAdminPage()
