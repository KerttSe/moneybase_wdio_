import { $, $$, browser } from '@wdio/globals'

const ANDROID_DIALOG = '//*[@resource-id="android:id/parentPanel" or contains(@resource-id,":id/parentPanel") or @class="android.app.Dialog"]'
const lower = (attribute: string) => `translate(${attribute},"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz")`

export function passcodeWarning() {
  return browser.isIOS
    ? $('-ios predicate string:type == "XCUIElementTypeAlert"')
    : $(ANDROID_DIALOG)
}

// One full selector per child: a chained `dialog.$()` binds to the dialog found when it was created,
// which is empty if the dialog had not appeared yet, so later waits fail with "Can't call $".
export function passcodeWarningAction(label: 'ok' | 'change it' | 'keep it') {
  return browser.isIOS
    ? $(`-ios class chain:**/XCUIElementTypeAlert/**/XCUIElementTypeButton[\`label ==[c] "${label}"\`]`)
    : $(`(${ANDROID_DIALOG})//*[${lower('@text')}="${label}"]`)
}

function passcodeWarningMessage(text: string) {
  return browser.isIOS
    ? $(`-ios class chain:**/XCUIElementTypeAlert/**/XCUIElementTypeStaticText[\`label CONTAINS[c] "${text}"\`]`)
    : $(`(${ANDROID_DIALOG})//*[contains(${lower('@text')},"${text}")]`)
}

/**
 * iOS 2.26: the too-easy alert is only up for about a second (one run found the alert but not its text, two runs
 * never saw it with element polling). The alert endpoints need no element lookup, so poll them tightly and read the
 * text and buttons in the same instant; if the app has already closed it, there is nothing left to tap.
 */
async function dismissTooEasyPasscodeWarningIOS() {
  let text = ''
  let labels: string[] | null = null
  await browser.waitUntil(async () => {
    text = String(await browser.getAlertText().catch(() => '') ?? '')
    if (!text) return false
    labels = await (browser.execute('mobile: alert', { action: 'getButtons' }) as Promise<string[]>).catch(() => null)
    // Text and buttons must come from the same alert; if it closed in between, wait for it to show again.
    return labels !== null
  }, { timeout: 15000, interval: 100, timeoutMsg: 'iOS too-easy passcode alert did not appear' })
  const buttons: string[] = labels ?? []
  console.log(`[passcodeWarning] iOS alert: "${text.replace(/\s+/g, ' ')}" buttons=${JSON.stringify(buttons)}`)
  if (!/too easy/i.test(text)) throw new Error(`Expected the too-easy passcode alert, got: ${text}`)
  if (buttons.length !== 1 || buttons[0].toLowerCase() !== 'ok') {
    throw new Error(`A too-easy passcode must expose only OK, got: ${buttons.join(', ') || 'no buttons'}`)
  }
  await browser.execute('mobile: alert', { action: 'accept', buttonLabel: buttons[0] }).catch(() => {})
  await passcodeWarning().waitForDisplayed({ reverse: true, timeout: 10000 })
}

export async function dismissTooEasyPasscodeWarning() {
  if (browser.isIOS) return dismissTooEasyPasscodeWarningIOS()
  const alert = passcodeWarning()
  await alert.waitForDisplayed({ timeout: 10000 })
  await passcodeWarningMessage('too easy').waitForDisplayed({ timeout: 10000 })

  const buttons = $$(`(${ANDROID_DIALOG})//android.widget.Button`)
  const labels = await buttons.map(button => button.getText())
  if (labels.length !== 1 || labels[0].toLowerCase() !== 'ok') {
    throw new Error(`A too-easy passcode must expose only OK, got: ${labels.join(', ') || 'no buttons'}`)
  }
  await passcodeWarningAction('ok').click()
  await alert.waitForDisplayed({ reverse: true, timeout: 10000 })
}
