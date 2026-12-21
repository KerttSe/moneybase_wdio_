import BasePage from './BasePage'
import { $, $$, browser } from '@wdio/globals'

/**
 * More menu (Android 2.27.0): opened from the avatar on Home. Covers read-only checks of Documents,
 * Moneybase Club, Settings rows and the Support sheet's Call Us option.
 */
class MoreMenuPage extends BasePage {
  private id(name: string) {
    return $(`(//*[@resource-id="com.moneybase.qa:id/${name}"] | //*[@resource-id="${name}"] | //*[contains(@resource-id,"${name}")])[1]`)
  }

  private text(value: string) {
    return $(`(//*[@text="${value}" or @content-desc="${value}"])[1]`)
  }

  private get moreScreen() { return this.id('more_screen') }
  private get homeScreen() { return this.id('home_screen') }

  /** iOS: the More sheet (opened from Home's profile header) and its rows. */
  private get moreNavBarIOS() { return $('//XCUIElementTypeNavigationBar[@name="More"]') }

  /** iOS keeps hidden More rows in the tree collapsed to 1pt with visible=false; only a real row counts. */
  private async isRowShownIOS(label: string) {
    const rows = await $$(`//XCUIElementTypeStaticText[@name="${label}" or @label="${label}"]`)
    for (const row of rows) {
      const visible = await row.getAttribute('visible').catch(() => 'false')
      const height = Number(await row.getSize('height').catch(() => 0))
      if (visible === 'true' && height > 2) return true
    }
    return false
  }

  async openMore() {
    if (browser.isIOS) {
      const { default: home } = await import('./HomeScreenPage')
      await home.openIOSMoreMenu()
      await this.moreNavBarIOS.waitForExist({ timeout: 15000, timeoutMsg: 'More menu did not open (iOS)' })
      return
    }
    if (await this.moreScreen.isDisplayed().catch(() => false)) return
    await this.homeScreen.waitForDisplayed({ timeout: 20000, timeoutMsg: 'Home is not displayed' })
    await this.tap(this.id('home_button_userAvatar'))
    await this.moreScreen.waitForDisplayed({ timeout: 15000, timeoutMsg: 'More menu did not open from the avatar' })
  }

  /** Goes back one screen at a time until More is shown, never past it (a Back on Home asks to close the app). */
  private async backToMore() {
    for (let i = 0; i < 3 && !(await this.moreScreen.isDisplayed().catch(() => false)); i += 1) {
      const backButton = $('//*[@content-desc="Back"]')
      if (await backButton.isDisplayed().catch(() => false)) await this.tap(backButton)
      else await browser.back()
      await browser.pause(1200)
    }
    await this.moreScreen.waitForDisplayed({ timeout: 10000, timeoutMsg: 'Did not return to the More menu' })
  }

  async closeMore() {
    if (browser.isIOS) {
      if (!(await this.moreNavBarIOS.isExisting().catch(() => false))) return
      await this.tap($('//XCUIElementTypeNavigationBar[@name="More"]//XCUIElementTypeButton[@name="close"]'))
      await this.moreNavBarIOS.waitForExist({ reverse: true, timeout: 10000 })
      return
    }
    if (!(await this.moreScreen.isDisplayed().catch(() => false))) return
    await this.tap($('//*[@content-desc="Close"]'))
    await this.homeScreen.waitForDisplayed({ timeout: 15000 })
  }

  private async openItemIOS(label: string) {
    await this.openMore()
    // A taller More header (joint holders) can push rows below the fold; scroll the row into view first.
    const row = $(`//XCUIElementTypeStaticText[@name="${label}" or @label="${label}"]`)
    await row.waitForExist({ timeout: 10000, timeoutMsg: `More row "${label}" not found (iOS)` })
    // isDisplayed can say false for a row that is on screen (seen 2026-12-15 on "Invite a friend"), and the scroll
    // that follows then moves it away; judge by the row's position against the window instead.
    // Right after returning from another More screen the row can still be laid out with a 1-pt height (seen
    // 2026-12-15); a tap then misses it. Wait for a real height first.
    await browser.waitUntil(async () => ((await row.getElementRect(await row.elementId).catch(() => null))?.height ?? 0) > 10,
      { timeout: 4000, interval: 500 }).catch(() => {})
    const onScreen = async () => {
      const r = await row.getElementRect(await row.elementId).catch(() => null)
      const { height } = await browser.getWindowRect()
      return !!r && r.height > 0 && r.y > 60 && r.y + r.height < height - 90
    }
    if (!(await onScreen())) {
      await browser.execute('mobile: scroll', { predicateString: `name == "${label}" OR label == "${label}"`, toVisible: true }).catch(async () => {
        await browser.execute('mobile: swipe', { direction: 'up' }).catch(() => {})
      })
    }
    // Some logins keep the label's frame at 1 pt for good (LAZ "Invite a friend", y=311): an element tap then lands
    // on its top edge and misses. Tap the middle of the text line instead.
    const r = await row.getElementRect(await row.elementId).catch(() => null)
    if (r && r.height < 10) {
      await browser.execute('mobile: tap', { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + 11) })
      return
    }
    await this.tap(row)
  }

  private async backToMoreIOS() {
    const back = $('//XCUIElementTypeNavigationBar//XCUIElementTypeButton[@name="More" or @label="More"]')
    for (let i = 0; i < 3 && !(await this.moreNavBarIOS.isExisting().catch(() => false)); i += 1) {
      if (await back.isExisting().catch(() => false)) await this.tap(back)
      else await this.tap($('(//XCUIElementTypeNavigationBar//XCUIElementTypeButton)[1]')).catch(() => {})
      await browser.pause(1200)
    }
    await this.moreNavBarIOS.waitForExist({ timeout: 10000, timeoutMsg: 'Did not return to the More menu (iOS)' })
  }

  private async openItem(label: string) {
    await this.openMore()
    await this.tap(this.text(label))
  }

  /** TC2959: More has no Fixed Deposits row while the feature flag is off. */
  async verifyNoFixedDepositsRow() {
    await this.openMore()
    if (browser.isIOS) {
      await browser.waitUntil(() => this.isRowShownIOS('Documents'), { timeout: 10000, interval: 500, timeoutMsg: 'More menu rows did not load (iOS)' })
      if (await this.isRowShownIOS('Fixed Deposits')) throw new Error('TC2959: the Fixed Deposits row should be hidden on the More menu')
      return
    }
    await this.text('Documents').waitForDisplayed({ timeout: 10000 })
    if (await $('//*[contains(@text,"Fixed Deposit") or contains(@content-desc,"Fixed Deposit")]').isExisting().catch(() => false)) {
      throw new Error('TC2959: the Fixed Deposits row should be hidden on the More menu')
    }
  }

  /** TC2982: Documents lists each attached document with its status. */
  async verifyDocumentsList() {
    if (browser.isIOS) {
      // iOS Documents: one row per document ("Identity Document - Passport") with a status line
      // ("Expires 28 May 2031 - VERIFIED").
      await this.openItemIOS('Documents')
      await $('//XCUIElementTypeNavigationBar[@name="Documents"]').waitForExist({ timeout: 15000, timeoutMsg: 'TC2982: Documents did not open (iOS)' })
      await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label BEGINSWITH "Identity Document"').waitForExist({ timeout: 10000, timeoutMsg: 'TC2982: no identity document row' })
      await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label BEGINSWITH "Proof of Address"').waitForExist({ timeout: 10000, timeoutMsg: 'TC2982: no proof of address row' })
      const statuses = await $$('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label CONTAINS "VERIFIED" OR label CONTAINS "PENDING" OR label CONTAINS "EXPIRED" OR label CONTAINS "REJECTED" OR label CONTAINS[c] "expires")').length
      if (statuses < 1) throw new Error('TC2982: expected document rows with a status')
      await this.backToMoreIOS()
      return
    }
    await this.openItem('Documents')
    await this.text('Documents').waitForDisplayed({ timeout: 15000 })
    // 2.28 renders the list in Compose (documentsList_screen / documentsList_item_document); older builds used
    // recyclerDocuments with textTitle / textStatus rows.
    await $('//*[contains(@resource-id,"recyclerDocuments") or contains(@resource-id,"documentsList_screen")]')
      .waitForDisplayed({ timeout: 15000, timeoutMsg: 'TC2982: Documents list did not load' })
    await $('//*[starts-with(@text,"Identity Document")]').waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC2982: no identity document row' })
    await this.text('Proof of Address').waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC2982: no proof of address row' })
    const statuses = await $$('//*[contains(@resource-id,"textStatus") or @text="VERIFIED" or @text="PENDING" or @text="EXPIRED" or @text="REJECTED"]').length
    const titles = await $$('//*[contains(@resource-id,"textTitle") or contains(@resource-id,"documentsList_item_document")]').length
    if (titles < 2 || statuses < 1) throw new Error(`TC2982: expected document rows with statuses, found ${titles} titles and ${statuses} statuses`)
    await this.backToMore()
  }

  /**
   * Lead TC5989 (iOS 2.26): in Documents, tapping the Proof of Address row starts the document upload (a source
   * choice such as Photo Library / Take Photo / Choose File, or an upload screen). Nothing is chosen or uploaded; if
   * Onfido opens instead it is only exited, never automated.
   */
  async verifyAddressDocumentStartsUploadIOS() {
    await this.openItemIOS('Documents')
    await $('//XCUIElementTypeNavigationBar[@name="Documents"]').waitForExist({ timeout: 15000, timeoutMsg: 'TC5989: Documents did not open (iOS)' })
    const row = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label BEGINSWITH "Proof of Address"')
    await row.waitForExist({ timeout: 10000, timeoutMsg: 'TC5989: no Proof of Address row (iOS)' })
    await this.tap(row)
    await browser.pause(3000)
    const onfido = await $('-ios predicate string:label == "Choose your document" OR label CONTAINS[c] "onfido"').isExisting().catch(() => false)
    const texts = [...String(await browser.getPageSource().catch(() => '')).matchAll(/<XCUIElementType(?:StaticText|Button|NavigationBar) [^>]*?(?:name|label)="([^"]{2,80})"/g)].map((m) => m[1])
    const uploadWords = texts.filter((t) => /Photo Library|Take Photo|Choose File|Upload|Camera|Select (?:a )?file|Proof of Address/i.test(t))
    const stillList = await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label BEGINSWITH "Identity Document"').isDisplayed().catch(() => false)
    console.log(`[More] TC5989 iOS Proof of Address tapped: onfido=${onfido} list still shown=${stillList}; ${[...new Set(texts)].slice(0, 18).join(' | ')}`)
    if (onfido) {
      await $('~exit').click().catch(() => {})
      throw new Error('TC5989: the address document opened Onfido; Onfido is never automated (iOS)')
    }
    const started = uploadWords.some((t) => /Photo Library|Take Photo|Choose File|Upload|Camera|Select (?:a )?file/i.test(t))
    if (!started) throw new Error(`TC5989: tapping Proof of Address started no upload (iOS): ${[...new Set(texts)].slice(0, 12).join(', ')}`)
    const dismiss = $('~PopoverDismissRegion')
    if (await dismiss.isExisting().catch(() => false)) await dismiss.click().catch(() => {})
    else await $('(//XCUIElementTypeNavigationBar//XCUIElementTypeButton)[1]').click().catch(() => {})
    await browser.pause(1500)
  }

  /**
   * Lead TC5989 (Android 2.28): in Documents, tapping the Proof of Address row starts the document upload (a source
   * choice such as Camera / Gallery / Files, or the system picker). Nothing is chosen or uploaded: the choice is closed
   * with Back. If Onfido opens instead it is only exited, never automated.
   */
  async verifyAddressDocumentStartsUploadAndroid() {
    await this.openItem('Documents')
    await $('//*[contains(@resource-id,"recyclerDocuments") or contains(@resource-id,"documentsList_screen")]')
      .waitForDisplayed({ timeout: 15000, timeoutMsg: 'TC5989: Documents list did not load (Android)' })
    const row = $('//*[@text="Proof of Address"]/ancestor-or-self::*[@clickable="true"][1]')
    await row.waitForExist({ timeout: 10000, timeoutMsg: 'TC5989: no Proof of Address row (Android)' })
    await this.tap(row)
    await browser.pause(3000)
    const pkg = String(await browser.getCurrentPackage().catch(() => ''))
    const src = String(await browser.getPageSource().catch(() => ''))
    const texts = [...src.matchAll(/ (?:text|content-desc)="([^"]{2,80})"/g)].map((m) => m[1])
    const onfido = /onfido/i.test(src) || texts.includes('Choose your document')
    const stillList = await $('//*[starts-with(@text,"Identity Document")]').isDisplayed().catch(() => false)
    console.log(`[More] TC5989 Android Proof of Address tapped: package=${pkg} onfido=${onfido} list still shown=${stillList}; ${[...new Set(texts)].slice(0, 18).join(' | ')}`)
    if (onfido) {
      await browser.back().catch(() => {})
      throw new Error('TC5989: the address document opened Onfido; Onfido is never automated (Android)')
    }
    const systemPicker = !pkg.includes('moneybase') && /documentsui|photopicker|gallery|camera|providers\.media|google\.android\.apps\.photos/i.test(pkg)
    const choice = texts.some((t) => /Take (?:a )?Photo|Camera|Gallery|Photo Library|Choose (?:a )?File|Files|Upload|Select (?:a )?(?:file|photo)|Browse/i.test(t))
    for (let i = 0; i < 3; i += 1) {
      if ((await browser.getCurrentPackage().catch(() => '')).includes('moneybase') && (await $('//*[starts-with(@text,"Identity Document")]').isDisplayed().catch(() => false))) break
      await browser.back().catch(() => {})
      await browser.pause(1200)
    }
    if (!systemPicker && !choice) throw new Error(`TC5989: tapping Proof of Address started no upload (Android): ${[...new Set(texts)].slice(0, 12).join(', ')}`)
    await this.backToMore().catch(() => {})
  }

  /**
   * Lead TC5415 / TC5417 (iOS): Moneybase Club shows the current tier with its balance requirement and the
   * four-tier progress (Starter → Elite with the balance range), and a user below the next tier gets "Join Club".
   * Join is only checked for presence, never tapped.
   */
  async verifyClubTierAndJoinIOS(currentTier: string) {
    await this.openItemIOS('Moneybase Club')
    await $('//XCUIElementTypeNavigationBar[@name="Moneybase Club"]').waitForExist({ timeout: 15000, timeoutMsg: 'Moneybase Club did not open (iOS)' })
    const src = String(await browser.getPageSource())
    const texts = [...src.matchAll(/<XCUIElementType(?:StaticText|Button) [^>]*?label="([^"]*)"/g)].map((m) => m[1])
    const tierHeader = texts.indexOf(currentTier)
    const requirement = tierHeader >= 0 ? texts[tierHeader + 1] || '' : ''
    const tiers = ['Starter', 'Select', 'Premier', 'Elite'].filter((t) => texts.includes(t))
    const range = texts.find((t) => /^€\d/.test(t)) || ''
    const join = texts.find((t) => /join/i.test(t)) || ''
    console.log(`[Club] tier=${tierHeader >= 0 ? currentTier : '-'} requirement="${requirement}" progress=${tiers.join('/')} range="${range}" join="${join}"`)
    if (tierHeader < 0) throw new Error(`TC5415: Moneybase Club does not show the current tier ${currentTier} (iOS)`)
    if (!/balance|minimum|€/i.test(requirement)) throw new Error(`TC5415: the tier's balance requirement is not shown (iOS, got "${requirement}")`)
    if (tiers.length !== 4 || !range) throw new Error(`TC5415: the tier progress should show all four tiers and the balance range (iOS; tiers=${tiers.join('/')}, range="${range}")`)
    if (currentTier !== 'Elite' && !join) throw new Error(`TC5417: a ${currentTier} user below the next tier should see Join Club (iOS)`)
    await this.backToMoreIOS()
  }

  /** Lead TC5415 / TC5417 (Android): same checks as iOS on tierDetails_screen. Join is never tapped. */
  async verifyClubTierAndJoinAndroid(currentTier: string) {
    await this.openItem('Moneybase Club')
    await this.id('tierDetails_screen').waitForDisplayed({ timeout: 15000, timeoutMsg: 'Moneybase Club did not open (Android)' })
    await browser.pause(1500)
    const src = String(await browser.getPageSource())
    const texts = [...src.matchAll(/ (?:text|content-desc)="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&'))
    const tiers = ['Starter', 'Select', 'Premier', 'Elite'].filter((t) => texts.includes(t))
    const requirement = texts.find((t) => /minimum balance|balance required|balance of/i.test(t)) || ''
    const range = texts.find((t) => /^€\s?\d/.test(t)) || ''
    const join = texts.find((t) => /join/i.test(t)) || ''
    console.log(`[Club] (Android) tier=${texts.includes(currentTier) ? currentTier : '-'} requirement="${requirement}" progress=${tiers.join('/')} range="${range}" join="${join}"`)
    if (!texts.includes(currentTier)) throw new Error(`TC5415: Moneybase Club does not show the current tier ${currentTier} (Android)`)
    if (!requirement) throw new Error('TC5415: the tier balance requirement is not shown (Android)')
    if (tiers.length !== 4 || !range) throw new Error(`TC5415: the tier progress should show all four tiers and the balance range (Android; tiers=${tiers.join('/')}, range="${range}")`)
    if (currentTier !== 'Elite' && !join) throw new Error(`TC5417: a ${currentTier} user below the next tier should see Join Club (Android)`)
    await this.backToMore()
  }

  private async clubTextsAndroid() {
    const src = String(await browser.getPageSource().catch(() => ''))
    return [...src.matchAll(/ (?:text|content-desc)="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&').replace(/&#10;/g, ' '))
  }

  /**
   * Lead TC5416 / TC5418 (Android 2.28): Moneybase Club shows how many days are left in the current tier, and a user who
   * has reached the next tier's threshold sees a Maintain button. Read-only: no button is tapped.
   */
  async verifyClubDaysLeftAndMaintainAndroid(opts: { daysLeft: boolean; maintain: boolean }) {
    await this.openItem('Moneybase Club')
    await this.id('tierDetails_screen').waitForDisplayed({ timeout: 15000, timeoutMsg: 'Moneybase Club did not open (Android)' })
    await browser.pause(1500)
    let texts = await this.clubTextsAndroid()
    for (let i = 0; i < 2 && !texts.some((t) => /days? left|maintain/i.test(t)); i += 1) {
      const { width, height } = await browser.getWindowSize()
      await browser.action('pointer').move({ x: Math.round(width / 2), y: Math.round(height * 0.7) }).down().move({ duration: 500, x: Math.round(width / 2), y: Math.round(height * 0.35) }).up().perform()
      await browser.pause(1000)
      texts = [...new Set([...texts, ...(await this.clubTextsAndroid())])]
    }
    const days = texts.find((t) => /\d+\s*days?\s*(left|remaining)|days? left/i.test(t)) || ''
    const maintain = texts.find((t) => /maintain/i.test(t)) || ''
    console.log(`[Club] TC5416/TC5418 (Android) days="${days}" maintain="${maintain}" texts=${[...new Set(texts)].filter((t) => t.length < 90).slice(0, 25).join(' | ')}`)
    await this.backToMore().catch(() => {})
    if (opts.daysLeft && !days) throw new Error('TC5416: Moneybase Club shows no days left in the current tier (Android)')
    if (opts.maintain && !maintain) throw new Error('TC5418: a user who reached the threshold sees no Maintain button (Android)')
  }

  /**
   * Lead TC5962 (Android 2.28): in Explore Moneybase Club Benefits, tapping a plan feature expands its details and a
   * second tap collapses them. Judged by the texts that appear after the first tap and go after the second.
   */
  async verifyPlanFeatureExpandsAndroid() {
    await this.openItem('Moneybase Club')
    await this.id('tierDetails_screen').waitForDisplayed({ timeout: 15000, timeoutMsg: 'Moneybase Club did not open (Android)' })
    const explore = this.id('tierDetails_button_exploreClubBenefits')
    await explore.waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC5962: Explore Moneybase Club Benefits is missing (Android)' })
    await this.tap(explore)
    await explore.waitForDisplayed({ reverse: true, timeout: 15000 }).catch(() => {})
    await browser.pause(1500)
    const base = await this.clubTextsAndroid()
    const feature = $('(//*[@clickable="true" and .//android.widget.TextView[string-length(@text) > 8] and not(.//*[@text="Starter" or @text="Select" or @text="Premier" or @text="Elite"]) and not(contains(@resource-id,"button_back")) and not(@content-desc="Back")])[1]')
    if (!(await feature.isExisting().catch(() => false))) {
      await this.backToMore().catch(() => {})
      throw new Error(`TC5962: the plan features are not tappable (Android): ${base.filter((t) => t.length < 70).slice(0, 20).join(' | ')}`)
    }
    const label = String(await feature.$('.//android.widget.TextView').getText().catch(() => ''))
    await this.tap(feature)
    await browser.pause(1500)
    const expanded = await this.clubTextsAndroid()
    const added = expanded.filter((t) => !base.includes(t))
    await this.tap(feature).catch(() => {})
    await browser.pause(1500)
    const collapsed = await this.clubTextsAndroid()
    const stillThere = added.filter((t) => collapsed.includes(t))
    console.log(`[Club] TC5962 (Android) feature "${label}": first tap added [${added.join(' | ')}]; after the second tap still shown [${stillThere.join(' | ')}]`)
    await this.backToMore().catch(() => {})
    if (!added.length) throw new Error(`TC5962: tapping the plan feature "${label}" expanded nothing (Android)`)
    if (stillThere.length === added.length) throw new Error(`TC5962: a second tap on "${label}" did not collapse its details (Android)`)
  }

  /**
   * Lead TC5432: a user without an advocate (referral) code, e.g. a new applicant who has not been verified, sees
   * Invite friends disabled on More > Invite a friend. Judged by the button's enabled state and by a tap that must open
   * no share sheet (a share sheet that does open is closed; nothing is shared).
   */
  async verifyInviteFriendsDisabledWithoutCode() {
    const texts = async () => browser.isIOS
      ? [...String(await browser.getPageSource().catch(() => '')).matchAll(/<XCUIElementType(?:StaticText|Button|NavigationBar) [^>]*?label="([^"]{2,90})"/g)].map((m) => m[1])
      : [...String(await browser.getPageSource().catch(() => '')).matchAll(/ (?:text|content-desc)="([^"]{2,90})"/g)].map((m) => m[1])
    // An unverified account (iOS 2.26) has no profile picker on Home, so More, and Invite a friend with it, cannot be
    // reached at all: that also keeps a user without a code from inviting (the case is then only partly covered).
    const moreEntry = browser.isIOS
      ? $('-ios predicate string:name IN {"profilePicker_label_userName", "profilePicker_label_accountCode", "More"}')
      : $('//*[contains(@resource-id,"home_button_userAvatar")]')
    const unverified = browser.isIOS
      ? $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Upload identity document"')
      : $('//*[@text="Upload identity document"]')
    if (!(await moreEntry.isExisting().catch(() => false))) {
      // The banner loads a moment after Home (seen 2026-12-15); give it time before judging.
      await unverified.waitForExist({ timeout: 15000 }).catch(() => {})
      const home = await texts()
      console.log(`[More] TC5432 Home has no More entry (profile picker); unverified banner=${await unverified.isExisting().catch(() => false)}; ${[...new Set(home)].slice(0, 12).join(' | ')}`)
      if (!(await unverified.isExisting().catch(() => false))) throw new Error('TC5432: Home has neither a More entry nor the Upload identity document banner')
      return 'unreachable'
    }
    if (browser.isIOS) {
      // A new account first shows the "More menu moved here" tip over Home; close it so More can open.
      const tipClose = $('-ios predicate string:type == "XCUIElementTypeButton" AND name == "xmark"')
      if (await $('~TipView').isExisting().catch(() => false) || await tipClose.isExisting().catch(() => false)) {
        if (await tipClose.isExisting().catch(() => false)) await tipClose.click().catch(() => {})
        else await $('~PopoverDismissRegion').click().catch(() => {})
        await browser.pause(1500)
      }
      await this.openItemIOS('Invite a friend')
    } else await this.openItem('Invite a friend')
    await browser.pause(3000)
    const shown = await texts()
    const button = browser.isIOS
      ? $('-ios predicate string:(type == "XCUIElementTypeButton" AND label ==[c] "Invite friends") OR (type == "XCUIElementTypeStaticText" AND label ==[c] "Invite friends")')
      : $('//*[@text="Invite friends" or @text="Invite Friends" or @content-desc="Invite friends"]/ancestor-or-self::*[@clickable="true" or @enabled="false"][1]')
    if (!(await button.isExisting().catch(() => false))) throw new Error(`TC5432: Invite a friend has no Invite friends button: ${[...new Set(shown)].slice(0, 15).join(' | ')}`)
    let enabled = String(await button.getAttribute('enabled').catch(() => 'true')) === 'true'
    if (browser.isIOS && enabled) {
      // The label can be a StaticText inside the button; read the button that holds it.
      const holder = $('-ios predicate string:type == "XCUIElementTypeButton" AND (label ==[c] "Invite friends" OR name ==[c] "Invite friends")')
      if (await holder.isExisting().catch(() => false)) enabled = String(await holder.getAttribute('enabled').catch(() => 'true')) === 'true'
    }
    await button.click().catch(() => {})
    await browser.pause(3000)
    const share = browser.isIOS
      ? await $('-ios predicate string:type == "XCUIElementTypeOther" AND name == "ActivityListView" OR (type == "XCUIElementTypeButton" AND label IN {"Copy", "Close"})').isExisting().catch(() => false)
      : !(String(await browser.getCurrentPackage().catch(() => '')).includes('moneybase')) || await $('//*[contains(@resource-id,"chooser") or contains(@resource-id,"resolver") or @text="Share"]').isExisting().catch(() => false)
    console.log(`[More] TC5432 Invite friends enabled=${enabled}; tap opened a share sheet=${share}; ${[...new Set(shown)].slice(0, 14).join(' | ')}`)
    if (share) {
      if (browser.isIOS) await $('-ios predicate string:type == "XCUIElementTypeButton" AND label IN {"Close", "Cancel"}').click().catch(() => {})
      else await browser.back().catch(() => {})
      await browser.pause(1500)
    }
    if (enabled || share) throw new Error(`TC5432: Invite friends is active for a user without an advocate code (enabled=${enabled}, share sheet=${share})`)
    return 'disabled'
  }

  /** TC2992: Explore Moneybase Club Benefits opens the tier carousel on the account's tier. */
  async verifyClubBenefitsCarousel(currentTier: string) {
    if (browser.isIOS) {
      await this.openItemIOS('Moneybase Club')
      await $('//XCUIElementTypeNavigationBar[@name="Moneybase Club"]').waitForExist({ timeout: 15000, timeoutMsg: 'Moneybase Club did not open (iOS)' })
      const explore = $('//XCUIElementTypeStaticText[@name="Explore Moneybase Club Benefits"] | //XCUIElementTypeButton[@name="Explore Moneybase Club Benefits"]')
      await explore.waitForExist({ timeout: 10000, timeoutMsg: 'TC2992: Explore Moneybase Club Benefits is missing' })
      await this.tap(explore)
      await $('//XCUIElementTypeNavigationBar[@name="Moneybase Club Benefits"]').waitForExist({ timeout: 15000, timeoutMsg: 'TC2992: Explore did not open the tier carousel' })
      for (const tier of ['Starter', 'Select', 'Premier', 'Elite']) {
        await $(`//XCUIElementTypeButton[@name="${tier}"]`).waitForExist({ timeout: 10000, timeoutMsg: `TC2992: the tier picker has no "${tier}"` })
      }
      // The current tier's button is the selected one (traits "Selected", value "1").
      const selected = $(`//XCUIElementTypeButton[@name="${currentTier}" and (@value="1" or contains(@traits,"Selected"))]`)
      await selected.waitForExist({ timeout: 5000, timeoutMsg: `TC2992: the carousel should open on the current tier ${currentTier}` })
      await this.tap($('//XCUIElementTypeNavigationBar[@name="Moneybase Club Benefits"]//XCUIElementTypeButton[@name="Moneybase Club"]')).catch(() => {})
      await browser.pause(800)
      await this.backToMoreIOS()
      return
    }
    await this.openItem('Moneybase Club')
    await this.id('tierDetails_screen').waitForDisplayed({ timeout: 15000, timeoutMsg: 'Moneybase Club did not open' })
    const explore = this.id('tierDetails_button_exploreClubBenefits')
    await explore.waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC2992: Explore Moneybase Club Benefits is missing' })
    await this.tap(explore)
    await explore.waitForDisplayed({ reverse: true, timeout: 15000, timeoutMsg: 'TC2992: Explore did not open the tier carousel' })
    for (const tier of ['Starter', 'Select', 'Premier', 'Elite']) {
      await this.text(tier).waitForExist({ timeout: 10000, timeoutMsg: `TC2992: the tier picker has no "${tier}"` })
    }
    await $(`//*[@text="${currentTier}" and @selected="true"] | //*[@selected="true"]//*[@text="${currentTier}"]`).waitForExist({
      timeout: 5000, timeoutMsg: `TC2992: the carousel should open on the current tier ${currentTier}`,
    })
    await this.backToMore()
  }

  /** Android: More > Settings, waited for by its Theme row. */
  async openSettingsAndroid() {
    await this.openItem('Settings')
    await this.text('Theme').waitForDisplayed({ timeout: 15000, timeoutMsg: 'Settings did not open (Android)' })
  }

  /** TC2971 (Android counterpart): Settings shows the fingerprint sign-in row on a fingerprint device. */
  async verifyFingerprintRow() {
    await this.openItem('Settings')
    await this.text('Theme').waitForDisplayed({ timeout: 15000, timeoutMsg: 'Settings did not open' })
    await this.text('Sign in with Fingerprint').waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC2971: no "Sign in with Fingerprint" row on a fingerprint device' })
    if (await $('//*[contains(@text,"Face ID")]').isExisting().catch(() => false)) {
      throw new Error('TC2971: Face ID row should not show on an Android fingerprint device')
    }
    await this.backToMore()
  }

  /**
   * TC3064 (Android counterpart): a retail account is offered the referral flow; Invite a Friend opens the
   * referral screen with the reward terms and the Invite Friends action. Nothing is sent.
   */
  async verifyReferAFriendFlow() {
    if (browser.isIOS) {
      await this.openItemIOS('Invite a friend')
      await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label CONTAINS[c] "for each friend you invite"').waitForExist({ timeout: 15000, timeoutMsg: 'TC3064: the referral screen did not open' })
      await $('-ios predicate string:type IN {"XCUIElementTypeStaticText", "XCUIElementTypeButton"} AND label ==[c] "Invite friends"').waitForExist({ timeout: 10000, timeoutMsg: 'TC3064: the referral screen has no Invite Friends action' })
      await this.backToMoreIOS()
      return
    }
    await this.openItem('Invite a Friend')
    await $('//*[contains(@text,"for each friend you invite")]').waitForDisplayed({ timeout: 15000, timeoutMsg: 'TC3064: the referral screen did not open' })
    await this.text('Invite Friends').waitForDisplayed({ timeout: 10000, timeoutMsg: 'TC3064: the referral screen has no Invite Friends action' })
    await this.backToMore()
  }

  /**
   * Lead TC5433 / TC5434: the Refer a Friend screen shows the campaign end date ("Ends on Dec 31", not in the past)
   * and the invited friends with their referral progress and status. Read-only; Invite is never tapped.
   */
  async verifyReferralCampaignAndFriends() {
    if (browser.isIOS) await this.openItemIOS('Invite a friend')
    else await this.openItem('Invite a Friend')
    const heading = browser.isIOS
      ? $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label CONTAINS[c] "for each friend you invite"')
      : $('//*[contains(@text,"for each friend you invite")]')
    await heading.waitForExist({ timeout: 15000, timeoutMsg: 'Refer a Friend did not open' })
    await browser.pause(1500)
    const read = async () => {
      const src = String(await browser.getPageSource())
      return browser.isIOS
        ? [...src.matchAll(/<XCUIElementTypeStaticText [^>]*?label="([^"]*)"/g)].map((m) => m[1])
        : [...src.matchAll(/ text="([^"]+)"/g)].map((m) => m[1])
    }
    let texts = await read()
    const ends = texts.find((t) => /^Ends on [A-Z][a-z]{2} \d{1,2}$/.test(t)) || ''
    const now = new Date()
    const endDate = ends ? new Date(`${ends.replace('Ends on ', '')} ${now.getFullYear()}`) : null
    if (browser.isIOS) await browser.execute('mobile: swipe', { direction: 'up' }).catch(() => {})
    else await browser.execute('mobile: scrollGesture', { left: 100, top: 900, width: 800, height: 900, direction: 'down', percent: 0.9 }).catch(() => {})
    await browser.pause(1000)
    texts = [...texts, ...(await read())]
    const statuses = texts.filter((t) => /^(In progress|Completed|Expired)$/i.test(t))
    const progressHeader = texts.some((t) => /referral progress/i.test(t))
    console.log(`[Refer] campaign "${ends}", friends progress header ${progressHeader}, statuses ${statuses.length} (${[...new Set(statuses)].join('/')})`)
    if (!ends || !endDate || isNaN(endDate.getTime())) throw new Error(`TC5433: the campaign end date is not shown as "Ends on <Mon d>" (got "${ends}")`)
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    if (endDate < today) throw new Error(`TC5433: the campaign end date ${ends} is already in the past`)
    if (!progressHeader || statuses.length === 0) throw new Error('TC5434: the invited friends and their referral status are not listed')
    if (browser.isIOS) await this.backToMoreIOS()
    else await this.backToMore()
  }

  /** Lead TC5437: Refer a Friend ("Invite a friend") is not offered in More on a business account. */
  async verifyNoReferAFriendRow() {
    await this.openMore()
    if (browser.isIOS) {
      await browser.waitUntil(() => this.isRowShownIOS('Documents'), { timeout: 10000, interval: 500, timeoutMsg: 'More menu rows did not load (iOS)' })
    } else {
      await this.text('Documents').waitForDisplayed({ timeout: 10000, timeoutMsg: 'More menu rows did not load' })
    }
    const shown = browser.isIOS
      ? (await this.isRowShownIOS('Invite a friend')) || (await this.isRowShownIOS('Invite a Friend'))
      : await $('//*[@text="Invite a Friend" or @text="Invite a friend" or @text="Refer a Friend"]').isDisplayed().catch(() => false)
    if (shown) throw new Error('TC5437: Refer a Friend should be hidden on a business account')
    await this.closeMore()
  }

  /** Lead TC5425: My Price Plan is not offered in More on a business account. */
  async verifyNoMyPricePlanRow() {
    await this.openMore()
    if (browser.isIOS) {
      await browser.waitUntil(() => this.isRowShownIOS('Documents'), { timeout: 10000, interval: 500, timeoutMsg: 'More menu rows did not load (iOS)' })
    } else {
      await this.text('Documents').waitForDisplayed({ timeout: 10000, timeoutMsg: 'More menu rows did not load' })
    }
    const shown = browser.isIOS
      ? (await this.isRowShownIOS('My Price Plan')) || (await this.isRowShownIOS('My price plan'))
      : await $('//*[@text="My Price Plan" or starts-with(@text,"My Price Plan ") or @text="My price plan"]').isDisplayed().catch(() => false)
    if (shown) throw new Error('TC5425: My Price Plan should be hidden on a business account')
    await this.closeMore()
  }

  /**
   * Lead TC5431: Invite friends opens the system share sheet with the referral link. The sheet is closed again;
   * nothing is shared.
   */
  async verifyInviteShareSheet() {
    if (browser.isIOS) {
      await this.openItemIOS('Invite a friend')
      const invite = $('-ios predicate string:type IN {"XCUIElementTypeStaticText", "XCUIElementTypeButton"} AND label ==[c] "Invite friends"')
      await invite.waitForExist({ timeout: 15000, timeoutMsg: 'TC5431: the referral screen has no Invite friends action (iOS)' })
      await this.tap(invite)
      const sheet = $('-ios predicate string:name == "ActivityListView" OR name == "UIActivityContentView" OR (type == "XCUIElementTypeButton" AND label IN {"Copy", "Close"})')
      await sheet.waitForExist({ timeout: 15000, timeoutMsg: 'TC5431: Invite friends did not open the share sheet (iOS)' })
      const src = String(await browser.getPageSource())
      const link = (src.match(/https?:\/\/[^"<\s]+/) || [''])[0]
      console.log(`[Refer] share sheet open (iOS), link: ${link || '-'}`)
      if (!link) throw new Error('TC5431: the share sheet does not carry the referral link (iOS)')
      const close = $('-ios predicate string:type == "XCUIElementTypeButton" AND label IN {"Close", "close", "Cancel"}')
      if (await close.isExisting().catch(() => false)) await this.tap(close)
      await sheet.waitForExist({ reverse: true, timeout: 10000 }).catch(() => {})
      await this.backToMoreIOS()
      return
    }
    await this.openItem('Invite a Friend')
    const invite = this.text('Invite Friends')
    await invite.waitForDisplayed({ timeout: 15000, timeoutMsg: 'TC5431: the referral screen has no Invite Friends action (Android)' })
    await this.tap(invite)
    const sheet = $('//*[contains(@resource-id,"intentresolver") or contains(@resource-id,"android:id/resolver") or contains(@resource-id,"chooser") or @text="Share"]')
    await sheet.waitForExist({ timeout: 15000, timeoutMsg: 'TC5431: Invite Friends did not open the share sheet (Android)' })
    const src = String(await browser.getPageSource())
    const link = (src.match(/https?:\/\/[^"<\s]+/) || [''])[0]
    console.log(`[Refer] share sheet open (Android), link: ${link || '-'}`)
    if (!link) throw new Error('TC5431: the share sheet does not carry the referral link (Android)')
    await browser.back()
    await sheet.waitForExist({ reverse: true, timeout: 10000 }).catch(() => {})
    await this.backToMore()
  }

  /**
   * TC2960 (Android counterpart): Approvals and Beneficiaries are business-only More rows. `business` says
   * which account is current; the rows must show on a business account and be absent on an individual one.
   */
  async verifyBusinessOnlyRows(business: boolean) {
    await this.openMore()
    if (browser.isIOS) {
      await browser.waitUntil(() => this.isRowShownIOS('Documents'), { timeout: 10000, interval: 500, timeoutMsg: 'More menu rows did not load (iOS)' })
    } else {
      await this.text('Documents').waitForDisplayed({ timeout: 10000, timeoutMsg: 'More menu rows did not load' })
    }
    for (const row of ['Approvals', 'Beneficiaries']) {
      const shown = browser.isIOS ? await this.isRowShownIOS(row) : await this.text(row).isDisplayed().catch(() => false)
      if (shown !== business) {
        throw new Error(`TC2960: the "${row}" row should be ${business ? 'shown on a business' : 'hidden on an individual'} account`)
      }
    }
    await this.closeMore()
  }

  /** Initials avatars (two capital letters) shown in the More header. */
  private async headerInitials() {
    if (browser.isIOS) {
      // iOS More header: initials avatars sit above the first row (Moneybase Club); the new build renders them as
      // an image named with the initials (Home shows Image "AA"), older builds as a two-capital text.
      const clubY = Number(await $('//XCUIElementTypeStaticText[@name="Moneybase Club"]').getLocation('y').catch(() => 400))
      const out: string[] = []
      for (const el of await $$('//XCUIElementTypeStaticText | //XCUIElementTypeImage')) {
        const t = String((await el.getAttribute('label').catch(() => '')) || (await el.getAttribute('name').catch(() => '')) || '')
        if (/^[A-Z]{2}$/.test(t) && Number(await el.getLocation('y').catch(() => 9999)) < clubY) out.push(t)
      }
      return out
    }
    const texts = await $$('//*[contains(@resource-id,"more_screen")]//android.widget.TextView').map((el) => el.getText().catch(() => ''))
    return texts.filter((t) => /^[A-Z]{2}$/.test(t))
  }

  /**
   * TC2875/TC2876 (Android counterpart): the More header of a joint account lists every holder, with an
   * initials avatar each and their names joined with "&"; an individual account shows one holder only.
   */
  async verifyJointHolders(joint: boolean, minHolders = 2) {
    await this.openMore()
    if (browser.isIOS) {
      await browser.waitUntil(() => this.isRowShownIOS('Documents'), { timeout: 10000, interval: 500, timeoutMsg: 'More menu rows did not load (iOS)' })
    } else {
      await this.text('Documents').waitForDisplayed({ timeout: 10000, timeoutMsg: 'More menu rows did not load' })
    }
    // The new iOS build shows the holder name(s) in the More title bar ("Las Vegas", or "Las & Harry" for a joint
    // account) next to a profile photo, with no initials avatars; count holders from that name on iOS.
    const holderNameIOS = browser.isIOS
      ? String(await $('//XCUIElementTypeNavigationBar[@name="More"]//XCUIElementTypeStaticText[@name!="More"]').getAttribute('label').catch(() => '') || '')
      : ''
    // A joint account adds a holders row ("Las & Harry") with an initials image per holder ("HK", "LV").
    const initialsImagesIOS = browser.isIOS
      ? (await $$('//XCUIElementTypeImage[string-length(@name)=2]').map((el) => el.getAttribute('name').catch(() => '')))
        .map(String).filter((n) => /^[A-Z]{2}$/.test(n))
      : []
    const initials = browser.isIOS
      ? (initialsImagesIOS.length ? initialsImagesIOS : holderNameIOS.split(' & ').map((n) => n.trim()).filter(Boolean))
      : await this.headerInitials()
    const names = browser.isIOS
      ? $('//XCUIElementTypeStaticText[contains(@label," & ")]')
      : $('//*[contains(@resource-id,"more_screen")]//android.widget.TextView[contains(@text," & ")]')
    const namesShown = await names.isDisplayed().catch(() => false)
    if (joint) {
      if (initials.length < minHolders) throw new Error(`TC2876: a joint account should show ${minHolders}+ holder avatars, got [${initials.join(', ')}]`)
      if (!namesShown) throw new Error('TC2876: a joint account should show the holder names joined with "&"')
      console.log(`[More] joint holders: ${await names.getAttribute(browser.isIOS ? 'label' : 'text').catch(() => '')} [${initials.join(', ')}]`)
      // TC2878: with two holders everything fits, so there is no show-more toggle or "+N" avatar.
      const more = browser.isIOS
        ? $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label CONTAINS[c] "show more" OR label CONTAINS[c] "more names" OR label MATCHES "^[+][0-9]+$")')
        : $('//*[contains(@resource-id,"more_screen")]//*[contains(translate(@text,"SHOWMRE","showmre"),"show more") or contains(translate(@content-desc,"SHOWMRE","showmre"),"show more") or starts-with(@text,"+") or contains(@text,"more names")]')
      if (await more.isExisting().catch(() => false)) throw new Error(`TC2878: two holders should not show a "more" indicator, found "${await more.getAttribute(browser.isIOS ? 'label' : 'text').catch(() => '')}"`)
    } else {
      if (initials.length !== 1) throw new Error(`TC2875: an individual account should show one holder avatar, got [${initials.join(', ')}]`)
      if (namesShown) throw new Error('TC2875: an individual account should not list joint holder names')
    }
    await this.closeMore()
  }

  /**
   * TC2866: Call Us hands off to the phone dialer. The app is reopened afterwards; it may ask for the
   * passcode again, so this check runs last.
   */
  async verifyCallUsOpensDialer() {
    await this.openItem('Support')
    await this.text('Call Us').waitForDisplayed({ timeout: 15000, timeoutMsg: 'Support sheet has no Call Us' })
    await this.tap(this.text('Call Us'))
    let pkg = ''
    await browser.waitUntil(async () => {
      pkg = await browser.getCurrentPackage()
      return pkg !== 'com.moneybase.qa'
    }, { timeout: 15000, interval: 500, timeoutMsg: 'TC2866: Call Us did not leave the app for the dialer' })
    if (!/dialer|phone|telecom|contacts/i.test(pkg)) throw new Error(`TC2866: Call Us opened ${pkg}, not a phone dialer`)
    console.log(`[More] Call Us opened ${pkg}`)
    await browser.activateApp('com.moneybase.qa')
    await browser.pause(2000)
  }
}

export default new MoreMenuPage()
