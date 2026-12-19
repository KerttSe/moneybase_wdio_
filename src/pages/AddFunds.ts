import BasePage from './BasePage'
import HomeScreenPage from './HomeScreenPage'
import { $, browser } from '@wdio/globals'
import { AUTH } from '../data/credentials'
import { waitForControlEnabled } from '../helpers/controlState.helper'

export default class AddFundsPage extends BasePage {
  private byAndroidResId(id: string) {
    return $(`(//*[@resource-id="com.moneybase.qa:id/${id}"] | //*[@resource-id="${id}"] | //*[contains(@resource-id,"${id}")] | //*[@content-desc="${id}"])[1]`)
  }

  /* =========================
   * ANDROID: HOME / ACCOUNT
   * ========================= */

  private get userAvatarBtnAndroid() {
    return this.byAndroidResId('home_button_userAvatar')
  }

  private get businessAccountLabelAndroid() {
    return $('//*[contains(@text,"Business") or contains(@content-desc,"Business")]')
  }

  private get singleAccountItemAndroid() {
    return $('(//*[@content-desc="Single"] | //*[@text="Single"])[1]')
  }

  private get singleAccountItemAndroidByText() {
    return $('//*[@text="Single" or @content-desc="Single"]')
  }

  private get homeRootAndroid() {
    return this.byAndroidResId('home_screen')
  }

  private get supportSheetTitleAndroid() {
    return $('//*[@text="Support" or @content-desc="Support"]')
  }

  /* =========================
   * ANDROID: blocking AlertDialog
   * ========================= */

  private async dismissBlockingAlertAndroid(timeoutMs = 10000) {
    await this.dismissKnownAndroidBlockingPopups(4).catch(() => false)
    await this.dismissCommonAndroidAlert(timeoutMs).catch(() => false)
  }

  private async dismissSupportSheetAndroid(timeoutMs = 7000) {
    if (!browser.isAndroid) return false

    const currentActivity = await browser.getCurrentActivity().catch(() => '')
    const isFreshchatActivity = /freshchat|CategoryListActivity|ConversationActivity/i.test(currentActivity)
    const supportShown = await this.supportSheetTitleAndroid.isDisplayed().catch(() => false)
    if (isFreshchatActivity || supportShown) {
      await browser.back().catch(() => {})
      await browser.pause(400)
      await browser.waitUntil(
        async () => {
          const activity = await browser.getCurrentActivity().catch(() => '')
          return !/freshchat|CategoryListActivity|ConversationActivity/i.test(activity)
        },
        { timeout: timeoutMs, interval: 300 }
      ).catch(() => {})
      return true
    }

    return false
  }
  /* =========================
   * OPEN ADD FUNDS FROM HOME
   * ========================= */

  get openBtn() {
    if (browser.isAndroid) return this.byAndroidResId('home_button_addFunds')
    return $('-ios predicate string:name == "Add Funds" OR name == "plus"')
  }

  private get addFundsScreenIOS() {
    return $('-ios predicate string:name == "addFunds_item_card" OR name == "addFunds_item_autoTopup" OR name == "addFunds_item_bankTransfer"')
  }

  /* =========================
   * TOP UP TILE (Card)
   * ========================= */

  get cardTile() {
    if (browser.isAndroid) return this.byAndroidResId('addFunds_card_cardTopUp')
    return $('~Card')
  }

  private get applePayProposalCloseBtnIOS() {
    return $('~applePayProposal_button_close')
  }

  private async dismissApplePayProposalIOS() {
    if (!browser.isIOS) return
    const shown = await this.applePayProposalCloseBtnIOS.waitForExist({ timeout: 5000 }).catch(() => false)
    if (!shown) return
    await this.applePayProposalCloseBtnIOS.click().catch(() => {})
    await this.applePayProposalCloseBtnIOS.waitForExist({ reverse: true, timeout: 5000 }).catch(() => {})
    await browser.pause(500)
  }

  /* =========================
   * CARD DEPOSIT SCREEN ANCHOR (iOS only)
   * ========================= */

  get cardDepositNavTitle() {
    return $('~Card Deposit')
  }

  /* =========================
   * AMOUNT INPUT
   * ========================= */

  get amountInput() {
    if (browser.isAndroid) {
      return $('(//*[@resource-id="cardDeposit_input_amount"] | //*[@resource-id="com.moneybase.qa:id/cardDeposit_input_amount"] | //*[contains(@resource-id,"depositAmountText")])[1]')
    }
    return $('~cardDeposit_textInput_')
  }

  /* =========================
   * CONTINUE BUTTON
   * ========================= */

  get continueBtn() {
    if (browser.isAndroid) {
      // [1], not [last()]: the last match is the inner "Continue" text, which always reports enabled.
      return $('(//*[@resource-id="cardDeposit_button_continue"] | //*[@resource-id="com.moneybase.qa:id/cardDeposit_button_continue"] | //*[contains(@resource-id,"cardTopUp_button_continue")] | //*[@text="Continue" or @content-desc="Continue"])[1]')
    }
    return $('~Continue')
  }

  /* =========================
   * iOS: PAY / RESULT
   * ========================= */

  // opens card dropdown — second XCUIElementTypeImage inside Shift4 payment form container
private get openCardListIOS() {
  return $(`-ios class chain:**/XCUIElementTypeOther[\`name == "Shift4 Payment Page"\`]/XCUIElementTypeImage[2]`)
}

// 
private get cardIOS() {
  const last4 = AUTH.cardLastFour ?? '0036'
  return $(`~.... ${last4}`)
}

// pay processing
private get payProcessingBtnIOS() {
  return $('~Pay Processing')
}


  /* =========================
   * PUBLIC FLOW
   * ========================= */

  async openFromHome() {
    if (browser.isAndroid) {
      await this.ensureAndroidIndividualHomeReady(15000)
      await this.dismissSupportSheetAndroid().catch(() => false)
    }

    if (browser.isIOS) {
      await this.dismissIOSAlerts()
      await HomeScreenPage.waitForHomeLoaded()
      await HomeScreenPage.ensureIndividualAccount()
      await HomeScreenPage.waitForHomeLoaded()
      await this.dismissIOSAlerts()
    }

    if (browser.isIOS) {
      await this.openBtn.waitForExist({ timeout: 20000 })
      await browser.waitUntil(
        async () => {
          await this.openBtn.click().catch(() => {})
          return this.addFundsScreenIOS.isExisting().catch(() => false)
        },
        { timeout: 20000, interval: 1500 }
      )
    } else {
      await this.openBtn.waitForDisplayed({ timeout: 15000 }).catch(async () => {
        await browser.waitUntil(
          async () => {
            await this.dismissBlockingAlertAndroid().catch(() => {})
            await this.dismissSupportSheetAndroid().catch(() => false)
            return await this.openBtn.isDisplayed().catch(() => false)
          },
          {
            timeout: 25000,
            interval: 700,
            timeoutMsg: 'Add Funds button not visible on Home after blocker cleanup',
          }
        )
      })
      await this.tap(this.openBtn)
    }
  }

  async goToTopUp() {
    if (browser.isIOS) {
      await this.dismissApplePayProposalIOS().catch(() => {})
      await this.cardTile.waitForExist({ timeout: 15000 })
    } else {
      await this.cardTile.waitForDisplayed({ timeout: 15000 })
    }
    await this.tap(this.cardTile)

    if (browser.isIOS) {
      await this.cardDepositNavTitle.waitForExist({ timeout: 15000 })
    }
  }

  async enterAmount(amount: number | string) {
    if (browser.isIOS) {
      await this.amountInput.waitForExist({ timeout: 15000 })
    } else {
      await this.amountInput.waitForDisplayed({ timeout: 15000 })
    }
    await this.tap(this.amountInput)
    const text = String(amount)
    const deleteKey = $('-ios predicate string:type == "XCUIElementTypeKey" AND (name ==[c] "delete" OR label ==[c] "delete")')
    if (browser.isIOS && await deleteKey.waitForExist({ timeout: 3000 }).then(() => true).catch(() => false)) {
      // New iOS build: setValue drops the decimal separator ("9.99" became "999 €" and Continue opened a EUR 999
      // payment). Erase and type with the number-pad keys, as in the SEPA amount fix.
      const shown = async () => String(await this.amountInput.getAttribute('value').catch(() => '') || '').replace(/[^\d]/g, '')
      for (let i = 0; i < 12 && await shown(); i++) await deleteKey.click().catch(() => {})
      for (const ch of text) {
        const key = ch === '.' || ch === ','
          ? $('-ios predicate string:type == "XCUIElementTypeKey" AND name IN {".", ","}')
          : $(`//XCUIElementTypeKey[@name="${ch}"]`)
        await key.click()
        await browser.pause(150)
      }
      let typed = String(await this.amountInput.getAttribute('value').catch(() => '') || '')
      const enteredNumber = Number(typed.replace(/[^\d.,]/g, '').replace(',', '.'))
      const separatorWasDropped = enteredNumber !== Number(text)
        && enteredNumber === Number(text.replace('.', ''))
      if (text.includes('.') && separatorWasDropped) {
        // The iOS card top-up field ignores the decimal key (whole euros only): "9.99" became "€999".
        // Keep the case's intent (an amount below the EUR 10 minimum) with the whole-euro part.
        const whole = text.split('.')[0]
        console.warn(`[AddFunds] iOS card top-up ignores decimals; using ${whole} instead of ${text}`)
        for (let i = 0; i < 12 && await shown(); i++) await deleteKey.click().catch(() => {})
        for (const ch of whole) {
          await $(`//XCUIElementTypeKey[@name="${ch}"]`).click()
          await browser.pause(150)
        }
        typed = String(await this.amountInput.getAttribute('value').catch(() => '') || '')
        if (Number(typed.replace(/\D/g, '')) !== Number(whole)) {
          throw new Error(`Card top-up amount field shows "${typed}" after typing ${whole}`)
        }
        return
      }
      const typedNumber = Number(typed.replace(/[^\d.,]/g, '').replace(',', '.'))
      if (typedNumber !== Number(text)) {
        throw new Error(`Card top-up amount field shows "${typed}" after typing ${text}`)
      }
      return
    }
    await this.amountInput.clearValue().catch(() => {})
    await this.amountInput.setValue(text)
    if (browser.isIOS && String(amount).includes('.')) {
      // A device with a comma decimal separator drops the dot ("9.99" becomes "999"); retype with a comma.
      const digits = (await this.amountInput.getAttribute('value').catch(() => '') || '').replace(/[^\d.,]/g, '')
      if (!/[.,]/.test(digits)) {
        await this.amountInput.clearValue().catch(() => {})
        await this.amountInput.setValue(String(amount).replace('.', ','))
      }
    }
    if (browser.isAndroid) {
      await browser.hideKeyboard().catch(() => {})
      await browser.pause(300)
    }
  }

  /**
   * Lead TC5759 (iOS 2.26): on Card Deposit the "New Balance" and "Fee" lines follow the typed amount: typing 10 and
   * then 25 raises New Balance by 15, and a Fee line is shown. Continue is never tapped; the screen is left with Back.
   */
  async verifyCardDepositBalanceAndFeeIOS() {
    // One TextView carries both: value "New Balance: €101,026.12 | Fee: €0.00".
    const line = $('-ios predicate string:(type == "XCUIElementTypeTextView" OR type == "XCUIElementTypeStaticText") AND (value BEGINSWITH "New Balance" OR label BEGINSWITH "New Balance")')
    const read = async () => String(await line.getAttribute('value').catch(() => '') || await line.getAttribute('label').catch(() => '') || '')
    const balanceOf = (text: string) => Number((text.match(/New Balance:\s*[^0-9]*([\d.,]+)/) || [])[1]?.replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.') ?? NaN)
    await this.enterAmount(10)
    await line.waitForExist({ timeout: 15000, timeoutMsg: 'TC5759: Card Deposit shows no New Balance after typing an amount (iOS)' })
    const first = await read()
    await this.enterAmount(25)
    await browser.waitUntil(async () => (await read()) !== first, { timeout: 10000, interval: 500 }).catch(() => {})
    const second = await read()
    console.log(`[AddFunds] TC5759 iOS: 10 -> "${first.trim()}", 25 -> "${second.trim()}"`)
    if (!/Fee:/i.test(second)) throw new Error(`TC5759: Card Deposit shows no fee next to the new balance (iOS): ${second}`)
    const diff = Math.round((balanceOf(second) - balanceOf(first)) * 100) / 100
    if (diff !== 15) throw new Error(`TC5759: New Balance did not follow the amount (10 -> ${first}, 25 -> ${second}) (iOS)`)
    const back = $('-ios predicate string:type == "XCUIElementTypeButton" AND (label IN {"Add Funds", "Back", "Home"} OR name == "BackButton")')
    if (await back.isExisting().catch(() => false)) await back.click().catch(() => {})
  }

  /**
   * Lead TC6021 (iOS 2.26, device region de_DE): amounts follow the device region format and stay correct. On Card
   * Deposit (whole euros) the amount field and the "New Balance | Fee" line use the German format (1.050 €,
   * 102.065,12 €, 0,00 €), and New Balance rises by exactly 15 from a typed 10 to a typed 25. Continue is never
   * tapped; the screen is left with Back.
   */
  async verifyRegionAmountFormatIOS() {
    const line = $('-ios predicate string:(type == "XCUIElementTypeTextView" OR type == "XCUIElementTypeStaticText") AND (value BEGINSWITH "New Balance" OR label BEGINSWITH "New Balance")')
    const read = async () => String(await line.getAttribute('value').catch(() => '') || await line.getAttribute('label').catch(() => '') || '').replace(/\u00a0/g, ' ')
    const german = /^\d{1,3}(\.\d{3})*,\d{2} €$/
    const parts = (text: string) => ({
      balance: ((text.match(/New Balance:\s*([^|]+)/) || [])[1] || '').trim(),
      fee: ((text.match(/Fee:\s*(.+)$/) || [])[1] || '').trim(),
    })
    const deNumber = (raw: string) => Number(raw.replace(/[^\d,]/g, '').replace(',', '.'))
    await this.enterAmount(10)
    await line.waitForExist({ timeout: 15000, timeoutMsg: 'TC6021: Card Deposit shows no New Balance after typing an amount (iOS)' })
    const first = await read()
    await this.enterAmount(25)
    await browser.waitUntil(async () => (await read()) !== first, { timeout: 10000, interval: 500 }).catch(() => {})
    const second = await read()
    const field = String(await this.amountInput.getAttribute('value').catch(() => '')).replace(/\u00a0/g, ' ')
    console.log(`[AddFunds] TC6021 iOS de_DE: field "${field}", 10 -> "${first.trim()}", 25 -> "${second.trim()}"`)
    const a = parts(first); const b = parts(second)
    for (const [what, value] of [['New Balance', b.balance], ['Fee', b.fee]] as const) {
      if (!german.test(value)) throw new Error(`TC6021: ${what} "${value}" does not follow the German region format (iOS)`)
    }
    if (!/^25 €$/.test(field.trim())) throw new Error(`TC6021: the amount field shows "${field}" for 25, not in the German format (iOS)`)
    const diff = Math.round((deNumber(b.balance) - deNumber(a.balance)) * 100) / 100
    if (diff !== 15) throw new Error(`TC6021: New Balance did not follow the amount (10 -> ${a.balance}, 25 -> ${b.balance}) (iOS)`)
    const back = $('-ios predicate string:type == "XCUIElementTypeButton" AND (label IN {"Add Funds", "Back", "Home"} OR name == "BackButton")')
    if (await back.isExisting().catch(() => false)) await back.click().catch(() => {})
    return { field, first, second }
  }

  /**
   * Lead TC6095 (Android 2.28, device region de_DE): amounts stay correct with a decimal-comma region. On Card Deposit a
   * typed 10 and then 25 move "New Balance" up by exactly 15, the field shows 25, and the fee reads as zero. Continue is
   * never tapped; the screen is left with Back.
   */
  async verifyDecimalCommaRegionAmountsAndroid() {
    const lineText = async () => (await this.textsAndroid()).find((t) => /new balance/i.test(t)) || ''
    // "New Balance: €101065.12 | Fee: € 0.00" in English format, or "101.065,12 €" in German format.
    const num = (raw: string) => {
      const v = raw.replace(/[^\d.,]/g, '')
      if (/,\d{2}$/.test(v)) return Number(v.replace(/\./g, '').replace(',', '.'))
      return Number(v.replace(/,/g, ''))
    }
    const parts = (text: string) => ({
      balance: ((text.match(/New Balance:?\s*([^|]+)/i) || [])[1] || '').trim(),
      fee: ((text.match(/Fee:?\s*(.+)$/i) || [])[1] || '').trim(),
    })
    await this.enterAmount(10)
    await browser.hideKeyboard().catch(() => {})
    await browser.waitUntil(async () => (await lineText()) !== '', { timeout: 15000, interval: 500, timeoutMsg: 'TC6095: Card Deposit shows no New Balance after typing an amount (Android)' })
    const first = await lineText()
    await this.enterAmount(25)
    await browser.hideKeyboard().catch(() => {})
    await browser.waitUntil(async () => (await lineText()) !== first, { timeout: 10000, interval: 500 }).catch(() => {})
    const second = await lineText()
    const field = String(await this.amountInput.getText().catch(() => ''))
    console.log(`[AddFunds] TC6095 Android de_DE: field "${field}", 10 -> "${first}", 25 -> "${second}"`)
    const a = parts(first); const b = parts(second)
    if (field.replace(/[^\d]/g, '') !== '25') throw new Error(`TC6095: the amount field shows "${field}" for 25 (Android)`)
    const diff = Math.round((num(b.balance) - num(a.balance)) * 100) / 100
    if (!Number.isFinite(diff) || diff !== 15) throw new Error(`TC6095: New Balance did not follow the amount (10 -> ${a.balance}, 25 -> ${b.balance}) (Android)`)
    if (b.fee && num(b.fee) !== 0) throw new Error(`TC6095: the fee reads "${b.fee}" (Android)`)
    await browser.back().catch(() => {})
    return { field, first, second }
  }

  async verifyContinueEnabled(enabled: boolean) {
    await this.amountInput.waitForExist({ timeout: 10000 })
    if (browser.isIOS && !enabled && await this.continueBtn.isEnabled().catch(() => false)) {
      // App 2.26 (SwiftUI) reports Continue as enabled when it is blocked; a tap must keep the Card Deposit screen.
      await this.continueBtn.click()
      await browser.pause(3000)
      if (!await this.amountInput.isExisting().catch(() => false)) {
        throw new Error('Card top-up Continue must be disabled: tapping it left the Card Deposit screen')
      }
      return
    }
    await waitForControlEnabled(this.continueBtn, enabled, 'Card top-up Continue')
  }

  // Android 2.27.0 replaces an amount below the minimum with EUR 10, and Continue stays usable.
  async verifyAmountRaisedToMinimum() {
    await browser.waitUntil(async () => {
      const shown = (await this.amountInput.getText().catch(() => '')).replace(/[^\d.,]/g, '').replace(',', '.')
      return Number(shown) === 10
    }, { timeout: 10000, interval: 500, timeoutMsg: 'Expected the top-up amount to be raised to the EUR 10 minimum' })
    await this.verifyContinueEnabled(true)
  }

  async verifyMinimumTopUpError() {
    const lowerText = 'translate(@text,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz")'
    const lowerDescription = 'translate(@content-desc,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz")'
    const message = browser.isIOS
      // New iOS build: a TextView "€10.00 is required to continue. Please try again." (no word "minimum").
      ? $('-ios predicate string:type IN {"XCUIElementTypeStaticText", "XCUIElementTypeTextView"} AND (label CONTAINS[c] "minimum" OR label CONTAINS[c] "min." OR label CONTAINS[c] "required to continue")')
      : $(`//*[contains(${lowerText},"minimum") or contains(${lowerDescription},"minimum") or contains(${lowerText},"min.")]`)
    await message.waitForDisplayed({ timeout: 10000 })
    const text = browser.isIOS
      ? String((await message.getAttribute('label').catch(() => '')) || (await message.getAttribute('value').catch(() => '')))
      : (await message.getText()) || (await message.getAttribute('content-desc'))
    if (!/(?:^|[^\d])10[.,]00(?:[^\d]|$)/.test(text)) {
      throw new Error('Minimum top-up error must include the formatted 10.00 limit')
    }
  }

  /* =========================
   * ANDROID: PAY PROCESSING / OTP
   * ========================= */

  private get payProcessingBtnAndroid() {
    return $('//*[@text="Pay Processing" or @content-desc="Pay Processing"]')
  }

  private get otpInputAndroid() {
    return $('(//*[@resource-id="otp"] | //*[contains(@resource-id,"otp")])[1]')
  }

  private get sendOtpBtnAndroid() {
    return $('(//*[@resource-id="sendOtp"] | //*[contains(@resource-id,"sendOtp")])[1]')
  }

  private async tapPayProcessingAndroid() {
    await browser.waitUntil(
      async () => {
        const shown = await this.payProcessingBtnAndroid.isDisplayed().catch(() => false)
        const exists = await this.payProcessingBtnAndroid.isExisting().catch(() => false)
        if (shown || exists) return true

        const source = await browser.getPageSource().catch(() => '')
        return source.includes('Pay Processing')
      },
      {
        timeout: 45000,
        interval: 500,
        timeoutMsg: 'Pay Processing control did not appear after Continue',
      }
    )

    const enabled = await this.payProcessingBtnAndroid.isEnabled().catch(() => true)
    if (!enabled) {
      await this.payProcessingBtnAndroid.waitForEnabled({ timeout: 15000 }).catch(() => {})
    }

    await this.payProcessingBtnAndroid.click().catch(async () => {
      const location = await this.payProcessingBtnAndroid.getLocation().catch(() => null)
      const size = await this.payProcessingBtnAndroid.getSize().catch(() => null)
      if (location && size) {
        await browser.execute('mobile: clickGesture', {
          x: Math.round(location.x + size.width / 2),
          y: Math.round(location.y + size.height / 2),
        }).catch(() => {})
      }
    })
  }

  private get depositSuccessTextAndroid() {
    return $('//*[contains(@text,"You deposited") or contains(@content-desc,"You deposited")]')
  }

  private get depositErrorTextAndroid() {
    return $('//*[contains(@text,"Something went wrong") or contains(@content-desc,"Something went wrong")]')
  }

  private get depositApprovedIOS() {
  return $(
    `-ios class chain:**/XCUIElementTypeStaticText[\`name BEGINSWITH "Deposit by Card"\`][1]`
  )
}

private get cardPickerBtnAndroid() {
  return $('(//*[contains(@text,"•••") or contains(@content-desc,"•••")] | (//android.widget.TextView)[5])[1]')
}

private get cardAndroid() {
  const last4 = AUTH.cardLastFour ?? '0036'
  return $(`//*[contains(@text,"${last4}") or contains(@content-desc,"${last4}")]`)
}

private async smallScrollDownToDepositIOS() {
  const { width, height } = await browser.getWindowRect()
  const x = Math.round(width * 0.5)
  const startY = Math.round(height * 0.8)
  const endY = Math.round(height * 0.4)

  await browser.performActions([
    {
      type: 'pointer',
      id: 'finger1',
      parameters: { pointerType: 'touch' },
      actions: [
        { type: 'pointerMove', duration: 0, x, y: startY },
        { type: 'pointerDown', button: 0 },
        { type: 'pause', duration: 150 },
        { type: 'pointerMove', duration: 500, x, y: endY },
        { type: 'pointerUp', button: 0 },
      ],
    },
  ])
  await browser.releaseActions().catch(() => {})
  await browser.pause(1000)
}

async selectCardAndroid() {
  const payReady = await this.payProcessingBtnAndroid.isDisplayed().catch(() => false)
    && await this.payProcessingBtnAndroid.isEnabled().catch(() => false)
  if (payReady) return

  await this.cardPickerBtnAndroid.waitForDisplayed({ timeout: 15000 })
  await this.tap(this.cardPickerBtnAndroid)

  const configuredCardShown = await this.cardAndroid.waitForDisplayed({ timeout: 5000 }).catch(() => false)
  if (configuredCardShown) {
    await this.tap(this.cardAndroid)
  } else {
    const firstSavedCard = $('//*[contains(@text,".... ") or contains(@text,"•••• ")][1]')
    await firstSavedCard.waitForDisplayed({ timeout: 10000 })
    await this.tap(firstSavedCard)
  }

  // невелика пауза щоб UI встиг 
  await browser.pause(300)
}

  /* =========================
   * CONTINUE -> 3DS / PAY FLOW 
   * ========================= */

  async continueTo3DS() {
    await this.continueBtn.waitForEnabled({ timeout: 20000 })
    await this.tap(this.continueBtn)

    /* ---------- ANDROID ---------- */
if (browser.isAndroid) {
  // The payment form preselects the available saved card.
  await this.tapPayProcessingAndroid()

  // 2) waiter for 0036 pay procesing btn 
  const otpAppeared = await browser
    .waitUntil(
      async () => await this.otpInputAndroid.isDisplayed().catch(() => false),
      { timeout: 8000, interval: 300 }
    )
    .then(() => true)
    .catch(() => false)

  if (otpAppeared) {
    await this.tap(this.otpInputAndroid)
    await this.otpInputAndroid.clearValue().catch(() => {})
    await this.otpInputAndroid.setValue('0101')

    // blur keyboard by tapping random place (top center)
    const { width } = await browser.getWindowRect()
    await browser.performActions([
      {
        type: 'pointer',
        id: 'finger1',
        parameters: { pointerType: 'touch' },
        actions: [
          { type: 'pointerMove', duration: 0, x: Math.floor(width / 2), y: 10 },
          { type: 'pointerDown', button: 0 },
          { type: 'pause', duration: 80 },
          { type: 'pointerUp', button: 0 },
        ],
      },
    ])
    await browser.releaseActions().catch(() => {})
    await browser.pause(300)
    await browser.pressKeyCode(66).catch(() => {})

    // click Send OTP best-effort 
    let clickedSendOtp = false
    await browser
      .waitUntil(
        async () => {
          if (clickedSendOtp) return true
          if (await this.depositSuccessTextAndroid.isDisplayed().catch(() => false)) return true

          const send = $('(//*[@resource-id="sendOtp"] | //*[contains(@resource-id,"sendOtp")])[1]')
          if (!(await send.isDisplayed().catch(() => false))) return false
          if (!(await send.isEnabled().catch(() => false))) return false

          await send.click().catch(() => {})
          clickedSendOtp = true
          return true
        },
        { timeout: 15000, interval: 250 }
      )
      .catch(() => {})
  }

  // 3) result (for OTP &  no-OTP)
  await browser.waitUntil(
    async () =>
      (await this.depositSuccessTextAndroid.isDisplayed().catch(() => false)) ||
      (await this.depositErrorTextAndroid.isDisplayed().catch(() => false)),
    { timeout: 60000, interval: 500 }
  )

  if (await this.depositErrorTextAndroid.isDisplayed().catch(() => false)) {
    throw new Error('Deposit failed: Looks like Something went wrong')
  }

  return
}


  
    /* ---------- iOS ---------- */
if (browser.isIOS) {
  // Lorenzo build: card is pre-selected, dropdown arrow (XCUIElementTypeImage[2]) no longer exists.
  // Only open the card list and pick a card when the dropdown arrow is present.
  const hasDropdown = await this.openCardListIOS.waitForExist({ timeout: 5000 }).catch(() => false)
  if (hasDropdown) {
    await this.tap(this.openCardListIOS)
    await this.cardIOS.waitForExist({ timeout: 20000 })
    await this.tap(this.cardIOS)
  }

  // 3) pay processing
  await this.payProcessingBtnIOS.waitForExist({ timeout: 30000 })
  await this.payProcessingBtnIOS.waitForEnabled({ timeout: 30000 })
  await this.tap(this.payProcessingBtnIOS)

  // Wait for home screen to be visible (payment processing completes and navigates back)
  const homeRoot = $('~home_screen_view')
  await homeRoot.waitForExist({ timeout: 30000 })

  // Scroll on home page to ensure 'Deposit by Card' anchor is visible (gesture-based, same pattern as FXExchangePage)
  await this.smallScrollDownToDepositIOS()

  await this.depositApprovedIOS.waitForExist({ timeout: 60000 })
  return
}

  }

  /* =========================
   * ANDROID: ensure Single
   * ========================= */

  private async ensureSingleAccountAndroid() {
    await this.ensureAndroidIndividualHomeReady(15000)
  }

  /* =========================
   * Lead TC5760 / TC5790 (iOS 2.26): Card Deposit currency picker and Auto Top-Up shortcut. Nothing is paid.
   * ========================= */

  private async cardDepositCurrencyIOS() {
    const src = String(await browser.getPageSource().catch(() => ''))
    const labels = [...src.matchAll(/<XCUIElementTypeStaticText [^>]*?label="([A-Z]{3})"/g)].map((m) => m[1])
    const field = String(await this.amountInput.getAttribute('value').catch(() => '') ?? '')
    return { code: labels[0] ?? '', field }
  }

  /**
   * Lead TC5761 (iOS 2.26): Card Deposit of 11 -> Continue opens the Shift4 payment page; closing it without paying
   * returns to the app with no "Deposit by Card" result. "Pay Processing" is never tapped, so nothing is charged.
   */
  async verifyCancelCardPaymentPageIOS() {
    await this.openFromHome()
    await this.goToTopUp()
    await this.enterAmount(11)
    await this.continueBtn.waitForEnabled({ timeout: 20000, timeoutMsg: 'TC5761: Card Deposit Continue stayed disabled for 11 (iOS)' })
    await this.tap(this.continueBtn)
    const page = $('-ios predicate string:name == "Shift4 Payment Page"')
    await page.waitForExist({ timeout: 40000, timeoutMsg: 'TC5761: Continue did not open the Shift4 payment page (iOS)' })
    await browser.pause(2000)
    const src = String(await browser.getPageSource().catch(() => ''))
    const buttons = [...src.matchAll(/<XCUIElementTypeButton [^>]*?name="([^"]{1,50})"/g)].map((m) => m[1])
    console.log(`[AddFunds] TC5761 iOS payment page buttons: ${[...new Set(buttons)].join(' | ')}`)
    // iOS 2.26: the page's only way out is the nav-bar back button titled "Card Deposit".
    const close = $('-ios predicate string:type == "XCUIElementTypeButton" AND (name IN {"Card Deposit", "Close", "close", "Cancel", "BackButton", "modal_button_close", "xmark"} OR label IN {"Card Deposit", "Close", "Cancel", "Back"}) AND NOT (name == "Pay Processing")')
    let how = ''
    if (await close.isExisting().catch(() => false)) {
      how = String(await close.getAttribute('name').catch(() => '') || 'close')
      await close.click()
    } else {
      how = 'swipe down'
      const { width, height } = await browser.getWindowRect()
      await browser.execute('mobile: dragFromToForDuration', { duration: 0.3, fromX: width / 2, fromY: Math.round(height * 0.12), toX: width / 2, toY: Math.round(height * 0.85) })
    }
    await page.waitForExist({ reverse: true, timeout: 15000, timeoutMsg: `TC5761: the payment page stayed open after ${how} (iOS)` })
    await browser.pause(3000)
    const approved = await this.depositApprovedIOS.isExisting().catch(() => false)
    const back = (await this.amountInput.isExisting().catch(() => false)) || (await this.addFundsScreenIOS.isExisting().catch(() => false)) || (await $('~home_screen_view').isExisting().catch(() => false))
    const after = [...String(await browser.getPageSource().catch(() => '')).matchAll(/<XCUIElementTypeStaticText [^>]*?label="([^"]{2,80})"/g)].map((m) => m[1])
    console.log(`[AddFunds] TC5761 iOS closed by ${how}: back in the app=${back}, deposit result=${approved}; ${[...new Set(after)].slice(0, 12).join(' | ')}`)
    if (approved || after.some((l) => /successful|approved|declined|failed/i.test(l))) throw new Error('TC5761: closing the payment page showed a deposit result (iOS)')
    if (!back) throw new Error('TC5761: closing the payment page did not return to Card Deposit, Add Funds or Home (iOS)')
  }

  /** Android 2.28: visible texts (text and content-desc) for a log line. */
  private async textsAndroid() {
    const src = String(await browser.getPageSource().catch(() => ''))
    return [...new Set([...src.matchAll(/(?:text|content-desc)="([^"]{1,80})"/g)].map((m) => m[1].replace(/\d{8,}/g, '#')))]
  }

  /** Android 2.28: Back until Home shows again. */
  async leaveCardDepositToHomeAndroid() {
    for (let i = 0; i < 4; i += 1) {
      if (await this.homeRootAndroid.isDisplayed().catch(() => false)) return
      await browser.back().catch(() => {})
      await browser.pause(1200)
    }
  }

  /** Lead TC5760 (Android 2.28): Card Deposit starts in EUR; choosing US Dollar in "Select currency" switches it to USD. */
  async verifyCardDepositCurrencyPickerAndroid() {
    await this.amountInput.waitForExist({ timeout: 15000, timeoutMsg: 'Card Deposit has no amount field (Android)' })
    const code = async () => (await this.textsAndroid()).filter((t) => /^(EUR|USD|GBP)$/.test(t))
    const symbol = async () => (await this.textsAndroid()).filter((t) => /^[€$£]|[€$£]$/.test(t.trim())).join(' ')
    const before = { code: await code(), symbol: await symbol() }
    const picker = $('(//*[contains(@resource-id,"cardDeposit_button_currencyPicker")] | //*[@content-desc="cardDeposit_button_currencyPicker"] | //*[@text="EUR"]/ancestor::*[@clickable="true"][1])[1]')
    if (!(await picker.waitForExist({ timeout: 10000 }).then(() => true).catch(() => false))) {
      console.log(`[AddFunds] TC5760 Android Card Deposit: ${(await this.textsAndroid()).slice(0, 30).join(' | ')}`)
      throw new Error('TC5760: Card Deposit has no currency picker (Android)')
    }
    await this.tap(picker)
    const sheet = $('//*[@text="Select currency" or @content-desc="Select currency"]')
    await sheet.waitForExist({ timeout: 10000, timeoutMsg: 'TC5760: "Select currency" did not open (Android)' })
    const options = (await this.textsAndroid()).filter((t) => /^(Euro|US Dollar|British Pound|Pound Sterling|EUR|USD|GBP)$/.test(t))
    await this.tap($('//*[@text="US Dollar" or @content-desc="US Dollar"]'))
    await sheet.waitForExist({ reverse: true, timeout: 10000 }).catch(() => {})
    let after = { code: [] as string[], symbol: '' }
    await browser.waitUntil(async () => { after = { code: await code(), symbol: await symbol() }; return after.code.includes('USD') }, { timeout: 10000, interval: 700 }).catch(() => {})
    console.log(`[AddFunds] TC5760 Android picker lists ${options.join(', ')}; before ${before.code.join('/')} "${before.symbol}", after US Dollar ${after.code.join('/')} "${after.symbol}"`)
    if (!before.code.includes('EUR')) throw new Error(`TC5760: Card Deposit should start in EUR, shows ${before.code.join('/') || 'no code'} (Android)`)
    if (!after.code.includes('USD')) throw new Error(`TC5760: after choosing US Dollar the deposit currency is ${after.code.join('/') || 'not shown'} (Android)`)
  }

  /**
   * Lead TC5759 / TC5613 (Android 2.28): while an amount is typed on Card Deposit the screen shows the new balance and
   * the top-up fee, and a fee information link opens the fee details. Continue is never tapped; nothing is paid.
   */
  async verifyCardDepositBalanceAndFeeAndroid(opts: { balanceAndFee: boolean; feeLink: boolean }) {
    await this.amountInput.waitForDisplayed({ timeout: 15000, timeoutMsg: 'Card Deposit has no amount field (Android)' })
    const before = await this.textsAndroid()
    await this.enterAmount(50)
    await browser.hideKeyboard().catch(() => {})
    await browser.pause(2500)
    const after = await this.textsAndroid()
    const added = after.filter((t) => !before.includes(t))
    const balance = after.find((t) => /new balance|balance after|balance:/i.test(t)) || ''
    const fee = after.find((t) => /\bfee\b/i.test(t)) || ''
    console.log(`[AddFunds] TC5759 Android after typing 50: balance="${balance}" fee="${fee}"; new texts [${added.join(' | ')}]; all ${after.slice(0, 30).join(' | ')}`)
    if (opts.balanceAndFee) {
      if (!balance) throw new Error('TC5759: Card Deposit shows no new balance while an amount is typed (Android)')
      if (!fee) throw new Error('TC5759: Card Deposit shows no fee while an amount is typed (Android)')
    }
    if (opts.feeLink) {
      const link = $('//*[(contains(@text,"fee") or contains(@text,"Fee") or contains(@content-desc,"fee") or contains(@content-desc,"Fee")) and (@clickable="true" or ../@clickable="true")]')
      if (!(await link.isExisting().catch(() => false))) throw new Error(`TC5613: Card Deposit has no fee information link (Android): ${after.slice(0, 20).join(' | ')}`)
      await this.tap(link)
      await browser.pause(2500)
      const info = await this.textsAndroid()
      const shown = info.filter((t) => !after.includes(t))
      console.log(`[AddFunds] TC5613 Android fee link opened: ${shown.slice(0, 20).join(' | ')}`)
      if (!shown.some((t) => /fee|%|€\s?\d|free/i.test(t))) throw new Error(`TC5613: the fee link opened no fee information (Android): ${shown.slice(0, 15).join(' | ')}`)
      await browser.back().catch(() => {})
    }
  }

  /** Lead TC5790 (Android 2.28): the Auto Top-Up (clock) button on Card Deposit opens Auto Top-Up. Nothing is saved. */
  async verifyCardDepositOpensAutoTopUpAndroid() {
    const button = $('(//*[contains(@resource-id,"cardDeposit_button_autoTopup")] | //*[@content-desc="cardDeposit_button_autoTopup"] | //*[contains(@content-desc,"Auto Top")])[1]')
    if (!(await button.waitForExist({ timeout: 15000 }).then(() => true).catch(() => false))) {
      console.log(`[AddFunds] TC5790 Android Card Deposit: ${(await this.textsAndroid()).slice(0, 30).join(' | ')}`)
      throw new Error('TC5790: Card Deposit has no Auto Top-Up button (Android)')
    }
    await this.tap(button)
    const autoTopUp = $('//*[contains(@text,"Auto Top") or contains(@content-desc,"Auto Top") or contains(@resource-id,"autoTopUp")]')
    const opened = await browser.waitUntil(async () => (await autoTopUp.isExisting().catch(() => false)) && !(await this.amountInput.isExisting().catch(() => false)), { timeout: 15000, interval: 700 }).then(() => true).catch(() => false)
    console.log(`[AddFunds] TC5790 Android after the Auto Top-Up button: opened=${opened}; ${(await this.textsAndroid()).slice(0, 20).join(' | ')}`)
    if (!opened) throw new Error('TC5790: the Auto Top-Up button on Card Deposit did not open Auto Top-Up (Android)')
  }

  /**
   * Lead TC5761 (Android 2.28): Card Deposit of 11 -> Continue opens the card payment page; closing it with Back without
   * paying returns to the app with no deposit result. "Pay Processing" is never tapped, so nothing is charged.
   */
  async verifyCancelCardPaymentPageAndroid() {
    await this.openFromHome()
    await this.goToTopUp()
    await this.enterAmount(11)
    await this.continueBtn.waitForEnabled({ timeout: 20000, timeoutMsg: 'TC5761: Card Deposit Continue stayed disabled for 11 (Android)' })
    await this.tap(this.continueBtn)
    const pageShown = async () => (await this.payProcessingBtnAndroid.isExisting().catch(() => false)) || String(await browser.getPageSource().catch(() => '')).includes('Pay Processing')
    await browser.waitUntil(pageShown, { timeout: 45000, interval: 700, timeoutMsg: 'TC5761: Continue did not open the card payment page (Android)' })
    await browser.pause(1500)
    let how = ''
    for (let i = 0; i < 3 && await pageShown(); i += 1) {
      const close = $('//*[@content-desc="Close" or @content-desc="Navigate up" or @content-desc="Back" or @text="Cancel" or @text="Close"]')
      if (await close.isExisting().catch(() => false)) { how = 'close button'; await close.click().catch(() => {}) } else { how = 'Back'; await browser.back().catch(() => {}) }
      await browser.pause(2000)
    }
    if (await pageShown()) throw new Error(`TC5761: the payment page stayed open after ${how} (Android)`)
    await browser.pause(2000)
    const after = await this.textsAndroid()
    const back = (await this.amountInput.isExisting().catch(() => false)) || (await this.cardTile.isExisting().catch(() => false)) || (await this.homeRootAndroid.isExisting().catch(() => false))
    console.log(`[AddFunds] TC5761 Android closed by ${how}: back in the app=${back}; ${after.slice(0, 15).join(' | ')}`)
    if (after.some((l) => /successful|approved|declined|deposit failed/i.test(l))) throw new Error('TC5761: closing the payment page showed a deposit result (Android)')
    if (!back) throw new Error('TC5761: closing the payment page did not return to Card Deposit, Add Funds or Home (Android)')
  }

  /** Back from Card Deposit to Home (nav-bar back to Add Funds, then its back to Home). */
  async leaveCardDepositToHomeIOS() {
    for (let i = 0; i < 4; i += 1) {
      if (await $('~home_screen_view').isDisplayed().catch(() => false)) return
      await $('(//XCUIElementTypeNavigationBar//XCUIElementTypeButton)[1]').click().catch(() => {})
      await browser.pause(1200)
    }
  }

  /** Lead TC5760 (iOS): Card Deposit starts in EUR; choosing US Dollar in "Select currency" switches the deposit to USD. */
  async verifyCardDepositCurrencyPickerIOS() {
    await this.amountInput.waitForExist({ timeout: 15000, timeoutMsg: 'Card Deposit has no amount field (iOS)' })
    const before = await this.cardDepositCurrencyIOS()
    if (before.code !== 'EUR' || !before.field.includes('€')) throw new Error(`TC5760: Card Deposit should start in EUR, shows ${before.code} "${before.field}" (iOS)`)
    await this.tap($('~cardDeposit_button_currencyPicker'))
    await $('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Select currency"')
      .waitForExist({ timeout: 10000, timeoutMsg: 'TC5760: "Select currency" did not open (iOS)' })
    const options = [...String(await browser.getPageSource()).matchAll(/<XCUIElementTypeStaticText [^>]*?label="([A-Z]{3})"/g)].map((m) => m[1])
    await this.tap($('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "US Dollar"'))
    await $('~currencySelection_button_close').waitForExist({ reverse: true, timeout: 10000 })
    let after = { code: '', field: '' }
    await browser.waitUntil(async () => { after = await this.cardDepositCurrencyIOS(); return after.code === 'USD' }, { timeout: 10000, interval: 700 }).catch(() => {})
    console.log(`[AddFunds] TC5760 iOS picker lists ${options.join(', ')}; before ${before.code} "${before.field}", after US Dollar ${after.code} "${after.field}"`)
    if (after.code !== 'USD') throw new Error(`TC5760: after choosing US Dollar the deposit currency is ${after.code || 'not shown'} (iOS)`)
    if (!after.field.includes('$')) throw new Error(`TC5760: after choosing US Dollar the amount shows "${after.field}", not dollars (iOS)`)
  }

  /** Lead TC5790 (iOS): the clock button on Card Deposit opens Auto Top-Up. Nothing is saved. */
  async verifyCardDepositOpensAutoTopUpIOS() {
    const button = $('~cardDeposit_button_autoTopup')
    await button.waitForExist({ timeout: 15000, timeoutMsg: 'TC5790: Card Deposit has no Auto Top-Up button (iOS)' })
    await this.tap(button)
    const autoTopUp = $('-ios predicate string:(type == "XCUIElementTypeNavigationBar" AND name CONTAINS[c] "Auto Top") OR (type == "XCUIElementTypeStaticText" AND label IN {"Auto Top-Up", "Auto Top-Ups", "Add New"}) OR name BEGINSWITH "autoTopup"')
    const opened = await autoTopUp.waitForExist({ timeout: 15000 }).then(() => true).catch(() => false)
    const labels = [...String(await browser.getPageSource().catch(() => '')).matchAll(/<XCUIElementTypeStaticText [^>]*?label="([^"]{1,60})"/g)].map((m) => m[1])
    console.log(`[AddFunds] TC5790 iOS after the Auto Top-Up button: ${labels.slice(0, 15).join(' | ')}`)
    if (!opened || labels.includes('Card Deposit')) throw new Error('TC5790: the Auto Top-Up button on Card Deposit did not open Auto Top-Up (iOS)')
  }
}
