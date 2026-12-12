import { $, browser } from '@wdio/globals'
import BasePage from './BasePage'

/**
 * Deep links and web links on Android 2.28 (lead matrix "Deep Links" rows). The QA build (com.moneybase.qa) declares
 * moneybase://, https://stglive.moneybase.com (/reports, /open3dsoob) and https://mbistg.onelink.me/GOYt.
 * Links are opened the way a tapped link is: a VIEW intent with no package, so Android picks the handler.
 */
class DeepLinkPage extends BasePage {
  private readonly pkg = 'com.moneybase.qa'

  private async openAsTappedLinkAndroid(url: string) {
    await browser.execute('mobile: startActivity', { action: 'android.intent.action.VIEW', uri: url })
    await browser.pause(5000)
    return {
      pkg: String(await browser.getCurrentPackage().catch(() => '')),
      activity: String(await browser.getCurrentActivity().catch(() => '')),
    }
  }

  /**
   * Lead TC6104 (Android 2.28): a Moneybase web link (the staging OneLink https://mbistg.onelink.me/GOYt) tapped from
   * outside the app opens the Moneybase app, not the browser. Starts from the Android home screen, signed out.
   * The stglive.moneybase.com web link is only logged: on staging it opens in Chrome (its App Link is not verified).
   */
  async verifyWebLinkOpensAppAndroid() {
    await $('//*[contains(@resource-id,"welcomeToMoneybase_screen")]').waitForDisplayed({ timeout: 40000, timeoutMsg: 'TEST_PRECONDITION: Welcome screen did not appear' })
    await browser.execute('mobile: pressKey', { keycode: 3 })
    await browser.pause(2000)
    const before = String(await browser.getCurrentPackage().catch(() => ''))
    if (before.includes('moneybase')) throw new Error(`TEST_PRECONDITION: the app is still in the foreground after Home (${before})`)
    const onelink = await this.openAsTappedLinkAndroid('https://mbistg.onelink.me/GOYt')
    console.log(`[TC6104] from ${before}: https://mbistg.onelink.me/GOYt -> ${onelink.pkg} ${onelink.activity}`)
    if (onelink.pkg !== this.pkg) throw new Error(`TC6104: the Moneybase web link opened ${onelink.pkg}, not the app`)
    await $('//*[contains(@resource-id,"welcomeToMoneybase_screen")]').waitForDisplayed({ timeout: 15000, timeoutMsg: 'TC6104: the app opened but did not show its screen (Welcome)' })
    await browser.execute('mobile: pressKey', { keycode: 3 })
    await browser.pause(2000)
    const stglive = await this.openAsTappedLinkAndroid('https://stglive.moneybase.com/reports')
    console.log(`[TC6104] https://stglive.moneybase.com/reports -> ${stglive.pkg} ${stglive.activity} (logged only)`)
    await browser.activateApp(this.pkg)
  }
}

export default new DeepLinkPage()
