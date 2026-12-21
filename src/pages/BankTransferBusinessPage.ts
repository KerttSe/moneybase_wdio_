import BasePage from './BasePage'
import { $, browser } from '@wdio/globals'

class BankTransferBusinessPage extends BasePage {
  private get homeRootAndroid() {
    return $('android=new UiSelector().resourceId("home_screen")')
  }

  private get userAvatarBtnAndroid() {
    return $('android=new UiSelector().resourceId("home_button_userAvatar")')
  }

  private get businessAccountLabelAndroid() {
    return $('android=new UiSelector().textContains("Business")')
  }

  private get alertTitleAndroid() {
    return $('id=com.moneybase.qa:id/alertTitle')
  }

  private get alertBtn3Android() {
    return $('android=new UiSelector().resourceId("android:id/button3")')
  }

  private async dismissBlockingAlertAndroid(timeoutMs = 5000) {
    if (!browser.isAndroid) return

    await browser.switchContext('NATIVE_APP').catch(() => {})

    const appeared = await this.alertTitleAndroid.waitForDisplayed({ timeout: timeoutMs }).catch(() => false)
    if (!appeared) return

    await this.alertBtn3Android.waitForDisplayed({ timeout: 7000 })
    await this.tap(this.alertBtn3Android)
    await this.alertTitleAndroid.waitForDisplayed({ reverse: true, timeout: 10000 }).catch(() => {})
  }

  private get businessAccountItemAndroid() {
    return $('android=new UiSelector().textContains("Business")')
  }

  private get businessAccountItemAndroidByDesc() {
    return $('android=new UiSelector().descriptionContains("Business")')
  }

  private async ensureBusinessAccountAndroid(timeoutMs = 15000) {
    if (!browser.isAndroid) return

    if (await this.businessAccountLabelAndroid.isDisplayed().catch(() => false)) return

    // 2.28: the avatar opens More, where the account picker lives; the shared switch handles that layout.
    if (await $('//*[contains(@resource-id,"home_button_userAvatar")]').isExisting().catch(() => false)) {
      await this.switchAndroidAccountByCode(undefined, 'Business')
      await this.dismissBlockingAlertAndroid(5000)
      return
    }

    await this.userAvatarBtnAndroid.waitForDisplayed({ timeout: timeoutMs })
    await this.tap(this.userAvatarBtnAndroid)

    await browser.waitUntil(async () => {
      return (
        await this.businessAccountItemAndroid.isDisplayed().catch(() => false) ||
        await this.businessAccountItemAndroidByDesc.isDisplayed().catch(() => false)
      )
    }, { timeout: 10000, interval: 400, timeoutMsg: 'Account switcher did not open' })

    if (await this.businessAccountItemAndroid.isDisplayed().catch(() => false)) {
      await this.tap(this.businessAccountItemAndroid)
    } else {
      await this.businessAccountItemAndroidByDesc.waitForDisplayed({ timeout: 7000 })
      await this.tap(this.businessAccountItemAndroidByDesc)
    }

    await this.dismissBlockingAlertAndroid(5000)
    await this.businessAccountLabelAndroid.waitForDisplayed({ timeout: 20000 })
    await browser.pause(300)
  }

  private get profilePickerUserNameLabelIOS() {
    return $('~profilePicker_label_userName')
  }

  private get profilePickerBusinessItemIOS() {
    return $('~Business')
  }

  private async ensureBusinessAccountIOS() {
    if (!browser.isIOS) return

    await this.profilePickerUserNameLabelIOS.waitForDisplayed({ timeout: 15000 })
    await this.tap(this.profilePickerUserNameLabelIOS)

    await this.profilePickerBusinessItemIOS.waitForDisplayed({ timeout: 15000 })
    await this.tap(this.profilePickerBusinessItemIOS)

    await this.profilePickerBusinessItemIOS.waitForDisplayed({ reverse: true, timeout: 15000 }).catch(() => {})
    await browser.pause(300)
  }

  private get payTabAndroid() {
    // 2.28 draws the bottom bar in Compose with navigation_button_* ids; older builds use the third icon view.
    return $('(//*[contains(@resource-id,"navigation_button_pay")] | //*[@resource-id="com.moneybase.qa:id/navigation_bar_item_icon_view"][3])[1]')
  }

  async verifyUnavailableBusinessPayAndroid() {
    // 2.28: "More menu has been moved" / "Device Not Synced" can stay over Home after login; clear them first.
    // The tip is its own popup window that hides home_screen while open, and it can come back after the switch.
    await browser.waitUntil(async () => {
      await this.dismissAndroidMoreMenuTooltipIfShown()
      await this.dismissKnownAndroidBlockingPopups(2)
      return this.homeRootAndroid.isDisplayed().catch(() => false)
    }, { timeout: 60000, interval: 1500, timeoutMsg: 'Home did not appear after login (business Pay check)' })
    await this.ensureBusinessAccountAndroid()
    await this.dismissAndroidMoreMenuTooltipIfShown()
    await this.payTabAndroid.waitForDisplayed({ timeout: 20000 })
    await this.tap(this.payTabAndroid)

    const comingSoon = $('//*[@text="Coming soon" or @content-desc="Coming soon" or @text="Coming Soon"]')
    await comingSoon.waitForDisplayed({ timeout: 15000, timeoutMsg: 'Expected Coming soon for unavailable Business Pay' })
    const payScreen = $('//*[contains(@resource-id,"pay_screen")]')
    if (await payScreen.isDisplayed()) throw new Error('Business Pay opened despite the Coming soon alert')
  }

  async openPayFromHomeEnsuringBusiness() {
    await browser.switchContext('NATIVE_APP').catch(() => {})

    if (browser.isAndroid) {
      await this.homeRootAndroid.waitForDisplayed({ timeout: 60000 })
      await this.ensureBusinessAccountAndroid()

      await browser.waitUntil(async () => {
        return await this.payTabAndroid.isDisplayed().catch(() => false)
      }, { timeout: 20000, interval: 500, timeoutMsg: 'Pay tab is not visible' })

      await this.tap(this.payTabAndroid)
      await $('//*[contains(@resource-id,"pay_screen")]').waitForDisplayed({
        timeout: 15000,
        timeoutMsg: "Expected the Pay screen after switching to the Business account",
      })
      return
    }

    if (browser.isIOS) {
      await this.ensureBusinessAccountIOS()
    }
  }
}

export default new BankTransferBusinessPage()
