import { $, $$, browser, driver } from '@wdio/globals'
import type { ChainablePromiseElement } from 'webdriverio'
import { readFileSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import BasePage from './BasePage'
import OtpHelper from '../helpers/otp.helper'
import { generateUniqueMalteseMobileNumber, saveOnboardedAccount } from '../helpers/phone.helper'
import { loginPage } from './LoginPage'
import { waitForControlEnabled } from '../helpers/controlState.helper'
import { dismissTooEasyPasscodeWarning, passcodeWarning, passcodeWarningAction } from '../helpers/passcodeWarning.helper'

type OnboardingData = {
  pin?: string
  firstName?: string
  lastName?: string
  addressLine1?: string
  addressLine2?: string
  city?: string
  postCode?: string
  country?: string
  company?: string
  occupation?: string
  previousEmployment?: string
  email?: string
}

type OnboardingAddress = Required<Pick<OnboardingData, 'addressLine1' | 'addressLine2' | 'city' | 'postCode' | 'country'>>

const randomOnboardingName = () => {
  const firstNames = ['Carlos', 'Daniel', 'Mark', 'Luke', 'David', 'James', 'Michael', 'Thomas']
  const lastNames = ['Camilleri', 'Vella', 'Borg', 'Spiteri', 'Zammit', 'Azzopardi', 'Grima', 'Farrugia']
  const firstName = firstNames[Math.floor(Math.random() * firstNames.length)]
  const lastName = lastNames[Math.floor(Math.random() * lastNames.length)]

  return {
    firstName,
    lastName,
  }
}

export default class OnboardingPage extends BasePage {
  private readonly androidAppPackage = process.env.BS_ANDROID_APP_PACKAGE || 'com.moneybase.qa'
  private readonly androidAppActivity =
    process.env.BS_ANDROID_APP_ACTIVITY || 'com.moneybase.views.activities.LoginActivity'
  private readonly isBrowserStack = process.env.BROWSERSTACK === 'true'
  private onboardingSomethingWentWrongRestarts = 0

  private byId(name: string) {
    if (browser.isIOS) return $(`~${name}`)

    return $(`(//*[@resource-id="com.moneybase.qa:id/${name}"] | //*[contains(@resource-id,"${name}")] | //*[@content-desc="${name}"])[1]`)
  }

  private get welcomeSkipBtn() {
    return this.byId('welcomeToMoneybase_button_skip')
  }

  private get welcomeSignInBtn() {
    return $('(//*[@resource-id="welcomeToMoneybase_button_signIn" or contains(@resource-id,"welcomeToMoneybase_button_signIn")] | //*[@text="Sign In" or @content-desc="Sign In"] | //android.widget.TextView[@text="Sign In"]/ancestor::*[@clickable="true"][1])[1]')
  }

  private get welcomeLogInBtn() {
    return $('(//*[@resource-id="welcomeToMoneybase_button_logIn" or contains(@resource-id,"welcomeToMoneybase_button_logIn")] | //*[@text="Log In" or @text="Login" or @content-desc="Log In" or @content-desc="Login"] | //android.widget.TextView[@text="Log In" or @text="Login"]/ancestor::*[@clickable="true"][1])[1]')
  }

  private get welcomeNextBtn() {
    return this.byId('welcomeToMoneybase_button_next')
  }

  private get welcomeGetStartedBtn() {
    return this.byId('welcomeToMoneybase_button_getStarted')
  }

  private get registerScreen() {
    return this.byId('register_screen')
  }

  private get mobileInput() {
    return this.byId('register_input_mobileNumber')
  }

  private get mobileContinueBtn() {
    return this.byId('register_button_continue')
  }

  private get countryCodeBtn() {
    return this.byId('register_button_countryCode')
  }

  private get countrySearchTap() {
    if (browser.isIOS) return this.byId('countrySelection_search_tap')
    return $('//*[@text="Search" or @content-desc="Search"]')
  }

  private get passcodeScreen() {
    return this.byId('loginNewMobile_screen')
  }

  private get otpContainer() {
    if (browser.isIOS) return $('-ios predicate string:name == "otp_input"')
    return this.byId('composeViewRegisterMobile')
  }

  private get otpPhoneText() {
    if (browser.isIOS) return $('-ios predicate string:label BEGINSWITH "+356" OR value BEGINSWITH "+356"')
    return this.byId('tvMobileVerificationPhoneNumber')
  }

  private get otpInput() {
    // The new iOS build hides the OTP_entry_* slots (visible=false) behind one visible OTP_input_field.
    if (browser.isIOS) return $('(//XCUIElementTypeTextField[@name="OTP_input_field"] | //XCUIElementTypeOther[@name="otp_input"]//XCUIElementTypeTextField[@visible="true"] | //XCUIElementTypeTextField[starts-with(@name, "OTP_entry_")])[1]')
    return this.byId('otp_input')
  }

  private get otpInputExact() {
    return $('//*[@resource-id="com.moneybase.qa:id/otp_input"]')
  }

  private get verificationSuccessScreen() {
    return this.byId('verificationSuccess_screen')
  }

  private get iosConversationsCloseBtn() {
    return $('//XCUIElementTypeNavigationBar[@name="Conversations"]//XCUIElementTypeButton[@name="Close" or @label="Close"]')
  }

  private get verificationSuccessTitle() {
    return this.text('Mobile successfully verified.')
  }

  private get verificationContinueBtn() {
    if (browser.isIOS) return $('-ios predicate string:name == "modal_button_primary"')
    return $('//*[@resource-id="verificationSuccess_button_continue" or @resource-id="com.moneybase.qa:id/verificationSuccess_button_continue"]')
  }

  private get onboardingNameScreen() {
    if (browser.isIOS) return this.text('Your personal details')
    return this.byId('onboardingName_screen')
  }

  private get onboardingNameNextBtn() {
    if (browser.isIOS) return $('-ios predicate string:type == "XCUIElementTypeButton" AND name == "personalDetails_button_next"')
    return this.byId('onboardingName_button_next')
  }

  private get onboardingFirstNameInput() {
    if (browser.isIOS) return $('(//XCUIElementTypeTextField)[1]')
    return this.byId('onboardingName_input_firstName')
  }

  private get onboardingLastNameInput() {
    if (browser.isIOS) return $('(//XCUIElementTypeTextField)[2]')
    return this.byId('onboardingName_input_lastName')
  }

  private get onboardingDetailsScreen() {
    if (browser.isIOS) return this.text('Last few personal details')
    return this.byId('onboardingDetails_screen')
  }

  private get onboardingDetailsNextBtn() {
    if (browser.isIOS) return this.byId('taxDetails_button_next')
    return this.byId('onboardingDetails_button_next')
  }

  private get onboardingTaxCountryBtn() {
    if (browser.isIOS) return this.byId('taxDetails_button_taxCountryPicker')
    return this.byId('onboardingDetails_button_taxCountry')
  }

  private get onboardingEmploymentStatusBtn() {
    if (browser.isIOS) return this.byId('taxDetails_button_employmentStatusPicker')
    return this.byId('onboardingDetails_button_employmentStatus')
  }

  private get onboardingPoliticallyPersonBtn() {
    if (browser.isIOS) return this.byId('taxDetails_button_pepPicker')
    return this.byId('onboardingDetails_button_politicallyPerson')
  }

  private get onboardingCompanyInput() {
    if (browser.isIOS) return this.byId('taxDetails_textInput_company')
    return this.byId('onboardingDetails_input_company')
  }

  private get onboardingOccupationInput() {
    if (browser.isIOS) return this.byId('taxDetails_textInput_occupation')
    return this.byId('onboardingDetails_input_occupation')
  }

  private get taxCountrySearchInput() {
    if (browser.isIOS) return this.visibleSearchInput
    return this.byId('taxCountrySelection_input_search')
  }

  private get employmentStatusSearchInput() {
    if (browser.isIOS) return this.visibleSearchInput
    return this.byId('employmentStatusSelection_input_search')
  }

  private get politicallyPersonSearchInput() {
    if (browser.isIOS) return this.visibleSearchInput
    return this.byId('politicallyPersonSelection_input_search')
  }

  private get onboardingAddressScreen() {
    if (browser.isIOS) return this.text('Your home address')
    return this.byId('onboardingAddress_screen')
  }

  private get onboardingAddressNextBtn() {
    if (browser.isIOS) return this.buttonByText('Next')
    return this.byId('onboardingAddress_button_next')
  }

  private get onboardingAddress1Input() {
    if (browser.isIOS) return this.byId('address_textInput_address1')
    return this.byId('onboardingAddress_input_address1')
  }

  private get onboardingAddress2Input() {
    if (browser.isIOS) return this.byId('address_textInput_address2')
    return this.byId('onboardingAddress_input_address2')
  }

  private get onboardingAddressCountryBtn() {
    if (browser.isIOS) return this.byId('address_button_countryPicker')
    return this.byId('onboardingAddress_button_country')
  }

  private get onboardingCityInput() {
    if (browser.isIOS) return this.byId('address_textInput_city')
    return this.byId('onboardingAddress_input_city')
  }

  private get onboardingPostcodeInput() {
    if (browser.isIOS) return this.byId('address_textInput_postCode')
    return this.byId('onboardingAddress_input_postcode')
  }

  private get addressCountrySearchInput() {
    if (browser.isIOS) return $('~genericPicker_textInput_search')
    return this.byId('onboardingAddressCountrySelection_input_search')
  }

  private get onboardingEmailScreen() {
    if (browser.isIOS) return this.text('Your primary email')
    return this.byId('onboardingEmail_screen')
  }

  private get onboardingEmailInput() {
    if (browser.isIOS) return $('(//XCUIElementTypeTextField)[1]')
    return this.byId('onboardingEmail_input_email')
  }

  private get onboardingEmailContinueBtn() {
    if (browser.isIOS) return $('-ios predicate string:name == "terms_button_next" OR (type == "XCUIElementTypeButton" AND label == "Next")')
    return this.byId('onboardingEmail_button_continue')
  }

  private get onboardingTermsBtn() {
    return this.byId('onboardingEmail_button_termsAndConditions')
  }

  private get onboardingCompleteScreen() {
    return this.byId('onboardingComplete_screen')
  }

  private get onboardingLetMeInBtn() {
    return this.byId('onboardingComplete_button_letMeIn')
  }

  private get onfidoTitle() {
    return this.byId('title')
  }

  private get onfidoCountryPicker() {
    return this.byId('countryPicker')
  }

  private get onfidoCountryName() {
    return this.byId('countryName')
  }

  private get onfidoDocumentList() {
    return this.byId('documentList')
  }

  private get onfidoCaptureButton() {
    return this.byId('captureButton')
  }

  private get onfidoCameraHint() {
    return this.byId('dummyAccessibility')
  }

  private get onfidoMotionIntroStartRecordingBtn() {
    return this.byId('motionIntroStartRecordingButton')
  }

  private get proofOfAddressRoot() {
    return $('//*[contains(@resource-id,"ProofOfAddress-root")]')
  }

  private get proofOfAddressWebView() {
    return this.byId('onfidoWebView')
  }

  private get visibleNativeInput() {
    return $('(//android.widget.EditText)[1]')
  }

  private get infoScreen() {
    return this.byId('info_screen')
  }

  private get infoHeader() {
    return this.byId('infoHeaderTextView')
  }

  private get infoContinueBtn() {
    return this.byId('info_button_continue')
  }

  private get infoScreenLegacy() {
    return this.byId('infoConstraintLayout')
  }

  private get infoContinueBtnLegacy() {
    return this.byId('infoContinueButton')
  }

  private get infoBackBtn() {
    return this.byId('info_button_back')
  }

  private get verificationRequiredBackBtn() {
    return $('//*[@resource-id="com.moneybase.qa:id/composeViewFragmentInfo"]//*[@content-desc="Back"]/ancestor::*[@clickable="true"][1]')
  }

  private get verificationRequiredBackIcon() {
    return $('//*[@resource-id="com.moneybase.qa:id/composeViewFragmentInfo"]//*[@content-desc="Back"]')
  }

  private get verificationRequiredBackByDesc() {
    return $('//*[@content-desc="Back" or @text="Back"]')
  }

  private get verificationRequiredBackById() {
    return $('//*[contains(@resource-id,"back")]')
  }

  private get verificationRequiredCloseBtnIOS() {
    return $('~modal_button_close')
  }

  private get verifyIdentityTitleIOS() {
    return $('~Verify your identity')
  }

  private get verifyIdentityPrimaryBtnIOS() {
    return $('~modal_button_primary')
  }

  private get uploadIdentityDocumentAnchor() {
    return $(
      '//*[contains(@text,"Upload identity") or contains(@content-desc,"Upload identity") or ' +
        'contains(@text,"Upload document") or contains(@content-desc,"Upload document") or ' +
        'contains(@text,"identity document") or contains(@content-desc,"identity document") or ' +
        'contains(@text,"Verify your identity") or contains(@content-desc,"Verify your identity") or ' +
        'contains(@text,"Verification is required") or contains(@content-desc,"Verification is required")]'
    )
  }

  private get homeRoot() {
    if (browser.isIOS) return $('~home_screen_view')
    return this.byId('home_screen')
  }

  private get tryAgainBtn() {
    return $('//*[@text="Try again" or @content-desc="Try again"]')
  }

  private get somethingWentWrongTitle() {
    return $('(//*[@resource-id="com.moneybase.qa:id/alertTitle" and (@text="Something went wrong" or @content-desc="Something went wrong")] | //*[@text="Something went wrong" or @content-desc="Something went wrong"])[1]')
  }

  private get postVerificationContinueBtn() {
    return this.byId('verificationSuccess_button_continue')
  }

  private get verificationRequiredTitle() {
    return this.text('Verification is required')
  }

  private keypadDigit(digit: string) {
    return this.byId(`keypad_text_${digit}`)
  }

  private text(text: string) {
    if (browser.isIOS) return $(`~${text}`)
    return $(`//*[@text="${text}" or @content-desc="${text}"]`)
  }

  private textContains(text: string) {
    if (browser.isIOS) return $(`-ios predicate string:name CONTAINS "${text}" OR label CONTAINS "${text}" OR value CONTAINS "${text}"`)
    return $(`//*[contains(@text,"${text}") or contains(@content-desc,"${text}")]`)
  }

  private textMatches(pattern: string) {
    if (browser.isIOS) return $(`-ios predicate string:name MATCHES "${pattern}" OR label MATCHES "${pattern}" OR value MATCHES "${pattern}"`)
    const lower = pattern.replace(/^\(\?i\)\.\*/, '').replace(/\.\*$/, '').toLowerCase()
    return $(`//*[contains(translate(@text,'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),"${lower}") or contains(translate(@content-desc,'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),"${lower}")]`)
  }

  private contentDesc(label: string) {
    return $(`~${label}`)
  }

  private contentDescMatches(pattern: string) {
    if (browser.isIOS) return $(`-ios predicate string:name MATCHES "${pattern}" OR label MATCHES "${pattern}"`)
    const lower = pattern.replace(/^\(\?i\)\.\*/, '').replace(/\.\*$/, '').toLowerCase()
    return $(`//*[contains(translate(@content-desc,'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),"${lower}") or contains(translate(@text,'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),"${lower}")]`)
  }

  private contentDescContains(text: string) {
    if (browser.isIOS) return $(`-ios predicate string:name CONTAINS "${text}" OR label CONTAINS "${text}"`)
    return $(`//*[contains(@content-desc,"${text}") or contains(@text,"${text}")]`)
  }

  private countryItem(country: string) {
    if (browser.isIOS) {
      return $(`-ios predicate string:name == "countryPicker_item_${country}" OR name == "country_item_${country}"`)
    }
    return $(`//*[@text="${country}" or @content-desc="${country}"]`)
  }

  private countryItemCell(country: string) {
    return $(`//XCUIElementTypeCell[.//XCUIElementTypeStaticText[@name="country_item_${country}" or @label="${country}" or @value="${country}"]]`)
  }

  private labeledInput(label: string) {
    if (browser.isIOS) return $(`//XCUIElementTypeStaticText[@name="${label}" or @label="${label}"]/following::XCUIElementTypeTextField[1]`)
    return $(`//android.widget.EditText[.//android.widget.TextView[@text="${label}"]]`)
  }

  private pickerByLabel(label: string) {
    return $(`//*[@text="${label}" or @content-desc="${label}"]/ancestor::*[@clickable="true"][1]`)
  }

  private optionByLabel(label: string) {
    if (browser.isIOS) {
      return $(`-ios predicate string:name == "countryPicker_item_${label}" OR name == "country_item_${label}" OR label == "${label}" OR value == "${label}"`)
    }

    return $(`//android.view.View[@clickable="true" and (./android.view.View[@content-desc="${label}"] or ./android.widget.TextView[@text="${label}"])]`)
  }

  private get bottomSheet() {
    return $('//*[@pane-title="Bottom Sheet"]')
  }

  private get pickerCancelBtn() {
    return $('//*[@text="Cancel" or @content-desc="Cancel"]')
  }

  private get pickerDragHandle() {
    return this.contentDesc('Drag handle')
  }

  private get visibleSearchInput() {
    if (browser.isIOS) return $('~genericPicker_textInput_search')
    return $('//android.widget.EditText[ancestor::*[@pane-title="Bottom Sheet"] or ancestor::*[.//android.widget.TextView[@text="Cancel"]]]')
  }

  private buttonByText(text: string) {
    if (browser.isIOS) return $(`~${text}`)
    return $(`//android.widget.TextView[@text="${text}"]/ancestor::android.view.View[@clickable="true"][1]`)
  }

  private nativeButtonByText(text: string) {
    if (browser.isIOS) return $(`//XCUIElementTypeButton[@name="${text}" or @label="${text}"]`)
    return $(`//android.widget.Button[@text="${text}" or @content-desc="${text}"]`)
  }

  private nativeButtonTextContains(text: string) {
    if (browser.isIOS) return $(`//XCUIElementTypeButton[contains(@name, "${text}") or contains(@label, "${text}")]`)
    return $(`//android.widget.Button[contains(@text,"${text}") or contains(@content-desc,"${text}")]`)
  }

  private nativeButtonDescriptionContains(text: string) {
    return $(`//android.widget.Button[contains(@content-desc,"${text}") or contains(@text,"${text}")]`)
  }

  private clickableTextItem(text: string) {
    return $(`//*[@text="${text}"]/ancestor::*[@clickable="true"][1]`)
  }

  private clickableTextItemContains(text: string) {
    return $(`//*[contains(@text, "${text}")]/ancestor::*[@clickable="true"][1]`)
  }

  private get termsCheckbox() {
    if (browser.isIOS) return $('//XCUIElementTypeOther[@name="terms_checkbox_accept"]')
    return $('//android.widget.TextView[contains(@text, "terms and conditions")]/preceding-sibling::android.view.View[@clickable="true"][1]')
  }

  private get termsText() {
    return this.textMatches('(?i).*terms and conditions.*')
  }

  private async tapByRatio(xRatio: number, yRatio: number) {
    const rect = await browser.getWindowRect()
    const x = Math.round(rect.width * xRatio)
    const y = Math.round(rect.height * yRatio)

    if (this.isBrowserStack || browser.isIOS) {
      await browser.performActions([
        {
          type: 'pointer',
          id: 'finger1',
          parameters: { pointerType: 'touch' },
          actions: [
            { type: 'pointerMove', duration: 0, x, y },
            { type: 'pointerDown', button: 0 },
            { type: 'pause', duration: 100 },
            { type: 'pointerUp', button: 0 },
          ],
        },
      ])
      return
    }

    await browser.execute('mobile: clickGesture', { x, y }).catch(async () => {
      await browser.performActions([
        {
          type: 'pointer',
          id: 'finger1',
          parameters: { pointerType: 'touch' },
          actions: [
            { type: 'pointerMove', duration: 0, x, y },
            { type: 'pointerDown', button: 0 },
            { type: 'pause', duration: 100 },
            { type: 'pointerUp', button: 0 },
          ],
        },
      ])
      await browser.releaseActions().catch(() => {})
    })
  }

  private async tapElementCenter(element: ChainablePromiseElement) {
    await element.waitForExist({ timeout: 5000 })

    const location = await element.getLocation()
    const size = await element.getSize()
    const x = Math.round(location.x + size.width / 2)
    const y = Math.round(location.y + size.height / 2)

    if (this.isBrowserStack) {
      await browser.performActions([
        {
          type: 'pointer',
          id: 'finger1',
          parameters: { pointerType: 'touch' },
          actions: [
            { type: 'pointerMove', duration: 0, x, y },
            { type: 'pointerDown', button: 0 },
            { type: 'pause', duration: 100 },
            { type: 'pointerUp', button: 0 },
          ],
        },
      ])
      return
    }

    await browser.execute('mobile: clickGesture', { x, y }).catch(async () => {
      await browser.performActions([
        {
          type: 'pointer',
          id: 'finger1',
          parameters: { pointerType: 'touch' },
          actions: [
            { type: 'pointerMove', duration: 0, x, y },
            { type: 'pointerDown', button: 0 },
            { type: 'pause', duration: 100 },
            { type: 'pointerUp', button: 0 },
          ],
        },
      ])
      await browser.releaseActions().catch(() => {})
    })
  }

  private async elFound(el: ChainablePromiseElement): Promise<boolean> {
    // XCUITest marks many on-screen elements visible=false → use isExisting() on iOS.
    return browser.isIOS
      ? el.isExisting().catch(() => false)
      : el.isDisplayed().catch(() => false)
  }

  private async tapFirstVisible(candidates: ChainablePromiseElement[], timeout = 5000) {
    const deadline = Date.now() + timeout

    while (Date.now() < deadline) {
      for (const candidate of candidates) {
        if (!(await this.elFound(candidate))) continue
        await this.tapElementCenter(candidate)
        return true
      }

      await browser.pause(250)
    }

    return false
  }

  private async waitForAnyVisible(candidates: ChainablePromiseElement[], timeout = 30000) {
    let visibleCandidate: ChainablePromiseElement | undefined

    await browser.waitUntil(
      async () => {
        for (const candidate of candidates) {
          if (await this.elFound(candidate)) {
            visibleCandidate = candidate
            return true
          }
        }

        return false
      },
      {
        timeout,
        interval: 500,
        timeoutMsg: 'Expected one of the requested elements to be visible',
      }
    )

    return visibleCandidate as ChainablePromiseElement
  }

  private async typeField(label: string, value: string) {
    const field = this.labeledInput(label)
    await this.typeElement(field, value)
  }

  private async typeElement(field: ChainablePromiseElement, value: string) {
    if (browser.isIOS) {
      await field.waitForExist({ timeout: 20000 })
    } else {
      await field.waitForExist({ timeout: 20000 })
    }
    if (browser.isIOS) {
      await this.typeIOSTextInput(field, value)
      await this.dismissIOSKeyboardIfOpen()
      return
    }

    await this.tap(field)
    await field.clearValue().catch(() => {})
    await field.setValue(value)
    await browser.hideKeyboard().catch(() => {})
  }

  private async tapNext() {
    const next = this.buttonByText('Next')
    const visible = await this.elFound(next)
    if (visible) {
      await this.tap(next)
      return
    }

    if (browser.isIOS) {
      await this.dismissIOSKeyboardIfOpen()
    } else {
      await browser.hideKeyboard().catch(() => {})
    }
    await this.tapByRatio(0.5, 0.93)
  }

  private async tapNextButton(button: ChainablePromiseElement) {
    if (browser.isIOS) {
      await button.click()
      return
    }

    await button.waitForExist({ timeout: 10000 })
    await browser.waitUntil(
      async () => (await button.getAttribute('enabled').catch(() => 'true')) !== 'false',
      {
        timeout: 10000,
        interval: 250,
        timeoutMsg: 'Expected Next button to become enabled',
      }
    )
    await this.tap(button)
  }

  private async tapContinue() {
    const continueButton = (await this.elFound(this.onboardingEmailContinueBtn))
      ? this.onboardingEmailContinueBtn
      : this.buttonByText('Continue')
    if (browser.isIOS) {
      await continueButton.waitForExist({ timeout: 10000 })
    } else {
      await continueButton.waitForExist({ timeout: 10000 })
    }
    await browser.waitUntil(
      async () => (await continueButton.getAttribute('enabled').catch(() => 'false')) === 'true',
      {
        timeout: 10000,
        interval: 250,
        timeoutMsg: 'Expected Continue button to become enabled',
      }
    )
    await this.tapElementCenter(continueButton)
    await browser.pause(500)
  }

  private async tapTermsCheckbox() {
    if (await this.onboardingTermsBtn.isDisplayed().catch(() => false)) {
      await this.tapElementCenter(this.onboardingTermsBtn)
      const continueButton = this.onboardingEmailContinueBtn
      await browser.waitUntil(
        async () => (await continueButton.getAttribute('enabled').catch(() => 'false')) === 'true',
        {
          timeout: 10000,
          interval: 250,
          timeoutMsg: 'Expected Continue button to become enabled after accepting terms',
        }
      )
      return false
    }

    await this.termsText.waitForExist({ timeout: 10000 })

    if (browser.isIOS) {
      const checkbox = this.termsCheckbox
      await checkbox.waitForExist({ timeout: 10000 })

      const continueButton = this.onboardingEmailContinueBtn

      await this.tapElementCenter(checkbox).catch(async () => {
        const rect = await browser.getWindowRect()
        await this.tapByRatio(30 / rect.width, 460 / rect.height)
      })
      await browser.pause(300)
      await this.tapElementCenter(continueButton)
      await browser.pause(500)
      return true
    }

    const termsLocation = await this.termsText.getLocation()
    const termsSize = await this.termsText.getSize()
    const checkbox = this.termsCheckbox

    if (await checkbox.isDisplayed().catch(() => false)) {
      const checkboxLocation = await checkbox.getLocation()
      const checkboxSize = await checkbox.getSize()

      await this.tapByRatio(
        (checkboxLocation.x + checkboxSize.width / 2) / (await browser.getWindowRect()).width,
        (checkboxLocation.y + checkboxSize.height / 2) / (await browser.getWindowRect()).height
      )
    } else {
      const rect = await browser.getWindowRect()
      await this.tapByRatio(
        Math.max(64, termsLocation.x - 65) / rect.width,
        Math.round(termsLocation.y + Math.min(termsSize.height, 126) / 2) / rect.height
      )
    }

    const continueButton = this.buttonByText('Continue')
    await browser.waitUntil(
      async () => (await continueButton.getAttribute('enabled').catch(() => 'false')) === 'true',
      {
        timeout: 10000,
        interval: 250,
        timeoutMsg: 'Expected Continue button to become enabled after accepting terms',
      }
    )
    return false
  }

  private async dismissIOSKeyboardIfOpen() {
    if (!browser.isIOS) return

    const returnKey = $('~Return')
    if (await returnKey.isDisplayed().catch(() => false)) {
      await returnKey.click().catch(async () => {
        await this.tapByRatio(0.5, 0.12)
      })
      await browser.pause(500)
      return
    }

    await this.tapByRatio(0.5, 0.12).catch(() => {})
    await browser.pause(300)
  }

  private async typeIOSTextInput(field: ChainablePromiseElement, value: string) {
    await this.tapElementCenter(field).catch(async () => {
      await this.tap(field)
    })
    await field.clearValue().catch(() => {})
    for (const char of value) {
      await field.addValue(char).catch(async () => {
        await browser.keys(char)
      })
    }
    await browser.pause(300)
  }

  private async tapPickerByLabel(label: string, fallbackXRatio: number, fallbackYRatio: number) {
    if (browser.isIOS) {
      await this.dismissIOSKeyboardIfOpen()
    } else {
      await browser.hideKeyboard().catch(() => {})
    }

    const picker = this.pickerByLabel(label)
    if (await picker.isDisplayed().catch(() => false)) {
      await this.tap(picker)
      return
    }

    const directText = this.text(label)
    if (await directText.isDisplayed().catch(() => false)) {
      await this.tap(directText)
      return
    }

    const directContentDesc = this.contentDesc(label)
    if (await directContentDesc.isDisplayed().catch(() => false)) {
      await this.tap(directContentDesc)
      return
    }

    await this.tapByRatio(fallbackXRatio, fallbackYRatio)
  }

  private async selectVisibleOption(label: string) {
    const option = this.optionByLabel(label)
    if (await option.isDisplayed().catch(() => false)) {
      await this.tapElementCenter(option)
      return
    }

    const exact = this.text(label)
    if (await exact.isDisplayed().catch(() => false)) {
      await this.tapElementCenter(exact)
      return
    }

    const contentDesc = this.contentDesc(label)
    if (await contentDesc.isDisplayed().catch(() => false)) {
      await this.tapElementCenter(contentDesc)
      return
    }

    const contains = this.textMatches(`(?i).*${label}.*`)
    if (await contains.isDisplayed().catch(() => false)) {
      await this.tapElementCenter(contains)
      return
    }

    for (let attempt = 0; attempt < 8; attempt += 1) {
      await browser.execute('mobile: scrollGesture', {
        left: 40,
        top: 520,
        width: 1000,
        height: 1550,
        direction: 'down',
        percent: 0.75,
      }).catch(() => {})

      if (await option.isDisplayed().catch(() => false)) {
        await this.tapElementCenter(option)
        return
      }

      if (await exact.isDisplayed().catch(() => false)) {
        await this.tapElementCenter(exact)
        return
      }

      if (await contentDesc.isDisplayed().catch(() => false)) {
        await this.tapElementCenter(contentDesc)
        return
      }

      if (await contains.isDisplayed().catch(() => false)) {
        await this.tapElementCenter(contains)
        return
      }
    }

    await option.waitForExist({ timeout: 1000 })
    await this.tapElementCenter(option)
  }

  private async selectPreferredVisibleOption(labels: string[]) {
    for (const label of labels) {
      const option = this.optionByLabel(label)
      if (await option.isDisplayed().catch(() => false)) {
        await this.tapElementCenter(option)
        return label
      }

      const exact = this.text(label)
      if (await exact.isDisplayed().catch(() => false)) {
        await this.tapElementCenter(exact)
        return label
      }

      const contentDesc = this.contentDesc(label)
      if (await contentDesc.isDisplayed().catch(() => false)) {
        await this.tapElementCenter(contentDesc)
        return label
      }
    }

    const firstClickableText = $('(//android.widget.TextView[@clickable="true"])[1]')
    await firstClickableText.waitForExist({ timeout: 5000 })
    const selectedLabel = await firstClickableText.getText().catch(() => '')
    await this.tapElementCenter(firstClickableText)
    return selectedLabel
  }

  private async tapOptionalPickerAndSelect(yRatio: number, labels: string[]) {
    await this.tapByRatio(0.5, yRatio)

    const sheetOpened = await browser.waitUntil(() => this.isPickerOpen(), { timeout: 1500, interval: 150 }).then(() => true).catch(() => false)
    if (!sheetOpened) return false

    await this.selectPreferredVisibleOption(labels)
    await this.waitForPickerClosed()
    await this.waitForScreenTitle('Last few personal details')
    return true
  }

  private async isPickerOpen() {
    return (
      (await this.elFound(this.bottomSheet)) ||
      (await this.elFound(this.pickerCancelBtn)) ||
      (await this.elFound(this.pickerDragHandle)) ||
      (await this.elFound(this.visibleSearchInput)) ||
      (browser.isIOS && (await this.countrySearchTap.isExisting().catch(() => false)))
    )
  }

  private async waitForPickerClosed() {
    await browser.waitUntil(async () => !(await this.isPickerOpen()), { timeout: 7000, interval: 250 }).catch(() => {})
    await browser.pause(250)
  }

  private async closePickerIfOpen() {
    if (!(await this.isPickerOpen())) return

    const noOption = this.text('No')
    const yesOption = this.text('Yes')
    if ((await noOption.isDisplayed().catch(() => false)) && (await yesOption.isDisplayed().catch(() => false))) {
      await this.tapElementCenter(noOption)
      await this.waitForPickerClosed()
      return
    }

    if (await this.pickerCancelBtn.isDisplayed().catch(() => false)) {
      await this.tapElementCenter(this.pickerCancelBtn)
      await this.waitForPickerClosed()
      return
    }

    await browser.back().catch(() => {})
    await this.waitForPickerClosed()
  }

  private async waitForScreenTitle(title: string, timeout = 30000) {
    await browser.waitUntil(
      async () => {
        await this.throwIfSomethingWentWrong()
        return this.elFound(this.text(title))
      },
      {
        timeout,
        interval: 500,
        timeoutMsg: `Expected screen title "${title}" to be displayed`,
      }
    )
  }

  private async throwIfSomethingWentWrong() {
    if (!browser.isAndroid) return

    const alertTitle = $('(//*[@resource-id="com.moneybase.qa:id/alertTitle" and (@text="Something went wrong" or @content-desc="Something went wrong")] | //*[@text="Something went wrong" or @content-desc="Something went wrong"])[1]')
    if (!(await alertTitle.isDisplayed().catch(() => false))) return

    // 2.28 shows a Compose dialog without alertTitle/message ids, so fall back to its text.
    const message = await $('(//*[@resource-id="android:id/message"] | //*[contains(@text,"Please try again")])[1]')
      .getText()
      .catch(() => 'No alert message')

    const maxRestarts = Number(process.env.ONBOARDING_SOMETHING_WENT_WRONG_RESTARTS || 1)
    if (browser.isAndroid && this.onboardingSomethingWentWrongRestarts < maxRestarts) {
      this.onboardingSomethingWentWrongRestarts += 1
      console.warn(
        `[Onboarding] Moneybase app showed "Something went wrong". Restarting app ` +
          `(${this.onboardingSomethingWentWrongRestarts}/${maxRestarts}). Message: ${message}`
      )
      await this.restartAndroidApp()
      return
    }

    throw new Error(`Moneybase app showed "Something went wrong": ${message}`)
  }

  private async restartAndroidApp() {
    await browser.switchContext('NATIVE_APP').catch(() => {})
    await driver.terminateApp(this.androidAppPackage).catch(() => {})
    await browser.pause(1500)

    await driver.activateApp(this.androidAppPackage).catch(async () => {
      await driver.startActivity(this.androidAppPackage, this.androidAppActivity)
    })

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      await browser.pause(2500)
      await browser.switchContext('NATIVE_APP').catch(() => {})

      const currentActivity = await driver.getCurrentActivity().catch(() => '')
      const pageSource = await browser.getPageSource().catch(() => '')
      const leakCanaryIsActive =
        currentActivity.toLowerCase().includes('leakcanary') || pageSource.includes('leak_canary')

      if (!leakCanaryIsActive) return

      console.warn(
        `[Onboarding] Relaunch opened LeakCanary activity (${currentActivity || 'unknown'}). ` +
          `Starting Moneybase activity (${attempt}/3).`
      )
      await driver.startActivity(this.androidAppPackage, this.androidAppActivity).catch(async () => {
        await driver.activateApp(this.androidAppPackage)
      })
    }

    await browser.switchContext('NATIVE_APP').catch(() => {})
  }

  private async prepareStart() {
    await browser.switchContext('NATIVE_APP').catch(() => {})

    const currentPackage = browser.isAndroid ? await driver.getCurrentPackage().catch(() => undefined) : undefined
    if (browser.isAndroid && currentPackage && currentPackage !== this.androidAppPackage) {
      await driver
        .startActivity(this.androidAppPackage, this.androidAppActivity)
        .catch(async () => driver.activateApp(this.androidAppPackage))
      await browser.pause(1000)
    }

    // A local device keeps the last spec's login (installed app, noReset): leave it for a fresh Welcome.
    if (browser.isAndroid) await this.leaveStoredLoginAndroid()

    const entryButton = await this.visibleWelcomeEntryButton(3000)
    if (entryButton) {
      await this.tapWelcomeControl(entryButton)
    } else if (await this.existsSoon(this.welcomeNextBtn, 1000)) {
      // Compose build: no skip button - tap through carousel slides until an entry action appears.
      for (let i = 0; i < 6; i++) {
        const carouselEntryButton = await this.visibleWelcomeEntryButton(750)
        if (carouselEntryButton) {
          await this.tapWelcomeControl(carouselEntryButton)
          break
        }

        const nextShown = await this.existsSoon(this.welcomeNextBtn, 750)
        if (!nextShown) break
        await this.tapWelcomeControl(this.welcomeNextBtn)
        await browser.pause(600)

        const registerShown = await this.registerScreen.isExisting().catch(() => false)
        const mobileShown = await this.mobileInput.isExisting().catch(() => false)
        if (registerShown || mobileShown) break
      }
    }

    await this.throwIfDeviceSecurityBlocked()
    await browser.waitUntil(
      async () =>
        (await this.registerScreen.isExisting().catch(() => false)) ||
        (await this.mobileInput.isExisting().catch(() => false)),
      { timeout: 30000, interval: 500, timeoutMsg: 'register_screen or mobile input did not appear' }
    )
  }

  private async leaveStoredLoginAndroid() {
    const logout = this.byId('login_button_logout')
    if (!(await logout.waitForDisplayed({ timeout: 15000 }).then(() => true).catch(() => false))) return

    await this.tapAndroidCenterPoint(logout)
    const confirm = this.byId('logout_button_continue')
    if (await confirm.waitForDisplayed({ timeout: 10000 }).then(() => true).catch(() => false)) {
      await this.tapAndroidCenterPoint(confirm)
    }
    await browser.waitUntil(
      async () => !(await logout.isDisplayed().catch(() => false)),
      { timeout: 20000, interval: 500, timeoutMsg: 'Stored login did not log out before onboarding' },
    )
  }

  private async existsSoon(el: ChainablePromiseElement, timeout = 750) {
    return el.waitForExist({ timeout }).then(() => true).catch(() => false)
  }

  private async visibleWelcomeEntryButton(timeout = 750) {
    const deadline = Date.now() + timeout
    const candidates = [
      this.welcomeSignInBtn,
      this.welcomeLogInBtn,
      this.welcomeSkipBtn,
      this.welcomeGetStartedBtn,
    ]

    while (Date.now() < deadline) {
      for (const candidate of candidates) {
        if (await candidate.isDisplayed().catch(() => false)) return candidate
      }

      await browser.pause(250)
    }

    return undefined
  }

  private async tapWelcomeControl(el: ChainablePromiseElement) {
    await el.waitForExist({ timeout: 5000 })
    const clicked = await el.click().then(() => true).catch(() => false)
    if (!clicked) {
      await this.tapElementCenter(el)
      return
    }

    await browser.pause(350)
    if (await el.isDisplayed().catch(() => false)) {
      await this.tapElementCenter(el)
    }
  }

  private async throwIfDeviceSecurityBlocked() {
    const infoShown = (await this.infoScreen.isExisting().catch(() => false)) ||
      (await this.infoScreenLegacy.isDisplayed().catch(() => false))
    if (!infoShown) return

    const header = await this.infoHeader.getText().catch(() => '')
    if (header !== 'Device Security') return

    const details = await this.byId('infoDetailsTextView').getText().catch(() => '')
    throw new Error(`[Onboarding] BrowserStack device is blocked by Device Security screen: ${details}`)
  }

  private async typeAndroidShell(value: string) {
    await browser.execute('mobile: shell', {
      command: 'input',
      args: ['text', value.replace(/ /g, '%s')],
    })
  }

  private async typeIntoCountrySearch(country: string) {
    if (await this.countrySearchTap.isDisplayed().catch(() => false)) {
      await this.tap(this.countrySearchTap)
      await browser.pause(250)
    }

    if (browser.isIOS) {
      const searchInput = await this.getIOSCountrySearchInput()
      await searchInput.waitForExist({ timeout: 10000 })
      await searchInput.click()
      await searchInput.clearValue().catch(() => {})
      await searchInput.addValue(country).catch(async () => {
        await searchInput.setValue(country)
      })
      return
    }

    const searchInput = $('(//android.widget.EditText)[1]')
    const inputShown = await searchInput.waitForExist({ timeout: 10000 }).catch(() => false)
    if (!inputShown) {
      await this.typeAndroidShell(country)
      return
    }

    await searchInput.click()
    await searchInput.clearValue().catch(() => {})
    await searchInput.addValue(country).catch(async () => {
      await this.typeAndroidShell(country)
    })
  }

  private async getIOSCountrySearchInput() {
    const candidates = [
      this.byId('countrySelection_input_search'),
      $('-ios class chain:**/XCUIElementTypeSearchField'),
      $('-ios class chain:**/XCUIElementTypeTextField'),
      this.visibleSearchInput,
    ]

    for (const candidate of candidates) {
      if (await candidate.isDisplayed().catch(() => false)) return candidate
    }

    return candidates[0]
  }

  private async typeIntoSearchInput(searchInput: ChainablePromiseElement, value: string) {
    let input = searchInput
    const inputShown = await input.waitForExist({ timeout: 10000 }).then(() => true).catch(() => false)

    if (!inputShown && browser.isAndroid) {
      const candidates = [
        this.visibleSearchInput,
        $('//android.widget.EditText[@focused="true"]'),
        $('(//android.widget.EditText)[1]'),
      ]

      for (const candidate of candidates) {
        if (await candidate.waitForExist({ timeout: 2000 }).then(() => true).catch(() => false)) {
          input = candidate
          break
        }
      }
    }

    await input.waitForExist({ timeout: 10000 })
    await input.click()
    await input.clearValue().catch(() => {})
    if (browser.isIOS) {
      await input.addValue(value).catch(async () => {
        await input.setValue(value)
      })
      return
    }

    await input.addValue(value).catch(async () => {
      await this.typeAndroidShell(value)
    })
  }

  private async selectSearchOption(searchInput: ChainablePromiseElement, value: string) {
    await this.typeIntoSearchInput(searchInput, value)
    await this.selectVisibleOption(value)
    await this.waitForPickerClosed()
  }

  private async searchAndSelectCountry(country: string) {
    await this.typeIntoCountrySearch(country)

    if (browser.isIOS) {
      await this.dismissIOSKeyboardIfOpen()

      const cell = this.countryItemCell(country)
      const cellShown = await cell.waitForExist({ timeout: 10000 }).then(() => true).catch(() => false)
      if (cellShown) {
        await this.tapElementCenter(cell)
      } else {
        const item = this.countryItem(country)
        await item.waitForExist({ timeout: 10000 })
        await this.tapElementCenter(item)
      }

      await this.waitForPickerClosed()
      return
    }

    const option = this.optionByLabel(country)
    const optionShown = await option.waitForExist({ timeout: 20000 }).then(() => true).catch(() => false)
    if (optionShown) {
      await option.click().catch(async () => {
        await this.tapElementCenter(option)
      })
      await this.waitForPickerClosed()
      return
    }

    const item = this.countryItem(country)
    await item.waitForExist({ timeout: 20000 })
    await this.tapElementCenter(item)
    await this.waitForPickerClosed()
  }

  private async selectCountry(country: string) {
    await this.countryCodeBtn.waitForExist({ timeout: 15000 })

    const currentCountryCode = await this.countryCodeBtn.getText().catch(() => '')
    if (currentCountryCode.includes('+356')) return

    await this.tap(this.countryCodeBtn)
    if (await this.text(country).isDisplayed().catch(() => false)) {
      await this.selectVisibleOption(country)
      await this.countryCodeBtn.waitForExist({ timeout: 15000 })
      return
    }

    await this.searchAndSelectCountry(country)
    await this.countryCodeBtn.waitForExist({ timeout: 15000 })
  }

  private async enterMobile(phone: string) {
    await this.selectCountry('Malta')
    await this.mobileInput.waitForExist({ timeout: 20000 })
    await this.type(this.mobileInput, phone, 20000)
    await this.tap(this.mobileContinueBtn, 20000)
  }

  private async enterApplicantPasscodeDigits(pin: string) {
    await this.passcodeScreen.waitForExist({ timeout: 30000 })
    for (const digit of pin) {
      if (browser.isIOS) await this.tapIOSKeypadDigitByCoordinates(digit)
      else await this.tap(this.keypadDigit(digit))
    }
  }

  /**
   * TC3138/TC3139 inside the main onboarding run: on the passcode screen reached by OB-1.1, prohibited
   * codes are rejected and an easy code offers "change it" / "keep it". Choosing "change it" leaves the
   * flow on the passcode screen, so the run continues with its own PIN.
   */
  async verifyPasscodeRulesOnPasscodeScreen() {
    // iOS raises these warnings as native alerts, which onboarding.spec auto-accepts for permissions.
    if (browser.isIOS) return
    await this.passcodeScreen.waitForDisplayed({ timeout: 30000 })
    for (const pin of ['1111', '1234']) {
      await this.enterApplicantPasscodeDigits(pin)
      await dismissTooEasyPasscodeWarning()
      await this.passcodeScreen.waitForDisplayed({ timeout: 10000 })
    }
    const alert = passcodeWarning()
    const change = passcodeWarningAction('change it')
    const keep = passcodeWarningAction('keep it')
    await this.enterApplicantPasscodeDigits('2580')
    // Chained lookups fail at once while the parent dialog is still missing, so wait for the dialog first.
    await alert.waitForDisplayed({ timeout: 10000 })
    await change.waitForDisplayed({ timeout: 10000 })
    await keep.waitForDisplayed({ timeout: 10000 })
    await change.click()
    await alert.waitForDisplayed({ reverse: true, timeout: 10000 })
    await this.passcodeScreen.waitForDisplayed({ timeout: 10000 })
  }

  async verifyTooEasyPasscodesRejected() {
    await this.prepareSmokeOnboarding()
    for (const pin of ['1111', '1234']) {
      await this.enterApplicantPasscodeDigits(pin)
      await dismissTooEasyPasscodeWarning()
      await this.passcodeScreen.waitForDisplayed({ timeout: 10000 })
    }
  }

  async verifyEasyPasscodeWarning() {
    const alert = passcodeWarning()
    const change = passcodeWarningAction('change it')
    const keep = passcodeWarningAction('keep it')
    await this.enterApplicantPasscodeDigits('2580')
    // Chained lookups fail at once while the parent dialog is still missing, so wait for the dialog first.
    await alert.waitForDisplayed({ timeout: 10000 })
    await change.waitForDisplayed({ timeout: 10000 })
    await keep.waitForDisplayed({ timeout: 10000 })
    await change.click()
    await alert.waitForDisplayed({ reverse: true, timeout: 10000 })
    await this.passcodeScreen.waitForDisplayed({ timeout: 10000 })

    await this.enterApplicantPasscodeDigits('2580')
    await alert.waitForDisplayed({ timeout: 10000 })
    await keep.waitForDisplayed({ timeout: 10000 })
    await keep.click()
    await alert.waitForDisplayed({ reverse: true, timeout: 10000 })
    const confirmation = browser.isIOS
      ? $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label CONTAINS[c] "Confirm passcode" OR label CONTAINS[c] "Re-enter" OR label CONTAINS[c] "Enter your passcode again")')
      : $('//*[contains(translate(@text,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"confirm passcode") or contains(translate(@text,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"re-enter") or contains(translate(@text,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"enter your passcode again")]')
    await confirmation.waitForDisplayed({ timeout: 10000 })
  }

  private async enterPinTwice(pin: string) {
    await this.passcodeScreen.waitForExist({ timeout: 30000 })

    const isOtpShown = async () => {
      if (browser.isIOS) {
        return (
          (await this.otpInput.isDisplayed().catch(() => false)) ||
          (await this.otpContainer.isDisplayed().catch(() => false))
        )
      }

      return (
        (await this.otpInputExact.isDisplayed().catch(() => false)) ||
        (await this.otpInput.isDisplayed().catch(() => false)) ||
        (await this.otpContainer.isDisplayed().catch(() => false))
      )
    }

    if (browser.isIOS) {
      for (let round = 0; round < 2; round += 1) {
        await this.dismissIOSConversationsIfOpen()
        if (await isOtpShown()) return

        for (const digit of pin) {
          await this.dismissIOSConversationsIfOpen()
          if (await isOtpShown()) return

          await this.tapIOSKeypadDigitByCoordinates(digit)
          await browser.pause(250)
        }

        if (round === 0) {
          // iOS 2.26 asks for the passcode once and goes on to the SMS code; only an older build asks for it again.
          if (await browser.waitUntil(isOtpShown, { timeout: 25000, interval: 1000 }).then(() => true).catch(() => false)) return
          await this.waitForIOSPinRoundSettle(isOtpShown)
          if (await isOtpShown()) return
          continue
        }

        await this.waitForIOSOtpAfterPin(isOtpShown)
        return
      }
    }

    const waitForKeypadDigitOrOtp = async (digit: string) => {
      const keypadButton = this.keypadDigit(digit)
      let keypadShown = false

      await browser.waitUntil(
        async () => {
          if (await isOtpShown()) return true
          keypadShown = await keypadButton.isDisplayed().catch(() => false)
          return keypadShown
        },
        {
          timeout: Number(process.env.ONBOARDING_ANDROID_PIN_KEYPAD_TIMEOUT_MS || 30000),
          interval: 250,
          timeoutMsg: `Expected keypad digit ${digit} or OTP input to be displayed`,
        }
      )

      return keypadShown ? keypadButton : undefined
    }

    for (let round = 0; round < 2; round += 1) {
      if (await isOtpShown()) return

      for (const digit of pin) {
        if (await isOtpShown()) return

        const keypadButton = await waitForKeypadDigitOrOtp(digit).catch(async () => {
          if (await isOtpShown()) return undefined
          const passcodeShown = await this.passcodeScreen.isDisplayed().catch(() => false)
          if (!passcodeShown) throw new Error(`Expected keypad digit ${digit} or OTP input to be displayed`)

          await this.tapAndroidKeypadDigitByCoordinates(digit)
          return undefined
        })
        if (!keypadButton) {
          await browser.pause(200)
          continue
        }

        try {
          await this.tapElementCenter(keypadButton)
        } catch (error) {
          if (await this.otpInputExact.waitForExist({ timeout: 3000 }).then(() => true).catch(() => false)) return
          throw error
        }

        await browser.pause(200)
        if (await isOtpShown()) return
      }

      if (round === 0) {
        await browser.pause(500)
        if (await isOtpShown()) return
        continue
      }

      await this.otpInput.waitForExist({ timeout: 45000 })
      return
    }
  }

  private async tapAndroidKeypadDigitByCoordinates(digit: string) {
    const positions: Record<string, [number, number]> = {
      '1': [0.25, 0.58],
      '2': [0.5, 0.58],
      '3': [0.75, 0.58],
      '4': [0.25, 0.68],
      '5': [0.5, 0.68],
      '6': [0.75, 0.68],
      '7': [0.25, 0.78],
      '8': [0.5, 0.78],
      '9': [0.75, 0.78],
      '0': [0.5, 0.88],
    }

    const position = positions[digit]
    if (!position) throw new Error(`Unsupported Android keypad digit: ${digit}`)

    await this.tapByRatio(position[0], position[1])
  }

  private async waitForIOSPinRoundSettle(isOtpShown: () => Promise<boolean>) {
    const timeout = Number(process.env.ONBOARDING_IOS_PIN_CONFIRM_TIMEOUT_MS || 30000)
    const settleDelay = Number(process.env.ONBOARDING_IOS_PIN_CONFIRM_DELAY_MS || 3500)
    await browser.pause(settleDelay)

    await browser.waitUntil(async () => {
      await this.dismissIOSConversationsIfOpen()
      if (await isOtpShown()) return true

      return this.passcodeScreen.isDisplayed().catch(() => false)
    }, {
      timeout,
      interval: 1000,
      timeoutMsg: 'Expected iOS PIN confirmation screen or OTP after first PIN',
    })
  }

  private async waitForIOSOtpAfterPin(isOtpShown: () => Promise<boolean>) {
    const timeout = Number(process.env.ONBOARDING_IOS_AFTER_PIN_TIMEOUT_MS || 120000)
    const loaderGraceMs = Number(process.env.ONBOARDING_IOS_AFTER_PIN_LOADER_GRACE_MS || 5000)
    await browser.pause(loaderGraceMs)

    await browser.waitUntil(async () => {
      await this.dismissIOSConversationsIfOpen()
      return isOtpShown()
    }, {
      timeout,
      interval: 1000,
      timeoutMsg: 'Expected iOS OTP screen after post-PIN loader finished',
    })
  }

  private async tapIOSKeypadDigitByCoordinates(digit: string) {
    // The passcode creation keypad is not in the page source, so its keys are tapped by position. On a 393x852 iPhone it is
    // the login keypad (75 high keys, 91 apart) 71 points higher: rows start at y 335, 426, 517 and 608. Measured from the
    // dots in session videos on 2026-12-16; these are the row centres (372, 463, 554, 645).
    const [row1, row2, row3, row4] = [0.437, 0.543, 0.65, 0.757]
    const positions: Record<string, [number, number]> = {
      '1': [0.25, row1],
      '2': [0.5, row1],
      '3': [0.75, row1],
      '4': [0.25, row2],
      '5': [0.5, row2],
      '6': [0.75, row2],
      '7': [0.25, row3],
      '8': [0.5, row3],
      '9': [0.75, row3],
      '0': [0.5, row4],
    }

    const position = positions[digit]
    if (!position) throw new Error(`Unsupported iOS keypad digit: ${digit}`)

    await this.tapByRatio(position[0], position[1])
  }

  private async dismissIOSConversationsIfOpen() {
    if (!browser.isIOS) return false

    const closeShown = await this.iosConversationsCloseBtn.isDisplayed().catch(() => false)
    if (!closeShown) return false

    await this.iosConversationsCloseBtn.click().catch(async () => {
      await this.tapElementCenter(this.iosConversationsCloseBtn)
    })
    await this.iosConversationsCloseBtn.waitForExist({ reverse: true, timeout: 5000 }).catch(() => {})
    await browser.pause(500)
    return true
  }

  private async completeOtp(otpPhone: string) {
    await this.otpContainer.waitForExist({ timeout: 45000 })
    await this.otpInput.waitForExist({ timeout: 30000 })

    const shownPhoneText = await this.otpPhoneText.getText().catch(() => '')
    const shownDigits = shownPhoneText.replace(/\D/g, '')
    const expectedDigits = otpPhone.replace(/\D/g, '')
    if (shownDigits && shownDigits !== expectedDigits) {
      throw new Error(`OTP phone mismatch. Expected ${expectedDigits}, but screen shows ${shownPhoneText}`)
    }

    const previousOtpPhone = process.env.OTP_PHONE
    process.env.OTP_PHONE = otpPhone

    const otp = await OtpHelper.getLatestOtp({
      phone: otpPhone,
      timeoutMs: Number(process.env.OTP_TIMEOUT_MS || 90000),
      intervalMs: Number(process.env.OTP_POLL_INTERVAL_MS || 2000),
      maxRequests: Math.max(2, Number(process.env.OTP_MAX_REQUESTS || 2)),
    }).finally(() => {
      if (previousOtpPhone === undefined) {
        delete process.env.OTP_PHONE
      } else {
        process.env.OTP_PHONE = previousOtpPhone
      }
    })

    if (browser.isIOS) {
      await this.otpInput.click()
      await this.otpInput.clearValue().catch(() => {})
      await this.otpInput.addValue(otp).catch(async () => {
        await this.otpInput.setValue(otp)
      })
    } else {
      await this.tap(this.otpInput)
      await this.pasteOtpAndroid(this.otpInput, otp)
    }
    if (browser.isIOS) {
      await this.dismissIOSKeyboardIfOpen()
    } else {
      await browser.hideKeyboard().catch(() => {})
    }
  }

  private async continueAfterVerification() {
    // Already past verification success (e.g. BasePage auto-dismissed it)
    if (await this.onboardingNameScreen.isDisplayed().catch(() => false)) {
      await this.debugAfterVerificationContinue()
      return
    }

    await browser.waitUntil(
      async () => {
        // A backend error after the OTP shows "Something went wrong"; report it instead of waiting 45s.
        if (browser.isAndroid && await this.somethingWentWrongTitle.isDisplayed().catch(() => false)) {
          throw new Error('Backend error after mobile OTP: "Something went wrong / Please try again" (staging)')
        }
        return (await this.onboardingNameScreen.isDisplayed().catch(() => false)) ||
          (await this.verificationSuccessScreen.isDisplayed().catch(() => false)) ||
          (await this.verificationSuccessTitle.isDisplayed().catch(() => false))
      },
      {
        timeout: 45000,
        interval: 500,
        timeoutMsg: 'Expected Mobile successfully verified screen or personal details screen after entering OTP',
      }
    )

    // Already transitioned to next screen
    if (await this.onboardingNameScreen.isDisplayed().catch(() => false)) {
      await this.debugAfterVerificationContinue()
      return
    }

    const continueShown = await this.verificationContinueBtn.isDisplayed().catch(() => false)
    if (continueShown) {
      if (browser.isIOS) {
        await this.tapElementCenter(this.verificationContinueBtn)
      } else {
        await this.verificationContinueBtn.click().catch(() => {})
      }
      await this.waitForOnboardingNameScreen()
      await this.debugAfterVerificationContinue()
      return
    }

    await this.tapByRatio(0.5, 0.93)
    await this.waitForOnboardingNameScreen()
    await this.debugAfterVerificationContinue()
  }

  private async waitForOnboardingNameScreen() {
    const newNameScreenShown = await this.onboardingNameScreen.waitForExist({ timeout: 30000 }).then(() => true).catch(() => false)
    if (newNameScreenShown) return

    await this.waitForScreenTitle('Your personal details', 1000)
  }

  private async debugAfterVerificationContinue() {
    const screenshotPath = process.env.ONBOARDING_SCREENSHOT_AFTER_CONTINUE
    if (screenshotPath) {
      await browser.saveScreenshot(screenshotPath)
    }

    const pauseMs = Number(process.env.ONBOARDING_PAUSE_AFTER_CONTINUE_MS || 0)
    if (pauseMs > 0) {
      await browser.pause(pauseMs)
    }
  }

  private async fillPersonalDetails(data: Required<Pick<OnboardingData, 'firstName' | 'lastName'>>) {
    if (await this.onboardingNameScreen.isDisplayed().catch(() => false)) {
      await this.typeElement(this.onboardingFirstNameInput, data.firstName)
      await this.typeElement(this.onboardingLastNameInput, data.lastName)
      await this.tapNextButton(this.onboardingNameNextBtn)
      return
    }

    await this.waitForScreenTitle('Your personal details')
    await this.typeField('First or Middle Names', data.firstName)
    await this.typeField('Last Name(s)', data.lastName)
    await this.tapNext()
  }

  private async fillHomeAddress(data: OnboardingAddress) {
    // iOS 2.26: the address screen can take longer than 3 s after the personal-details Next, and its empty
    // fields have no "Address Line 1" label (only a placeholder), so wait for the field ids before choosing
    // the label-based fallback.
    const idScreen = browser.isIOS
      ? await browser.waitUntil(
        async () => (await this.onboardingAddress1Input.isExisting().catch(() => false))
          || (await this.onboardingAddressScreen.isExisting().catch(() => false)),
        { timeout: 20000, interval: 500 },
      ).then(() => true).catch(() => false)
      : await this.onboardingAddressScreen.waitForExist({ timeout: 3000 }).then(() => true).catch(() => false)
    if (idScreen) {
      await this.typeElement(this.onboardingAddress1Input, data.addressLine1)
      if (data.addressLine2) await this.typeElement(this.onboardingAddress2Input, data.addressLine2)

      await this.tap(this.onboardingAddressCountryBtn)
      await this.selectSearchOption(this.addressCountrySearchInput, data.country)

      await this.typeElement(this.onboardingCityInput, data.city)
      await this.typeElement(this.onboardingPostcodeInput, data.postCode)
      await this.tapNextButton(this.onboardingAddressNextBtn)
      return
    }

    await this.waitForScreenTitle('Your home address')
    await this.typeField('Address Line 1', data.addressLine1)
    if (data.addressLine2) await this.typeField('Address Line 2', data.addressLine2)

    await this.tapPickerByLabel('Select Country', 0.5, 0.38)
    await this.searchAndSelectCountry(data.country)

    await this.typeField('City', data.city)
    await this.typeField('Post Code', data.postCode)
    await this.tapNext()
  }

  private async isLastPersonalDetailsScreenDisplayed(timeout = 1000) {
    const newDetailsShown = await this.onboardingDetailsScreen.waitForExist({ timeout }).then(() => true).catch(() => false)
    if (newDetailsShown) return true

    return this.text('Last few personal details').waitForExist({ timeout }).then(() => true).catch(() => false)
  }

  private async selectEmploymentStatus(status: 'Employed' | 'Student' | 'Unemployed' | 'Pensioner' | 'Homemaker') {
    await this.tap(this.onboardingEmploymentStatusBtn)
    // The new iOS build spells it "Home Maker".
    const label = status === 'Homemaker' && browser.isIOS
      && await $('-ios predicate string:label == "Home Maker" OR name == "Home Maker"').isExisting().catch(() => false)
      ? 'Home Maker' : status
    if (await this.employmentStatusSearchInput.isDisplayed().catch(() => false)) {
      await this.typeIntoSearchInput(this.employmentStatusSearchInput, label)
    }
    await this.selectVisibleOption(label).catch(async (error) => {
      const src = String(await browser.getPageSource().catch(() => ''))
      const texts = [...new Set([...src.matchAll(/ (?:name|label|value|text|content-desc)="([^"]{1,50})"/g)].map((m) => m[1]))]
      console.log(`[Onboarding] employment option "${status}" missing; picker shows: ${texts.join(' | ').slice(0, 1000)}`)
      throw error
    })
    await this.waitForPickerClosed()
  }

  private async fillLastPersonalDetails(data: Required<Pick<OnboardingData, 'company' | 'occupation' | 'previousEmployment'>>) {
    if (await this.onboardingDetailsScreen.waitForExist({ timeout: 3000 }).then(() => true).catch(() => false)) {
      await this.tap(this.onboardingTaxCountryBtn)
      await this.selectSearchOption(this.taxCountrySearchInput, 'Malta')

      await this.selectEmploymentStatus('Employed')

      await this.typeElement(this.onboardingCompanyInput, data.company)
      await this.typeElement(this.onboardingOccupationInput, data.occupation)

      await this.tap(this.onboardingPoliticallyPersonBtn)
      const politicallySearchShown = await this.politicallyPersonSearchInput.isDisplayed().catch(() => false)
      if (politicallySearchShown) await this.typeIntoSearchInput(this.politicallyPersonSearchInput, 'No')
      await this.selectVisibleOption('No')
      await this.waitForPickerClosed()

      await this.tapNextButton(this.onboardingDetailsNextBtn)
      return
    }

    await this.waitForScreenTitle('Last few personal details')

    // The first picker is country/nationality and defaults to Malta on QA Android.
    // The second visible picker is employment status.
    await this.tapByRatio(0.5, 0.31)
    await this.selectPreferredVisibleOption(['Employed'])
    await this.waitForPickerClosed()

    await this.waitForScreenTitle('Last few personal details')
    if (await this.labeledInput('Previous employment').isDisplayed().catch(() => false)) {
      await this.typeField('Previous employment', data.previousEmployment)
    } else {
      await this.typeField('Company', data.company)
      await this.typeField('Occupation', data.occupation)
    }

    await this.tapOptionalPickerAndSelect(0.52, ['Salary', 'Employment', 'Employed', 'Personal Savings', 'Savings', 'No'])

    await browser.execute('mobile: scrollGesture', {
      left: 40,
      top: 980,
      width: 1000,
      height: 950,
      direction: 'down',
      percent: 0.65,
    }).catch(() => {})

    await this.tapOptionalPickerAndSelect(0.52, ['No', 'Salary', 'Employment', 'Employed', 'Personal Savings', 'Savings'])
    await this.tapOptionalPickerAndSelect(0.64, ['No', 'Salary', 'Employment', 'Employed', 'Personal Savings', 'Savings'])

    await this.tapNext()
  }


  private async enterOnboardingEmail(email: string) {
    await this.closePickerIfOpen()
    let newEmailScreenShown = await this.onboardingEmailScreen.waitForExist({ timeout: 30000 }).then(() => true).catch(() => false)
    // Android 2.28 (seen 2026-12-10/11): the address step can stay up after Next with every field filled in; tap its
    // Next once more (keyboard closed) before looking for the email step.
    if (!newEmailScreenShown && browser.isAndroid && await this.byId('onboardingAddress_screen').isExisting().catch(() => false)) {
      console.log('[Onboarding] still on the address step after Next; tapping Next again')
      await browser.hideKeyboard().catch(() => {})
      await this.tapNextButton(this.byId('onboardingAddress_button_next')).catch(() => {})
      newEmailScreenShown = await this.onboardingEmailScreen.waitForExist({ timeout: 30000 }).then(() => true).catch(() => false)
    }
    if (!newEmailScreenShown) {
      await this.text('Your primary email').waitForExist({ timeout: 1000 })
    }

    const emailInput = newEmailScreenShown ? this.onboardingEmailInput : this.labeledInput('Email')
    await emailInput.waitForExist({ timeout: 30000 })
    await this.tap(emailInput)
    await emailInput.clearValue().catch(() => {})
    if (browser.isIOS) {
      await this.typeIOSTextInput(emailInput, email)
      await this.dismissIOSKeyboardIfOpen()
    } else {
      await emailInput.setValue(email)
      await browser.hideKeyboard().catch(() => {})
    }
    return emailInput
  }

  private async typeEmailAndAcceptTerms(email: string) {
    await this.enterOnboardingEmail(email)
    const submittedFromTermsStep = await this.tapTermsCheckbox()
    if (!submittedFromTermsStep) {
      await this.tapContinue()
    }
    await this.waitAfterFinalContinue()
  }

  private async waitAfterFinalContinue() {
    if (browser.isIOS) {
      await this.waitAfterFinalContinueIOS()
      return
    }

    await browser.waitUntil(
      async () => {
        await this.throwIfSomethingWentWrong()
        return (await this.isVerificationRequiredScreenShown())
      },
      {
        timeout: Number(process.env.ONBOARDING_FINAL_CONTINUE_TIMEOUT_MS || 45000),
        interval: 500,
        timeoutMsg: 'Expected Verification is required screen with Verify Now button after tapping final Continue',
      }
    )

    await this.closeVerificationRequiredScreen()

    const screenshotPath = process.env.ONBOARDING_SCREENSHOT_AFTER_FINAL_CONTINUE
    if (screenshotPath) {
      await browser.saveScreenshot(screenshotPath)
    }

    const pauseMs = Number(process.env.ONBOARDING_PAUSE_AFTER_FINAL_CONTINUE_MS || 0)
    if (pauseMs > 0) {
      await browser.pause(pauseMs)
    }
  }

  private async waitAfterFinalContinueIOS() {
    const modalShown = await browser.waitUntil(
      async () => this.isIOSVerifyIdentityModalShown(),
      {
        timeout: Number(process.env.ONBOARDING_FINAL_CONTINUE_TIMEOUT_MS || 45000),
        interval: 500,
        timeoutMsg: 'Expected iOS Verify your identity modal after tapping final Next',
      }
    ).catch(() => false)

    if (!modalShown) {
      await this.throwMissingIOSVerifyIdentityModal()
    }

    await this.closeIOSVerifyIdentityModal()

    await browser.waitUntil(
      async () => {
        // System permission dialogs (location, camera) from Springboard appear here
        // and push the app out of accessibility focus — home_screen_view vanishes.
        // acceptAlert() reaches Springboard-level dialogs that predicate queries cannot.
        try { await browser.acceptAlert() } catch {}
        await this.dismissIOSPermissionAlertsIfPresent().catch(() => {})
        return this.homeRoot.isExisting().catch(() => false)
      },
      {
        timeout: Number(process.env.ONBOARDING_IOS_HOME_AFTER_VERIFY_CLOSE_TIMEOUT_MS || 45000),
        interval: 500,
        timeoutMsg: 'Expected iOS Home screen after closing Verify your identity modal',
      }
    )

    const screenshotPath = process.env.ONBOARDING_SCREENSHOT_AFTER_FINAL_CONTINUE
    if (screenshotPath) {
      await browser.saveScreenshot(screenshotPath)
    }

    const pauseMs = Number(process.env.ONBOARDING_PAUSE_AFTER_FINAL_CONTINUE_MS || 0)
    if (pauseMs > 0) {
      await browser.pause(pauseMs)
    }
  }

  private async isIOSVerifyIdentityModalShown() {
    return (
      (await this.verificationRequiredCloseBtnIOS.isExisting().catch(() => false)) &&
      ((await this.verifyIdentityTitleIOS.isExisting().catch(() => false)) ||
        (await this.verifyIdentityPrimaryBtnIOS.isExisting().catch(() => false)))
    )
  }

  private async closeIOSVerifyIdentityModal() {
    await this.verificationRequiredCloseBtnIOS.waitForExist({ timeout: 10000 })

    const displayed = await this.verificationRequiredCloseBtnIOS.isDisplayed().catch(() => false)
    if (displayed) {
      await this.tapElementCenter(this.verificationRequiredCloseBtnIOS)
      return
    }

    await this.verificationRequiredCloseBtnIOS.click().catch(async () => {
      await this.tapByRatio(0.08, 0.08)
    })
  }

  private async throwMissingIOSVerifyIdentityModal() {
    const source = await browser.getPageSource().catch(() => '')
    const interesting = source
      .split('\n')
      .filter((line) =>
        /name=|label=|value=|Verify your identity|Identity|identity|modal_button|Onfido|onfido|Continue|Close|home_screen_view/i.test(line),
      )
      .slice(0, 140)
      .join('\n')

    throw new Error(`[Onboarding][iOS] Verify identity modal was not present after final Next. Source:\n${interesting}`)
  }

  private async isVerificationRequiredScreenShown() {
    const verificationRequiredShown =
      (await this.elFound(this.verificationRequiredTitle)) ||
      (((await this.elFound(this.infoScreen)) || (await this.elFound(this.infoScreenLegacy))) &&
        (await this.infoHeader.getText().catch(() => '')) === 'Verification is required')

    const verifyNowShown =
      (await this.elFound(this.infoContinueBtn)) ||
      (await this.elFound(this.infoContinueBtnLegacy)) ||
      (await this.elFound(this.buttonByText('Verify Now')))

    return verificationRequiredShown && verifyNowShown
  }

  private async closeVerificationRequiredAndroid() {
    const closeCandidates = [
      this.infoBackBtn,
      this.verificationRequiredBackBtn,
      this.verificationRequiredBackIcon,
      this.verificationRequiredBackByDesc,
      this.verificationRequiredBackById,
    ]

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const tapped = await this.tapFirstVisible(closeCandidates, 3000)
      if (!tapped) {
        await browser.back().catch(() => {})
      }

      const leftInfoScreen = await browser.waitUntil(
        async () => {
          const successShown = await this.verificationSuccessScreen.isExisting().catch(() => false)
          const homeShown = await this.homeRoot.isExisting().catch(() => false)
          const stillOnVerification = await this.isVerificationRequiredScreenShown().catch(() => false)
          return successShown || homeShown || !stillOnVerification
        },
        { timeout: 5000, interval: 500 }
      ).catch(() => false)

      if (leftInfoScreen) return
      await this.tapByRatio(0.08, 0.07).catch(() => {})
      await browser.pause(700)
      if (!(await this.isVerificationRequiredScreenShown().catch(() => false))) return
    }

    await this.debugSnapshot('onboarding-android-verification-required-back-stuck')
    throw new Error('[Onboarding][Android] Could not close Verification is required info screen')
  }

  private async closeVerificationRequiredScreen() {
    if (browser.isIOS) {
      await this.verificationRequiredCloseBtnIOS.waitForExist({ timeout: 10000 })
      await this.tapElementCenter(this.verificationRequiredCloseBtnIOS)
    } else {
      await this.closeVerificationRequiredAndroid()
    }

    if (browser.isAndroid && (await this.homeRoot.isExisting().catch(() => false))) {
      return
    }

    await this.verificationSuccessScreen.waitForExist({ timeout: 10000 })
    await this.tapPostVerificationContinue()

    const homeAnchorShown = await this.waitForUploadIdentityDocumentAnchor(
      Number(process.env.ONBOARDING_AFTER_VERIFICATION_CLOSE_TIMEOUT_MS || 45000),
    )

    if (homeAnchorShown) return

    if (browser.isAndroid && (await this.somethingWentWrongTitle.isDisplayed().catch(() => false))) {
      console.warn(
        '[Onboarding] Account creation is still processing after verification. ' +
          'Relaunching app and unlocking with passcode to assert Home.'
      )
      await this.relaunchAndroidAndUnlockToHome(process.env.ONBOARDING_PIN || '2468')
      return
    }

    const fallbackTapped = await this.tapVerificationCloseFallback()
    if (fallbackTapped) {
      const homeAnchorShownAfterFallback = await this.waitForUploadIdentityDocumentAnchor(10000)
      if (homeAnchorShownAfterFallback) return
    }

    if (
      browser.isAndroid &&
      ((await this.postVerificationContinueBtn.isDisplayed().catch(() => false)) ||
        (await this.somethingWentWrongTitle.isDisplayed().catch(() => false)))
    ) {
      console.warn(
        '[Onboarding] Still not on Home after closing verification. ' +
          'Relaunching app and unlocking with passcode to assert Home.'
      )
      await this.relaunchAndroidAndUnlockToHome(process.env.ONBOARDING_PIN || '2468')
      return
    }

    await this.throwMissingUploadIdentityAnchor()
  }

  private async relaunchAndroidAndUnlockToHome(pin: string) {
    await this.restartAndroidApp()

    await browser.waitUntil(
      async () => {
        await this.dismissKnownAndroidBlockingPopups().catch(() => {})
        if (await this.homeRoot.isDisplayed().catch(() => false)
          || await this.homeRoot.isExisting().catch(() => false)) return true
        return (
          (await this.passcodeScreen.isDisplayed().catch(() => false)) ||
          (await this.keypadDigit(pin[0]).isDisplayed().catch(() => false))
        )
      },
      {
        timeout: Number(process.env.ONBOARDING_RELOGIN_PASSCODE_TIMEOUT_MS || 30000),
        interval: 500,
        timeoutMsg: 'Expected Home or passcode screen after relaunching onboarding account',
      }
    )

    if (!(await this.homeRoot.isDisplayed().catch(() => false))
      && !(await this.homeRoot.isExisting().catch(() => false))) {
      for (const digit of pin) {
        const keypadButton = this.keypadDigit(digit)
        await keypadButton.waitForExist({ timeout: 10000 })
        await this.tapElementCenter(keypadButton)
      }
    }

    await browser.waitUntil(
      async () => {
        await this.dismissKnownAndroidBlockingPopups().catch(() => {})
        return (await this.homeRoot.isDisplayed().catch(() => false))
          || (await this.homeRoot.isExisting().catch(() => false))
      },
      {
        timeout: Number(process.env.ONBOARDING_RELOGIN_HOME_TIMEOUT_MS || 45000),
        interval: 500,
        timeoutMsg: 'Expected Home screen after relaunching app and entering onboarding passcode',
      }
    )
  }

  private async throwMissingUploadIdentityAnchor() {
    const source = await browser.getPageSource().catch(() => '')
    const interesting = source
      .split('\n')
      .filter((line) => /resource-id=|content-desc=|text=|Upload identity document|Try again|Continue|Verification|verified|Home/i.test(line))
      .slice(0, 140)
      .join('\n')

    throw new Error(
      `[Onboarding] Upload identity document anchor was not visible after closing verification, ` +
        `and verification success re-login fallback was not available.\n${interesting}`
    )
  }

  private async tapPostVerificationContinue() {
    await this.postVerificationContinueBtn.waitForExist({ timeout: 10000 })
    await this.postVerificationContinueBtn.click().catch(async () => {
      await this.tapElementCenter(this.postVerificationContinueBtn)
    })
    await browser.pause(500)
  }

  private async waitForUploadIdentityDocumentAnchor(timeout: number) {
    let scrollAttempts = 0

    return browser
      .waitUntil(
        async () => {
          if (browser.isAndroid) await this.dismissKnownAndroidBlockingPopups().catch(() => {})

          const anchorVisible = await this.uploadIdentityDocumentAnchor.isDisplayed().catch(() => false)
          if (anchorVisible) return true

          const homeVisible = await this.homeRoot.isDisplayed().catch(() => false)
          if (homeVisible) return true

          const source = await browser.getPageSource().catch(() => '')
          if (/Upload identity|Upload document|identity document|Verify your identity|Verification is required/i.test(source)) {
            return true
          }

          if (browser.isAndroid && scrollAttempts < 4) {
            scrollAttempts += 1
            const { width, height } = await browser.getWindowRect()
            await browser.execute('mobile: scrollGesture', {
              left: Math.round(width * 0.08),
              top: Math.round(height * 0.18),
              width: Math.round(width * 0.84),
              height: Math.round(height * 0.68),
              direction: 'up',
              percent: 0.7,
            }).catch(() => {})
            await browser.pause(500)
          }

          return false
        },
        {
          timeout,
          interval: 500,
          timeoutMsg: 'Expected Upload identity document anchor on home screen after closing Verification is required screen',
        },
      )
      .then(() => true)
      .catch(() => false)
  }

  private async tapVerificationCloseFallback() {
    const tappedTryAgain = await this.tapFirstVisible(
      [
        this.tryAgainBtn,
        this.nativeButtonByText('Try again'),
        this.nativeButtonTextContains('Try again'),
        this.buttonByText('Try again'),
      ],
      3000,
    )

    if (tappedTryAgain) {
      await browser.pause(1000)
    }

    const tappedContinue = await this.tapFirstVisible(
      [
        this.postVerificationContinueBtn,
        this.verificationContinueBtn,
        this.nativeButtonByText('Continue'),
        this.nativeButtonTextContains('Continue'),
        this.buttonByText('Continue'),
      ],
      5000,
    )

    if (tappedContinue) {
      await browser.pause(1000)
    }

    return tappedTryAgain || tappedContinue
  }

  private async tapVerifyNow() {
    const verifyNowButton = (await this.infoContinueBtn.isDisplayed().catch(() => false))
      ? this.infoContinueBtn
      : this.buttonByText('Verify Now')

    await verifyNowButton.waitForExist({ timeout: 10000 })
    await browser.waitUntil(
      async () => (await verifyNowButton.getAttribute('enabled').catch(() => 'false')) === 'true',
      {
        timeout: 10000,
        interval: 300,
        timeoutMsg: 'Expected Verify Now button to become enabled',
      }
    )
    await this.tapElementCenter(verifyNowButton)

    await browser.waitUntil(
      async () => !(await this.isVerificationRequiredScreenShown()),
      {
        timeout: Number(process.env.ONBOARDING_AFTER_VERIFY_NOW_TIMEOUT_MS || 15000),
        interval: 500,
        timeoutMsg: 'Expected to leave Verification is required screen after tapping Verify Now',
      }
    ).catch(() => {})

    await this.debugAfterVerifyNow()

    if (process.env.ONBOARDING_COMPLETE_ONFIDO_KYC === 'true' && process.env.ONBOARDING_SKIP_KYC_AFTER_VERIFY_NOW !== 'true') {
      await this.completeKycVerification()
    } else if (process.env.ONBOARDING_SKIP_KYC_AFTER_VERIFY_NOW === 'true') {
      await this.waitForOnfidoOpenedAfterVerifyNow()
      await this.goBackToHomeAfterOnfido()
    } else if (process.env.ONBOARDING_SKIP_KYC_AFTER_VERIFY_NOW !== 'true') {
      await this.avoidOnfidoVerification()
    }
  }

  private async waitForOnfidoOpenedAfterVerifyNow() {
    await browser.switchContext('NATIVE_APP').catch(() => {})

    await browser.waitUntil(
      async () => {
        const currentActivity = await browser.getCurrentActivity().catch(() => '')
        if (/OnfidoActivity/i.test(currentActivity)) return true

        return (
          (await this.text('Choose your document').isDisplayed().catch(() => false)) ||
          (await this.onfidoTitle.isDisplayed().catch(() => false)) ||
          (await this.onfidoDocumentList.isDisplayed().catch(() => false))
        )
      },
      {
        timeout: Number(process.env.ONBOARDING_ONFIDO_OPEN_TIMEOUT_MS || 30000),
        interval: 500,
        timeoutMsg: 'Expected the next Onfido screen after tapping Verify Now',
      }
    )
  }

  private async goBackToHomeAfterOnfido() {
    await browser.back()

    await browser.waitUntil(
      async () => {
        await this.dismissKnownAndroidBlockingPopups(3).catch(() => {})
        const homeShown =
          (await this.homeRoot.isDisplayed().catch(() => false)) ||
          (await this.homeRoot.isExisting().catch(() => false))
        if (homeShown) return true

        const currentActivity = await browser.getCurrentActivity().catch(() => '')
        return /DashboardActivity/i.test(currentActivity)
      },
      {
        timeout: Number(process.env.ONBOARDING_HOME_AFTER_ONFIDO_BACK_TIMEOUT_MS || 45000),
        interval: 500,
        timeoutMsg: 'Expected Home screen with blocking popup dismissed after returning from Onfido',
      }
    )

    await this.dismissKnownAndroidBlockingPopups(3).catch(() => {})
  }

  private async debugAfterVerifyNow() {
    if (process.env.ONBOARDING_DEBUG_AFTER_VERIFY_NOW !== 'true') return

    await browser.pause(Number(process.env.ONBOARDING_DEBUG_AFTER_VERIFY_NOW_PAUSE_MS || 5000))

    const contexts = await browser.getContexts().catch(() => [])
    console.log(`[Onboarding] Contexts after Verify Now: ${JSON.stringify(contexts)}`)

    const source = await browser.getPageSource().catch((error) => `Failed to get page source: ${error}`)
    const interestingLines = source
      .split('\n')
      .filter((line) =>
        /resource-id=|content-desc=|text=|Onfido|onfido|Document|document|Passport|passport|Identity|identity|Verify|verify/.test(line)
      )
      .slice(0, 160)

    console.log(`[Onboarding] Source after Verify Now:\n${interestingLines.join('\n')}`)
  }

  private async completeKycVerification() {
    await browser.switchContext('NATIVE_APP').catch(() => {})

    await this.selectDriverLicense()
    await this.captureDocumentSide('front')
    await this.captureDocumentSide('back')
    await this.completeFaceVideoVerification()
    await this.completeProofOfAddress()
    await this.waitForOnboardingComplete()
  }

  private async avoidOnfidoVerification() {
    await browser.switchContext('NATIVE_APP').catch(() => {})

    const onfidoShown = await browser.waitUntil(
      async () => {
        const currentActivity = await browser.getCurrentActivity().catch(() => '')
        if (/OnfidoActivity/i.test(currentActivity)) return true

        return (
          (await this.text('Choose your document').isDisplayed().catch(() => false)) ||
          (await this.onfidoTitle.isDisplayed().catch(() => false)) ||
          (await this.onfidoDocumentList.isDisplayed().catch(() => false))
        )
      },
      {
        timeout: Number(process.env.ONBOARDING_ONFIDO_AVOID_TIMEOUT_MS || 30000),
        interval: 500,
        timeoutMsg: 'Expected Onfido to open after Verify Now',
      }
    ).catch(() => false)

    if (!onfidoShown) return

    const tappedExit = await this.tapFirstVisible(
      [
        this.byId('action_exit_flow'),
        this.contentDesc('Exit'),
        this.nativeButtonByText('Exit'),
        this.contentDesc('Close'),
        this.contentDesc('back'),
      ],
      10000,
    )

    if (!tappedExit) {
      await browser.back().catch(() => {})
    }

    await this.tapFirstVisible(
      [
        this.nativeButtonByText('Leave'),
        this.nativeButtonByText('Yes, leave'),
        this.nativeButtonByText('Exit'),
        this.buttonByText('Leave'),
        this.buttonByText('Yes, leave'),
        this.text('Leave'),
        this.text('Yes, leave'),
      ],
      4000,
    ).catch(() => false)

    await browser.waitUntil(
      async () => {
        const currentActivity = await browser.getCurrentActivity().catch(() => '')
        if (!/OnfidoActivity/i.test(currentActivity)) return true
        return this.isVerificationRequiredScreenShown()
      },
      {
        timeout: Number(process.env.ONBOARDING_ONFIDO_EXIT_TIMEOUT_MS || 15000),
        interval: 500,
        timeoutMsg: 'Expected to leave Onfido after tapping exit',
      }
    ).catch(() => {})

    if (await this.isVerificationRequiredScreenShown().catch(() => false)) {
      // Onfido returns to the verification info screen; continue through the
      // existing close-and-find-anchor flow instead of relaunching immediately.
      await this.closeVerificationRequiredScreen()
      return
    }

    if (browser.isAndroid) {
      await this.relaunchAndroidAndUnlockToHome(process.env.ONBOARDING_PIN || '2468')
    }
  }

  private async selectDriverLicense() {
    await this.waitForAnyVisible(
      [
        this.text('Choose your document'),
        this.onfidoTitle,
        this.onfidoDocumentList,
      ],
      Number(process.env.ONBOARDING_ONFIDO_DOCUMENT_TIMEOUT_MS || 60000)
    )

    await this.selectOnfidoIssuingCountryIfNeeded()

    const driverLicense = await this.waitForAnyVisible(this.driverLicenseOptions(), 20000)

    await this.tapElementCenter(driverLicense)
  }

  private async selectOnfidoIssuingCountryIfNeeded() {
    if (await this.isDriverLicenseVisible()) return

    const currentCountry = await this.onfidoCountryName.getText().catch(() => '')
    if (currentCountry && !/select issuing country/i.test(currentCountry)) {
      return
    }

    const country = process.env.ONBOARDING_ONFIDO_ISSUING_COUNTRY || 'Malta'
    await this.onfidoCountryPicker.waitForExist({ timeout: 15000 })
    await this.tapElementCenter(this.onfidoCountryPicker)

    const searchInput = await this.waitForAnyVisible(
      [
        this.visibleNativeInput,
        this.textContains(country),
        this.contentDescContains(country),
      ],
      10000
    ).catch(() => undefined)

    if (searchInput) {
      const className = await searchInput.getAttribute('class').catch(() => '')
      if (className === 'android.widget.EditText') {
        await this.typeIntoSearchInput(searchInput, country)
      }
    }

    const countryCandidates = () => [
      this.optionByLabel(country),
      this.clickableTextItemContains(country),
      this.textContains(country),
      this.contentDescContains(country),
    ]

    const selectCountry = async (timeout = 1500) => this.tapFirstVisible(countryCandidates(), timeout)

    let selected = await selectCountry()

    if (!selected) {
      const countryInScrollable = $(
        `//*[contains(@text,"${country}") or contains(@content-desc,"${country}")]`
      )
      selected = await this.tapFirstVisible([countryInScrollable, ...countryCandidates()], 5000)
    }

    for (let attempt = 0; !selected && attempt < 40; attempt += 1) {
      await browser.execute('mobile: scrollGesture', {
        left: 40,
        top: 520,
        width: 1000,
        height: 1550,
        direction: 'down',
        percent: 0.85,
      }).catch(() => {})
      await browser.pause(200)
      selected = await selectCountry()
    }

    if (!selected) {
      throw new Error(`Unable to select Onfido issuing country: ${country}`)
    }

    await browser.waitUntil(
      async () =>
        (await this.isDriverLicenseVisible()) ||
        (await this.onfidoCountryName.getText().catch(() => '')).includes(country),
      {
        timeout: 15000,
        interval: 500,
        timeoutMsg: `Expected Onfido issuing country ${country} to be selected`,
      }
    )
  }

  private driverLicenseOptions() {
    return ['Driver’s license', 'Driving licence'].flatMap((label) => [
      this.clickableTextItem(label),
      this.clickableTextItemContains(label),
      this.text(label),
      this.textContains(label),
    ])
  }

  private async isDriverLicenseVisible() {
    for (const option of this.driverLicenseOptions()) {
      if (await option.isDisplayed().catch(() => false)) return true
    }

    return false
  }

  private async captureDocumentSide(side: 'front' | 'back') {
    await this.waitForOnfidoCameraPrompt(side)

    await this.injectOnfidoCameraMedia(side)

    const settleMs = Number(process.env.ONBOARDING_ONFIDO_CAMERA_SETTLE_MS || 2500)
    if (settleMs > 0) {
      await browser.pause(settleMs)
    }

    await this.onfidoCaptureButton.waitForExist({ timeout: 20000 })
    await this.tapElementCenter(this.onfidoCaptureButton)
    await this.confirmCapturedDocumentSide(side)
  }

  private onfidoCameraPromptCandidates(side: 'front' | 'back') {
    const sideText = side === 'front' ? 'front' : 'back'

    return [
      this.textContains(`Position the ${sideText}`),
      this.textContains(`${sideText} of your document`),
      this.textContains(`${sideText} of your driving`),
      this.textContains(`${sideText} of your driver`),
      this.contentDescContains(`Position the ${sideText}`),
      this.contentDescContains(`${sideText} of your document`),
      this.contentDescContains(`${sideText} of your driving`),
      this.contentDescContains(`${sideText} of your driver`),
    ]
  }

  private async waitForOnfidoCameraPrompt(side: 'front' | 'back', timeout = Number(process.env.ONBOARDING_ONFIDO_CAMERA_TIMEOUT_MS || 60000)) {
    await this.waitForAnyVisible(this.onfidoCameraPromptCandidates(side), timeout)
  }

  private async injectOnfidoCameraMedia(side: 'front' | 'back') {
    const videoUrl = side === 'front'
      ? process.env.ONBOARDING_CAMERA_FRONT_VIDEO_MEDIA_URL
      : process.env.ONBOARDING_CAMERA_BACK_VIDEO_MEDIA_URL
    const imageUrl = side === 'front'
      ? process.env.ONBOARDING_CAMERA_FRONT_MEDIA_URL
      : process.env.ONBOARDING_CAMERA_BACK_MEDIA_URL
    const videoInjectionEnabled = process.env.BS_ENABLE_CAMERA_VIDEO_INJECTION !== 'false'
    const imageInjectionEnabled = process.env.BS_ENABLE_CAMERA_IMAGE_INJECTION !== 'false'
    const preferVideo =
      process.env.ONBOARDING_DOCUMENT_CAMERA_INJECTION !== 'image' &&
      videoInjectionEnabled &&
      Boolean(videoUrl)
    const mediaUrl = preferVideo
      ? videoUrl
      : (imageInjectionEnabled ? imageUrl : undefined) || (videoInjectionEnabled ? videoUrl : undefined)

    if (!mediaUrl) {
      console.warn(`[Onboarding] Skipping ${side} camera media injection because BrowserStack camera injection is disabled`)
      return
    }

    if (process.env.BROWSERSTACK !== 'true') {
      console.warn(`[Onboarding] Skipping ${side} camera media injection outside BrowserStack: ${mediaUrl}`)
      return
    }

    const useVideo = preferVideo || (!imageUrl && Boolean(videoUrl))
    const action = useVideo ? 'cameraVideoInjection' : 'cameraImageInjection'
    const argumentsKey = useVideo ? 'videoUrl' : 'imageUrl'

    await browser.execute(`browserstack_executor: ${JSON.stringify({
      action,
      arguments: {
        [argumentsKey]: mediaUrl,
      },
    })}`)
    console.log(`[Onboarding] Injected ${side} ${useVideo ? 'video' : 'image'} camera media: ${mediaUrl}`)
  }

  private async confirmCapturedDocumentSide(side: 'front' | 'back') {
    await browser.pause(Number(process.env.ONBOARDING_ONFIDO_CAPTURE_REVIEW_PAUSE_MS || 1500))

    const nextSide = side === 'front' ? 'back' : undefined
    const destinationReached = async () => {
      if (nextSide) {
        for (const candidate of this.onfidoCameraPromptCandidates(nextSide)) {
          if (await candidate.isDisplayed().catch(() => false)) return true
        }
      }

      return (
        (await this.isOnfidoMotionIntroShown()) ||
        (await this.proofOfAddressWebView.isDisplayed().catch(() => false)) ||
        (await this.proofOfAddressRoot.isDisplayed().catch(() => false)) ||
        (await this.text('Verify your address').isDisplayed().catch(() => false)) ||
        (await this.text('Submit bill').isDisplayed().catch(() => false))
      )
    }

    if (await destinationReached()) return

    const confirmCandidates = [
      this.nativeButtonByText('Submit'),
      this.nativeButtonByText('Submit photo'),
      this.nativeButtonByText('Continue'),
      this.nativeButtonByText('Confirm'),
      this.nativeButtonByText('Use photo'),
      this.nativeButtonByText('Looks good'),
      this.nativeButtonTextContains('Submit'),
      this.nativeButtonTextContains('Continue'),
      this.nativeButtonTextContains('Confirm'),
      this.nativeButtonTextContains('Use photo'),
      this.nativeButtonTextContains('Looks good'),
      this.nativeButtonDescriptionContains('Submit'),
      this.nativeButtonDescriptionContains('Continue'),
      this.nativeButtonDescriptionContains('Confirm'),
      this.nativeButtonDescriptionContains('Use photo'),
      this.textContains('Submit'),
      this.textContains('Continue'),
      this.textContains('Confirm'),
      this.textContains('Use photo'),
      this.textContains('Looks good'),
      this.contentDescContains('Submit'),
      this.contentDescContains('Continue'),
      this.contentDescContains('Confirm'),
      this.contentDescContains('Use photo'),
    ]

    const deadline = Date.now() + Number(process.env.ONBOARDING_ONFIDO_CAPTURE_CONFIRM_TIMEOUT_MS || 45000)
    let usedBottomFallback = false

    while (Date.now() < deadline) {
      if (await destinationReached()) return

      const tapped = await this.tapFirstVisible(confirmCandidates, 1500)
      if (!tapped && !usedBottomFallback) {
        usedBottomFallback = true
        await this.tapByRatio(0.5, 0.9)
      }

      await browser.pause(1000)
    }

    if (await destinationReached()) return

    const source = await browser.getPageSource().catch(() => '')
    if (/motionIntroStartRecordingButton|Record a video|position your face|turn your head/i.test(source)) return

    const interesting = source
      .split('\n')
      .filter((line) =>
        /resource-id=|content-desc=|text=|Submit|Continue|Confirm|Use photo|Retake|document|Document|photo|Photo|front|back|Record a video|Start recording|motionIntro/i.test(
          line,
        ),
      )
      .slice(0, 120)
      .join('\n')

    throw new Error(`Onfido did not advance after capturing ${side} side. Visible source:\n${interesting}`)
  }

  private async isOnfidoMotionIntroShown() {
    const shown =
      (await this.onfidoMotionIntroStartRecordingBtn.isDisplayed().catch(() => false)) ||
      (await this.text('Record a video').isDisplayed().catch(() => false)) ||
      (await this.textContains('position your face').isDisplayed().catch(() => false)) ||
      (await this.textContains('turn your head').isDisplayed().catch(() => false))

    if (shown) return true

    const source = await browser.getPageSource().catch(() => '')
    return /motionIntroStartRecordingButton|Record a video|position your face|turn your head/i.test(source)
  }

  private async injectOnfidoFaceCameraMedia() {
    const videoUrl = process.env.ONBOARDING_CAMERA_LIVE_VIDEO_MEDIA_URL
    if (videoUrl) {
      if (process.env.BS_ENABLE_CAMERA_VIDEO_INJECTION === 'false') {
        console.warn(`[Onboarding] Skipping face video camera injection because BS_ENABLE_CAMERA_VIDEO_INJECTION=false: ${videoUrl}`)
        return
      }

      if (process.env.BROWSERSTACK !== 'true') {
        console.warn(`[Onboarding] Skipping face video camera injection outside BrowserStack: ${videoUrl}`)
        return
      }

      await browser.execute(`browserstack_executor: ${JSON.stringify({
        action: 'cameraVideoInjection',
        arguments: {
          videoUrl,
        },
      })}`)
      console.log(`[Onboarding] Injected face video camera media: ${videoUrl}`)
      return
    }

    const mediaUrl = process.env.ONBOARDING_CAMERA_FACE_MEDIA_URL || process.env.ONBOARDING_CAMERA_LIVE_MEDIA_URL
    if (!mediaUrl) return

    if (process.env.BROWSERSTACK !== 'true') {
      console.warn(`[Onboarding] Skipping face camera media injection outside BrowserStack: ${mediaUrl}`)
      return
    }

    await browser.execute(`browserstack_executor: ${JSON.stringify({
      action: 'cameraImageInjection',
      arguments: {
        imageUrl: mediaUrl,
      },
    })}`)
    console.log(`[Onboarding] Injected face camera media: ${mediaUrl}`)
  }

  private async completeFaceVideoVerification() {
    const motionShown = await browser.waitUntil(
      async () =>
        (await this.isOnfidoMotionIntroShown()) ||
        (await this.proofOfAddressWebView.isDisplayed().catch(() => false)) ||
        (await this.proofOfAddressRoot.isDisplayed().catch(() => false)) ||
        (await this.text('Verify your address').isDisplayed().catch(() => false)) ||
        (await this.text('Submit bill').isDisplayed().catch(() => false)),
      {
        timeout: Number(process.env.ONBOARDING_ONFIDO_MOTION_TIMEOUT_MS || 60000),
        interval: 1000,
        timeoutMsg: 'Expected Onfido motion intro or proof-of-address screen after document capture',
      }
    ).then(() => this.isOnfidoMotionIntroShown())

    if (!motionShown) return

    await this.injectOnfidoFaceCameraMedia()

    const startRecording = (await this.onfidoMotionIntroStartRecordingBtn.isDisplayed().catch(() => false))
      ? this.onfidoMotionIntroStartRecordingBtn
      : this.nativeButtonByText('Start recording')

    await startRecording.waitForExist({ timeout: 15000 })
    await this.tapElementCenter(startRecording)

    const motionDeadline = Date.now() + Number(process.env.ONBOARDING_ONFIDO_MOTION_COMPLETE_TIMEOUT_MS || 90000)
    while (Date.now() < motionDeadline) {
      if (
        (await this.proofOfAddressWebView.isDisplayed().catch(() => false)) ||
        (await this.proofOfAddressRoot.isDisplayed().catch(() => false)) ||
        (await this.text('Verify your address').isDisplayed().catch(() => false)) ||
        (await this.text('Submit bill').isDisplayed().catch(() => false)) ||
        (await this.onboardingCompleteScreen.isDisplayed().catch(() => false))
      ) {
        return
      }

      await browser.pause(1000)
    }

    const source = await browser.getPageSource().catch(() => '')
    const interesting = source
      .split('\n')
      .filter((line) =>
        /resource-id=|content-desc=|text=|Record a video|Start recording|face|Face|camera|Camera|ProofOfAddress|Verify your address|Submit bill|error|Error|failed|Failed/i.test(
          line,
        ),
      )
      .slice(0, 140)
      .join('\n')

    throw new Error(`Expected proof-of-address or completion screen after Onfido face recording. Visible source:\n${interesting}`)
  }

  private async completeProofOfAddress() {
    await this.waitForAnyVisible(
      [
        this.proofOfAddressWebView,
        this.proofOfAddressRoot,
        this.text('Verify your address'),
        this.text('Submit bill'),
      ],
      Number(process.env.ONBOARDING_PROOF_OF_ADDRESS_TIMEOUT_MS || 90000)
    )

    await this.selectProofOfAddressDocumentType()
    await this.continueProofOfAddressInstructions()
    await this.uploadProofOfAddressFile()
  }

  private async selectProofOfAddressDocumentType() {
    const alreadyOnSubmitBill = await this.text('Submit bill').isDisplayed().catch(() => false)
    if (alreadyOnSubmitBill) return

    const bankStatement = this.nativeButtonTextContains('Bank or building society statement')
    await bankStatement.waitForExist({ timeout: 30000 })
    await this.tapElementCenter(bankStatement)
  }

  private async continueProofOfAddressInstructions() {
    await this.text('Submit bill').waitForExist({ timeout: 30000 })

    const continueButton = this.nativeButtonByText('Continue')
    if (await continueButton.isDisplayed().catch(() => false)) {
      await this.tapElementCenter(continueButton)
    }

    await this.waitForAnyVisible(
      [
        this.nativeButtonByText('Upload file'),
        this.nativeButtonByText('Take photo'),
        this.text('Take a photo with your phone'),
      ],
      30000
    )
  }

  private async uploadProofOfAddressFile() {
    const uploadButton = this.nativeButtonByText('Upload file')
    await uploadButton.waitForExist({ timeout: 30000 })

    const localPath =
      process.env.ONBOARDING_PROOF_OF_ADDRESS_PATH ||
      resolve(process.cwd(), 'src/fixtures/onboarding/proof_of_address.pdf')
    const remoteName = process.env.ONBOARDING_PROOF_OF_ADDRESS_REMOTE_NAME || basename(localPath).replace(/\s+/g, '_')
    const remotePath = `/sdcard/Download/${remoteName}`

    await driver.pushFile(remotePath, readFileSync(localPath).toString('base64'))

    await this.tapElementCenter(uploadButton)
    await this.pickAndroidFile(remoteName)
  }

  private async pickAndroidFile(fileName: string) {
    const fileNameWithoutExtension = fileName.replace(/\.[^.]+$/, '')

    const fileCandidate = await this.waitForAnyVisible(
      [
        this.text(fileName),
        this.text(fileNameWithoutExtension),
        $(`//*[contains(@text,"${fileNameWithoutExtension}") or contains(@content-desc,"${fileNameWithoutExtension}")]`),
        $(`//*[contains(@content-desc,"${fileNameWithoutExtension}") or contains(@text,"${fileNameWithoutExtension}")]`),
      ],
      Number(process.env.ONBOARDING_ANDROID_FILE_PICKER_TIMEOUT_MS || 30000)
    )

    await this.tapElementCenter(fileCandidate)

    await this.tapFirstVisible(
      [
        this.nativeButtonByText('Select'),
        this.nativeButtonByText('Open'),
        this.nativeButtonByText('Done'),
        this.text('Select'),
        this.text('Open'),
        this.text('Done'),
      ],
      5000
    )
  }

  private async waitForOnboardingComplete() {
    await browser.switchContext('NATIVE_APP').catch(() => {})

    await browser.waitUntil(
      async () => {
        const completeScreenShown = await this.onboardingCompleteScreen.isDisplayed().catch(() => false)
        const accountCompleteShown = await this.text('Account Complete').isDisplayed().catch(() => false)
        return completeScreenShown || accountCompleteShown
      },
      {
        timeout: Number(process.env.ONBOARDING_COMPLETE_TIMEOUT_MS || 120000),
        interval: 1000,
        timeoutMsg: 'Expected Account Complete screen after KYC submission',
      }
    )

    const letMeInShown = await this.onboardingLetMeInBtn.isDisplayed().catch(() => false)
    let tappedLetMeIn = false
    if (letMeInShown && process.env.ONBOARDING_TAP_LET_ME_IN_ON_COMPLETE === 'true') {
      await this.tapElementCenter(this.onboardingLetMeInBtn)
      tappedLetMeIn = true
    }

    if (browser.isAndroid && (tappedLetMeIn || (await this.homeRoot.isExisting().catch(() => false)))) {
      await browser.waitUntil(
        async () => {
          await this.dismissKnownAndroidBlockingPopups(3).catch(() => {})
          const homeShown =
            (await this.homeRoot.isDisplayed().catch(() => false)) ||
            (await this.homeRoot.isExisting().catch(() => false))
          if (homeShown) return true

          const currentActivity = await browser.getCurrentActivity().catch(() => '')
          return /DashboardActivity/i.test(currentActivity)
        },
        {
          timeout: Number(process.env.ONBOARDING_HOME_AFTER_LET_ME_IN_TIMEOUT_MS || 30000),
          interval: 500,
          timeoutMsg: 'Expected Android Home after tapping Let me in on onboarding complete',
        }
      ).catch(() => {})

      await this.dismissKnownAndroidBlockingPopups(3).catch(() => {})
    }
  }

  private async fillDetailsAndAddress(
    detailsData: Required<Pick<OnboardingData, 'company' | 'occupation' | 'previousEmployment'>>,
    addressData: OnboardingAddress
  ) {
    const detailsFirst = await this.isLastPersonalDetailsScreenDisplayed(5000)
    if (detailsFirst) {
      await this.fillLastPersonalDetails(detailsData)
      await this.fillHomeAddress(addressData)
      return
    }

    await this.fillHomeAddress(addressData)

    const detailsAfterAddress = await this.isLastPersonalDetailsScreenDisplayed(5000)
    if (detailsAfterAddress) {
      await this.fillLastPersonalDetails(detailsData)
    }
  }

  async prepareSmokeOnboarding(data: OnboardingData = {}) {
    const generatedPhone = generateUniqueMalteseMobileNumber()
    const pin = data.pin || process.env.ONBOARDING_PIN || '2468'
    const generatedName = randomOnboardingName()
    if (browser.isAndroid) {
      this.onboardingSomethingWentWrongRestarts = 0
    console.log(`[Onboarding] Generated phone: ${generatedPhone.otpPhone}`)
    await this.prepareStart()
    await this.enterMobile(generatedPhone.local)
    } else {
      console.log(`[Onboarding][iOS] Generated phone: ${generatedPhone.otpPhone}`)
    await loginPage.prepare()
    await loginPage.selectCountry('Malta')
    await loginPage.enterMobile(generatedPhone.local)
    await loginPage.continue()
    }
    return { data, generatedPhone, pin, generatedName }
  }

  async openApplicantNameForm() {
    const context = await this.prepareSmokeOnboarding()
    await this.verifySmokeOnboardingMobile(context)
    await this.onboardingNameScreen.waitForDisplayed({ timeout: 30000 })
  }

  async prepareValidationPersonalDetails() {
    await this.openApplicantNameForm()
    await this.setValidationPersonalNames('John', 'Borg')
    await this.verifyValidationPersonalDetailsReady()
  }

  async setValidationPersonalNames(firstName: string, lastName: string) {
    await this.onboardingNameScreen.waitForDisplayed({ timeout: 10000 })
    for (const [field, value] of [[this.onboardingFirstNameInput, firstName], [this.onboardingLastNameInput, lastName]] as const) {
      await field.waitForDisplayed({ timeout: 10000 })
      if (browser.isIOS) {
        await this.typeIOSTextInput(field, value)
      } else {
        await field.clearValue()
        if (value) await field.setValue(value)
      }
      const actual = browser.isIOS ? await field.getAttribute('value') : await field.getText()
      if (value && actual !== value) throw new Error('TEST_PRECONDITION: onboarding name input did not retain its validation value')
      if (!value && actual) {
        const placeholder = browser.isIOS ? await field.getAttribute('placeholderValue') : await field.getAttribute('hint')
        if (actual !== placeholder) {
          throw new Error('TEST_PRECONDITION: onboarding name input did not clear')
        }
      }
    }
    if (browser.isIOS) {
      await this.dismissIOSKeyboardIfOpen()
    } else {
      await browser.hideKeyboard().catch(() => {})
    }
  }

  async verifyValidationPersonalDetailsNext(enabled: boolean) {
    await this.onboardingNameScreen.waitForDisplayed({ timeout: 10000 })
    // Android 2.27.0 renders Next as one clickable view with no inner Button.
    const next = this.onboardingNameNextBtn
    if (!enabled && browser.isAndroid) {
      // With a name missing, Android 2.27.0 hides Next entirely instead of disabling it.
      await browser.waitUntil(async () => !await next.isExisting() || !await next.isEnabled(), {
        timeout: 10000,
        interval: 250,
        timeoutMsg: 'Onboarding personal details Next must be hidden or disabled',
      })
      return
    }
    if (browser.isIOS) {
      // SwiftUI reports this button's enabled flag unreliably (false with valid names), so check
      // behaviour: a blocked Next leaves the name screen in place.
      await next.waitForExist({ timeout: 10000 })
      if (enabled) return
      await this.tap(next).catch(() => {})
      await browser.pause(1500)
      if (!await this.onboardingNameScreen.isDisplayed().catch(() => false)) {
        throw new Error('Onboarding personal details Next must be disabled: tapping it left the name screen')
      }
      return
    }
    await waitForControlEnabled(next, enabled, 'Onboarding personal details Next')
  }

  async verifyNameFormKeyboardLayout(dismiss: boolean) {
    const next = this.onboardingNameNextBtn
    // Android 2.27.0 hides Next until both names are valid, so give it valid names to measure.
    if (browser.isAndroid && !await next.isExisting()) {
      await this.setValidationPersonalNames('John', 'Borg')
      await next.waitForExist({ timeout: 10000, timeoutMsg: 'Next should appear once both names are valid' })
    }
    if (await browser.isKeyboardShown()) {
      if (browser.isIOS) await this.dismissIOSKeyboardIfOpen()
      else await browser.hideKeyboard()
    }
    await browser.waitUntil(async () => !await browser.isKeyboardShown(), { timeout: 10000 })
    const before = await next.getLocation()
    await this.onboardingFirstNameInput.click()
    await browser.waitUntil(() => browser.isKeyboardShown(), { timeout: 10000 })
    await browser.waitUntil(async () => {
      return await next.isDisplayed() && (await next.getLocation()).y < before.y
    }, { timeout: 10000, timeoutMsg: 'Next must move above the keyboard' })

    if (!dismiss) return
    if (browser.isIOS) await this.dismissIOSKeyboardIfOpen()
    else await browser.hideKeyboard()
    await browser.waitUntil(async () => !await browser.isKeyboardShown(), { timeout: 10000 })
    await browser.waitUntil(async () => Math.abs((await next.getLocation()).y - before.y) <= 2, {
      timeout: 10000,
      timeoutMsg: 'Next must return to its initial position after dismissing the keyboard',
    })
  }

  private get validationPersonalNameError() {
    if (browser.isIOS) {
      return $('-ios predicate string:type == "XCUIElementTypeStaticText" AND ((label CONTAINS[c] "name" AND label CONTAINS[c] "invalid") OR label CONTAINS[c] "letters" OR label CONTAINS[c] "characters" OR label CONTAINS[c] "at least")')
    }
    const text = 'translate(concat(@text," ",@content-desc),"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz")'
    return $(`//*[ (contains(${text},"name") and contains(${text},"invalid")) or contains(${text},"letters") or contains(${text},"characters") or contains(${text},"at least")]`)
  }

  async verifyValidationPersonalDetailsReady() {
    await this.verifyValidationPersonalDetailsNext(true)
    if (await this.validationPersonalNameError.isDisplayed()) {
      throw new Error('TEST_PRECONDITION: valid onboarding names already show a validation error')
    }
  }

  /**
   * TC3087 (Android 2.28): with valid names and the network off, Next shows the offline alert instead of creating the
   * applicant, and the name screen stays. The caller switches the network off first.
   */
  async verifyPersonalDetailsSubmitOfflineAndroid() {
    const next = this.onboardingNameNextBtn
    await next.waitForExist({ timeout: 10000 })
    await next.click()
    const offline = $('//*[contains(@text,"check your Wi-Fi") or contains(@text,"currently offline") or contains(@text,"No internet") or contains(@text,"offline")]')
    await offline.waitForExist({ timeout: 20000, timeoutMsg: 'TC3087: Next with no network showed no offline alert' })
    console.log(`[Onboarding] names offline: ${await offline.getText().catch(() => '')}`)
    if (await this.onboardingAddressScreen.isExisting().catch(() => false) || await this.onboardingDetailsScreen.isExisting().catch(() => false)) {
      throw new Error('TC3087: onboarding moved past the name step with no network')
    }
    await $('//*[@text="OK" or @resource-id="android:id/button1"]').click().catch(() => {})
    await this.onboardingNameScreen.waitForExist({ timeout: 10000, timeoutMsg: 'TC3087: the name screen did not stay after the offline alert' })
  }

  async verifyValidationPersonalDetailsRejected() {
    const next = this.onboardingNameNextBtn
    await next.waitForExist({ timeout: 10000 })
    if (await next.isEnabled()) {
      await next.click()
      await this.validationPersonalNameError.waitForDisplayed({ timeout: 10000 })
      await this.verifyValidationPersonalDetailsNext(true)
    } else {
      await this.verifyValidationPersonalDetailsNext(false)
    }
    await this.onboardingNameScreen.waitForDisplayed({ timeout: 10000 })
  }

  async verifySmokeOnboardingMobile(context: Awaited<ReturnType<OnboardingPage['prepareSmokeOnboarding']>>) {
    const { data, generatedPhone, pin, generatedName } = context
    await this.enterPinTwice(pin)
    await this.completeOtp(generatedPhone.otpPhone)
    await this.continueAfterVerification()
  }

  async openApplicantOtpValidation() {
    const context = await this.prepareSmokeOnboarding()
    await this.enterPinTwice(context.pin)
    // iOS: the OTP field can be in the tree without WDA reporting it displayed; existence is the anchor.
    if (browser.isIOS) {
      await this.otpInput.waitForExist({ timeout: 30000 }).catch(async (error) => {
        const src = String(await browser.getPageSource().catch(() => ''))
        const texts = [...new Set([...src.matchAll(/ (?:name|label)="([^"]{1,60})"/g)].map((m) => m[1]))]
        console.log(`[Onboarding] OTP screen missing after PIN; screen shows: ${texts.join(' | ').slice(0, 1000)}`)
        throw error
      })
      return
    }
    await this.otpInput.waitForDisplayed({ timeout: 30000 })
  }

  /** Lead TC5647 (iOS 2.26): a new applicant's SMS code screen with the network off (see OfflinePage). */
  async verifyApplicantSmsCodeOfflineIOS() {
    await this.openApplicantOtpValidation()
    const { default: offline } = await import('./OfflinePage')
    await offline.verifySmsCodeOfflineIOS(this.otpInput)
  }

  /**
   * Lead TC5668 (iOS 2.26): on the names step with the network off, Next shows an offline message and the step stays;
   * once the network is back Next moves on to the address step. Call after verifySmokeOnboardingMobile.
   */
  async verifyNamesStepOfflineIOS(context: Awaited<ReturnType<OnboardingPage['prepareSmokeOnboarding']>>) {
    await this.onboardingNameScreen.waitForExist({ timeout: 30000, timeoutMsg: 'TEST_PRECONDITION: names step not shown (iOS)' })
    await this.typeElement(this.onboardingFirstNameInput, context.data.firstName || context.generatedName.firstName)
    await this.typeElement(this.onboardingLastNameInput, context.data.lastName || context.generatedName.lastName)
    await browser.hideKeyboard().catch(() => {})
    const { default: offline } = await import('./OfflinePage')
    await offline.verifyOnboardingStepOfflineIOS(this.onboardingNameNextBtn, this.onboardingNameScreen)
    await this.tapNextButton(this.onboardingNameNextBtn)
    await browser.waitUntil(async () => (await this.onboardingAddress1Input.isExisting().catch(() => false)) || (await this.onboardingAddressScreen.isExisting().catch(() => false)),
      { timeout: 30000, interval: 500, timeoutMsg: 'TC5668: Next did not reach the address step once the network was back (iOS)' })
  }

  async verifyApplicantOtpAllowsRetry() {
    const error = browser.isIOS
      ? $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label CONTAINS[c] "Entered code is incorrect" OR label CONTAINS[c] "OTP code is wrong")')
      // The backend may answer a wrong code with "Too many attempts…" instead of "Entered code is incorrect";
      // both come as the same inline error under the code field, which is what TC3106 checks.
      : $('(//*[contains(@resource-id,"tvMobileVerificationError")] | //*[contains(@text,"Entered code is incorrect") or contains(@text,"OTP code is wrong") or contains(@text,"Invalid code")])[1]')
    await this.otpInput.click()
    await this.otpInput.addValue('000000')
    if (browser.isIOS) await error.waitForExist({ timeout: 15000 })
    else await error.waitForDisplayed({ timeout: 15000 })
    await this.otpInput.waitForEnabled({ timeout: 10000 })
    await this.otpInput.clearValue()
    await this.otpInput.addValue('1')
    if (browser.isIOS) await error.waitForExist({ reverse: true, timeout: 10000 })
    else await error.waitForDisplayed({ reverse: true, timeout: 10000 })
  }

  /**
   * Lead TC5311 (iOS 2.26): on a new applicant's SMS code screen (generated number), wrong codes are typed until the
   * tries run out; the screen then says the code entry is locked / there were too many attempts and takes no more
   * codes. Returns the messages seen per try. Only a throwaway number is locked.
   */
  async verifyApplicantOtpLocksAfterTriesIOS(maxTries = 5) {
    await this.openApplicantOtpValidation()
    const message = $('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label CONTAINS[c] "incorrect" OR label CONTAINS[c] "wrong" OR label CONTAINS[c] "invalid" OR label CONTAINS[c] "attempt" OR label CONTAINS[c] "locked" OR label CONTAINS[c] "blocked" OR label CONTAINS[c] "try again" OR label CONTAINS[c] "too many")')
    const lockWords = /ran out of tries|cooldown|too many|locked|blocked|try again later|no more|exceeded|maximum/i
    const seen: string[] = []
    let locked = ''
    for (let i = 1; i <= maxTries && !locked; i += 1) {
      await this.otpInput.click().catch(() => {})
      await this.otpInput.clearValue().catch(() => {})
      await this.otpInput.addValue(`00000${i % 10}`)
      await message.waitForExist({ timeout: 15000 }).catch(() => {})
      await browser.pause(1500)
      const texts = [...String(await browser.getPageSource().catch(() => '')).matchAll(/<XCUIElementTypeStaticText [^>]*?label="([^"]{3,160})"/g)].map((m) => m[1])
      const msg = texts.find((t) => /incorrect|wrong|invalid|attempt|locked|blocked|try again|too many|exceeded|maximum/i.test(t)) || ''
      seen.push(`${i}: ${msg || '(none)'}`)
      console.log(`[Onboarding] TC5311 try ${i}: ${msg || '(no message)'}`)
      if (lockWords.test(msg)) locked = msg
      if (!(await this.otpInput.isExisting().catch(() => false)) && !locked) {
        locked = `left the code screen: ${texts.slice(0, 8).join(' | ')}`
      }
    }
    console.log(`[Onboarding] TC5311 tries: ${seen.join(' ; ')}`)
    if (!locked) throw new Error(`TC5311: ${maxTries} wrong codes did not lock the code entry (iOS): ${seen.join(' ; ')}`)
    // Remaining tries are counted down before the lock ("2 tries remaining", "1 tries remaining").
    if (!seen.some((t) => /\d+ tries? remaining/i.test(t))) throw new Error(`TC5311: wrong codes did not show the remaining tries before the lock (iOS): ${seen.join(' ; ')}`)
    // Once locked, one more code is still refused with the same message.
    await this.otpInput.click().catch(() => {})
    await this.otpInput.clearValue().catch(() => {})
    await this.otpInput.addValue('000009')
    await browser.pause(4000)
    const after = [...String(await browser.getPageSource().catch(() => '')).matchAll(/<XCUIElementTypeStaticText [^>]*?label="([^"]{3,160})"/g)].map((m) => m[1])
    const still = after.find((t) => lockWords.test(t)) || ''
    console.log(`[Onboarding] TC5311 a code after the lock: ${still || after.slice(0, 8).join(' | ')}`)
    if (!still) throw new Error(`TC5311: after the lock another code was not refused with the lock message (iOS): ${after.slice(0, 8).join(' | ')}`)
    return { locked, seen }
  }

  async fillSmokeOnboardingPersonalDetails(context: Awaited<ReturnType<OnboardingPage['prepareSmokeOnboarding']>>) {
    const { data, generatedPhone, pin, generatedName } = context
    await this.fillPersonalDetails({
      firstName: data.firstName || generatedName.firstName,
      lastName: data.lastName || generatedName.lastName,
    })
  }

  private async prepareOnboardingFormValidation() {
    const context = await this.prepareSmokeOnboarding()
    await this.verifySmokeOnboardingMobile(context)
    await this.fillSmokeOnboardingPersonalDetails(context)
    await browser.waitUntil(async () =>
      await this.onboardingAddressScreen.isDisplayed() || await this.onboardingDetailsScreen.isDisplayed(),
    { timeout: 30000, timeoutMsg: 'Expected Address or Employment after submitting valid names' })
    return context
  }

  private async openAddressForValidation() {
    await this.prepareOnboardingFormValidation()
    const detailsFirst = await this.onboardingDetailsScreen.isDisplayed()
    if (detailsFirst) {
      await this.fillLastPersonalDetails({ company: 'Moneybase QA', occupation: 'QA Automation', previousEmployment: 'QA Automation' })
    }

    await this.onboardingAddressScreen.waitForDisplayed({ timeout: 30000 })
    return { nextScreen: detailsFirst ? this.onboardingEmailScreen : this.onboardingDetailsScreen }
  }

  private async submitValidAddress(address: Omit<OnboardingAddress, 'addressLine2'>, nextScreen: ChainablePromiseElement) {
    await this.fillHomeAddress({ ...address, addressLine2: '' })
    await nextScreen.waitForDisplayed({ timeout: 30000, timeoutMsg: 'Expected onboarding to advance with Address Line 2 left blank' })
    await this.onboardingAddressScreen.waitForDisplayed({ reverse: true, timeout: 10000 })
  }

  /**
   * Lead TC5689: Address Line 1 and Address Line 2 keep at most `limit` characters. Types limit + 20 characters into
   * each and reads back what the field kept. Onboarding is left on the address screen.
   */
  async verifyAddressLinesLimited(limit = 100) {
    await this.openAddressForValidation()
    const long = 'Triq il-Kbira '.repeat(10).slice(0, limit + 20)
    const kept: Record<string, number> = {}
    for (const [name, field] of [['Address Line 1', this.onboardingAddress1Input], ['Address Line 2', this.onboardingAddress2Input]] as const) {
      await field.waitForExist({ timeout: 15000, timeoutMsg: `TC5689: ${name} is missing on the address screen` })
      if (browser.isIOS) await this.typeIOSTextInput(field, long)
      else { await field.clearValue(); await field.setValue(long) }
      const value = String(browser.isIOS ? await field.getAttribute('value') : await field.getText())
      kept[name] = value.length
    }
    if (browser.isIOS) await this.dismissIOSKeyboardIfOpen()
    else await browser.hideKeyboard().catch(() => {})
    console.log(`[Onboarding] TC5689 typed ${long.length} characters; kept ${JSON.stringify(kept)}`)
    const over = Object.entries(kept).filter(([, n]) => n > limit)
    if (over.length) {
      // The field takes the text: the limit may be enforced when the address is submitted. Complete the rest and try Next.
      await this.tap(this.onboardingAddressCountryBtn)
      await this.selectSearchOption(this.addressCountrySearchInput, 'Malta')
      await this.typeElement(this.onboardingCityInput, 'Valletta')
      await this.typeElement(this.onboardingPostcodeInput, 'VLT 1000')
      await this.tapNextButton(this.onboardingAddressNextBtn).catch(() => {})
      await browser.pause(3000)
      const stayed = await this.onboardingAddress1Input.isExisting().catch(() => false)
      const src = String(await browser.getPageSource().catch(() => ''))
      const labels = browser.isIOS
        ? [...src.matchAll(/<XCUIElementTypeStaticText [^>]*label="([^"]+)"/g)].map((m) => m[1])
        : [...src.matchAll(/ text="([^"]+)"/g)].map((m) => m[1])
      const message = labels.find((l) => /100|character|too long|maximum|max\b/i.test(l) && l.length < 160) || ''
      console.log(`[Onboarding] TC5689 Next with ${JSON.stringify(kept)} characters: stayed on address=${stayed}; message="${message}"`)
      if (!stayed) throw new Error(`TC5689: address lines of ${JSON.stringify(kept)} characters were accepted (limit ${limit}): onboarding moved past the address screen`)
      if (!message) throw new Error(`TC5689: ${over.map(([k, n]) => `${k} kept ${n}`).join(', ')} characters and Next shows no length message (limit ${limit})`)
      return
    }
    const short = Object.entries(kept).filter(([, n]) => n < limit)
    if (short.length) throw new Error(`TC5689: ${short.map(([k, n]) => `${k} kept only ${n}`).join(', ')} characters; ${limit} should fit`)
  }

  /**
   * Lead TC5667 (iOS 2.26): a new applicant who closes the app on the address step is brought back into onboarding
   * (after the passcode, if asked) instead of Home or the welcome screen. Nothing is submitted.
   */
  async verifyOnboardingResumesAfterRestartIOS() {
    const context = await this.prepareOnboardingFormValidation()
    const step = (await this.onboardingAddressScreen.isDisplayed().catch(() => false)) ? 'address' : 'employment'
    const caps = browser.capabilities as Record<string, unknown>
    const app = String(caps['appium:bundleId'] || caps.bundleId || process.env.BS_IOS_BUNDLE_ID || 'com.moneybase.quality')
    await browser.terminateApp(app)
    await browser.pause(2000)
    await browser.activateApp(app)
    const onboardingStep = async () =>
      (await this.onboardingAddressScreen.isDisplayed().catch(() => false)) ? 'address'
        : (await this.onboardingDetailsScreen.isDisplayed().catch(() => false)) ? 'employment'
          : (await this.onboardingNameScreen.isDisplayed().catch(() => false)) ? 'name'
            : (await this.onboardingEmailScreen.isDisplayed().catch(() => false)) ? 'email' : ''
    let typedPasscode = false
    let landed = ''
    await browser.waitUntil(async () => {
      if (!typedPasscode && await $('~loginKeyPad_1').isExisting().catch(() => false)) {
        // Typed back-to-back the digits were mis-registered (wrong passcode with the right PIN); give the keypad time.
        await browser.pause(1500)
        for (const d of context.pin) { await $(`~loginKeyPad_${d}`).click(); await browser.pause(350) }
        typedPasscode = true
        return false
      }
      landed = await onboardingStep()
      if (landed) return true
      if (await $('~home_screen_view').isExisting().catch(() => false)) { landed = 'Home'; return true }
      return false
    }, { timeout: 60000, interval: 1000 }).catch(() => {})
    const texts = [...String(await browser.getPageSource().catch(() => '')).matchAll(/<XCUIElementTypeStaticText [^>]*?label="([^"]{2,80})"/g)].map((m) => m[1])
    console.log(`[Onboarding] TC5667 iOS closed on the ${step} step; after relaunch passcode asked=${typedPasscode}, landed on "${landed || 'unknown'}"; ${[...new Set(texts)].slice(0, 10).join(' | ')}`)
    if (!landed) throw new Error(`TC5667: after relaunch the app shows neither an onboarding step nor Home (iOS): ${texts.slice(0, 10).join(', ')}`)
    if (landed === 'Home') throw new Error('TC5667: after relaunch the unfinished applicant landed on Home instead of onboarding (iOS)')
  }

  /**
   * Lead TC5667 (Android 2.28): a new applicant who closes the app on the address (or employment) step is brought back
   * into onboarding after relaunch (after the passcode, if asked) instead of Home or the welcome screen. Nothing is submitted.
   */
  async verifyOnboardingResumesAfterRestartAndroid() {
    const context = await this.prepareOnboardingFormValidation()
    const step = (await this.onboardingAddressScreen.isDisplayed().catch(() => false)) ? 'address' : 'employment'
    await browser.terminateApp(this.androidAppPackage)
    await browser.pause(2000)
    await browser.activateApp(this.androidAppPackage)
    const onboardingStep = async () =>
      (await this.onboardingAddressScreen.isDisplayed().catch(() => false)) ? 'address'
        : (await this.onboardingDetailsScreen.isDisplayed().catch(() => false)) ? 'employment'
          : (await this.onboardingNameScreen.isDisplayed().catch(() => false)) ? 'name'
            : (await this.onboardingEmailScreen.isDisplayed().catch(() => false)) ? 'email' : ''
    let typedPasscode = false
    let landed = ''
    await browser.waitUntil(async () => {
      if (!typedPasscode && await this.keypadDigit(context.pin[0]).isDisplayed().catch(() => false)) {
        await browser.pause(1200)
        for (const d of context.pin) { await this.tap(this.keypadDigit(d)); await browser.pause(300) }
        typedPasscode = true
        return false
      }
      landed = await onboardingStep()
      if (landed) return true
      if (await $('//*[contains(@resource-id,"home_screen")]').isExisting().catch(() => false)) { landed = 'Home'; return true }
      if (await $('//*[contains(@resource-id,"welcome_") or @text="Sign in" or @text="Sign In"]').isExisting().catch(() => false)) { landed = 'welcome'; return true }
      return false
    }, { timeout: 60000, interval: 1000 }).catch(() => {})
    const texts = [...String(await browser.getPageSource().catch(() => '')).matchAll(/ text="([^"]{2,80})"/g)].map((m) => m[1])
    console.log(`[Onboarding] TC5667 Android closed on the ${step} step; after relaunch passcode asked=${typedPasscode}, landed on "${landed || 'unknown'}"; ${[...new Set(texts)].slice(0, 10).join(' | ')}`)
    if (!landed) throw new Error(`TC5667: after relaunch the app shows neither an onboarding step nor Home (Android): ${texts.slice(0, 10).join(', ')}`)
    if (landed === 'Home' || landed === 'welcome') throw new Error(`TC5667: after relaunch the unfinished applicant landed on ${landed} instead of onboarding (Android)`)
  }

  /**
   * Lead TC5679 (iOS 2.26): the country picker of the onboarding address form opens with a search; "Germ" narrows the
   * list to Germany (Malta is gone), picking Germany shows it on the country row, and the picker can switch back to
   * Malta. Onboarding stays on the address screen; nothing is submitted.
   */
  async verifyAddressCountryPickerIOS() {
    await this.openAddressForValidation()
    const row = this.onboardingAddressCountryBtn
    await row.waitForExist({ timeout: 15000, timeoutMsg: 'TC5679: the address form has no country row (iOS)' })
    const rowText = async () => {
      const own = String(await row.getAttribute('label').catch(() => '') || '')
      const inner: string[] = []
      for (const el of await row.$$('.//XCUIElementTypeStaticText')) inner.push(String(await el.getAttribute('label').catch(() => '') || ''))
      return [own, ...inner].filter(Boolean).join(' ')
    }
    const before = await rowText()
    await this.tap(row)
    await this.addressCountrySearchInput.waitForExist({ timeout: 15000, timeoutMsg: 'TC5679: the country picker has no search field (iOS)' })
    const country = (name: string) => $(`-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "${name}"`)
    const maltaListed = await country('Malta').isExisting().catch(() => false)
    await this.typeIntoSearchInput(this.addressCountrySearchInput, 'Germ')
    await browser.pause(1500)
    const germany = await country('Germany').isExisting().catch(() => false)
    const maltaAfterSearch = await country('Malta').isExisting().catch(() => false)
    console.log(`[Onboarding] TC5679 iOS country row before "${before}"; picker lists Malta=${maltaListed}; "Germ" -> Germany=${germany} Malta=${maltaAfterSearch}`)
    if (!germany) throw new Error('TC5679: searching "Germ" does not list Germany (iOS)')
    if (maltaAfterSearch) throw new Error('TC5679: searching "Germ" still lists Malta (iOS)')
    await this.selectVisibleOption('Germany')
    await this.waitForPickerClosed()
    await browser.pause(800)
    const picked = await rowText()
    if (!/Germany/.test(picked) && !(await country('Germany').isExisting().catch(() => false))) throw new Error(`TC5679: after picking Germany the country row shows "${picked}" (iOS)`)
    await this.tap(row)
    await this.selectSearchOption(this.addressCountrySearchInput, 'Malta')
    await browser.pause(800)
    const back = await rowText()
    console.log(`[Onboarding] TC5679 iOS after Germany "${picked}", after Malta "${back}"`)
    if (!/Malta/.test(back) && !(await country('Malta').isExisting().catch(() => false))) throw new Error(`TC5679: switching back to Malta shows "${back}" (iOS)`)
  }

  async verifyAddressLineTwoOptional(address: Omit<OnboardingAddress, 'addressLine2'>) {
    const { nextScreen } = await this.openAddressForValidation()
    await this.submitValidAddress(address, nextScreen)
  }

  private async visibleRequiredAddressErrors() {
    const messages = browser.isIOS
      ? await $$('-ios predicate string:type == "XCUIElementTypeStaticText" AND (label CONTAINS[c] "required" OR label CONTAINS[c] "empty" OR label BEGINSWITH[c] "Please enter" OR label BEGINSWITH[c] "Please select")')
      : await this.onboardingAddressScreen.$$('.//android.widget.TextView')
    const visible = new Set<string>()
    for (const message of messages) {
      const label = (await message.getText()).trim().toLowerCase()
      const required = /\b(?:is required|are required|cannot be empty|must not be empty)\b|^required$/.test(label)
      const missingAddress = /^please (?:enter|select)\b.*\b(?:address|city|post\s*code|country)\b/.test(label)
      if ((required || missingAddress) && await message.isDisplayed()) visible.add(label)
    }
    return visible
  }

  async verifyBlankAddressRejected(address: Omit<OnboardingAddress, 'addressLine2'>) {
    const { nextScreen } = await this.openAddressForValidation()
    for (const [input, placeholder] of [
      [this.onboardingAddress1Input, 'address line 1'],
      [this.onboardingCityInput, 'city'],
      [this.onboardingPostcodeInput, 'postcode'],
    ] as const) {
      await input.waitForExist({ timeout: 10000 })
      const normalize = (text: string) => text.replace(/[\s*]/g, '').toLowerCase()
      const value = normalize((browser.isIOS ? await input.getAttribute('value') : await input.getText()) ?? '')
      if (value && value !== normalize(placeholder)) {
        throw new Error(`TEST_PRECONDITION: expected ${placeholder} to be blank before address validation`)
      }
    }

    const next = this.onboardingAddressNextBtn
    // Android 2.27.0 hides Next while required address fields are blank, so a hidden Next is a rejection too.
    const nextShown = await next.waitForDisplayed({ timeout: 10000 }).catch(() => false)
    if (!nextShown) {
      if (!browser.isAndroid) throw new Error('Blank onboarding address Next was not displayed')
    } else if (await next.isEnabled()) {
      const before = await this.visibleRequiredAddressErrors()
      await next.click()
      await browser.waitUntil(async () => {
        if (await nextScreen.isDisplayed()) throw new Error('Blank address unexpectedly advanced onboarding')
        const after = await this.visibleRequiredAddressErrors()
        return [...after].some(label => !before.has(label))
      }, { timeout: 10000, timeoutMsg: 'Expected a new required-field error after attempting to submit a blank address' }).catch(async (error) => {
        // New iOS build: Next is disabled (SwiftUI still reports it enabled) and shows no inline error;
        // the blank address is still rejected if onboarding stayed on the address screen.
        if (browser.isIOS && !await nextScreen.isDisplayed().catch(() => false) && await next.isExisting().catch(() => false)) {
          console.warn('[Onboarding] Blank address: no inline error on iOS, but Next did not advance')
          return
        }
        throw error
      })
    } else {
      await waitForControlEnabled(next, false, 'Blank onboarding address Next')
    }
    await this.onboardingAddressScreen.waitForDisplayed({ timeout: 10000 })
    if (await nextScreen.isDisplayed()) throw new Error('Blank address unexpectedly advanced onboarding')

    await this.submitValidAddress(address, nextScreen)
  }

  async prepareEmploymentValidation(address: Omit<OnboardingAddress, 'addressLine2'>) {
    await this.prepareOnboardingFormValidation()
    if (await this.onboardingAddressScreen.isDisplayed()) {
      await this.fillHomeAddress({ ...address, addressLine2: '' })
    }
    await this.onboardingDetailsScreen.waitForDisplayed({ timeout: 30000 })
  }

  async verifyEmploymentFieldVisibility(status: 'Employed' | 'Student' | 'Unemployed', visible: boolean) {
    await this.onboardingDetailsScreen.waitForDisplayed({ timeout: 10000 })
    await this.selectEmploymentStatus(status)
    for (const [field, label] of [[this.onboardingCompanyInput, 'Company'], [this.onboardingOccupationInput, 'Occupation']] as const) {
      await field.waitForDisplayed({ reverse: !visible, timeout: 10000, timeoutMsg: `${label} should be ${visible ? 'visible' : 'hidden'} for ${status}` })
    }
    await this.onboardingDetailsScreen.waitForDisplayed({ timeout: 10000 })
  }

  /**
   * Lead TC5340 (iOS 2.26): on "Last few personal details", with employment filled but the PEP answer missing, Next
   * stays on the screen; the tax country picker's starting value is logged (it can be prefilled). Then with PEP
   * answered and the tax country set, Next moves on. Judged by the screen, not the enabled flag.
   */
  async verifyTaxCountryAndPepRequiredIOS() {
    if (!browser.isIOS) throw new Error('verifyTaxCountryAndPepRequiredIOS: iOS only')
    await this.onboardingDetailsScreen.waitForDisplayed({ timeout: 10000 })
    // The picker button exposes no value; read the texts drawn inside it (a prefilled country shows there).
    const taxTexts = await $$('//*[@name="taxDetails_button_taxCountryPicker"]//XCUIElementTypeStaticText').map((e) => e.getAttribute('label').catch(() => ''))
    const taxValue = String(await this.onboardingTaxCountryBtn.getAttribute('value').catch(() => '') || taxTexts.filter(Boolean).join(' / ') || '')
    const pepValue = String(await this.onboardingPoliticallyPersonBtn.getAttribute('value').catch(() => '') || await this.onboardingPoliticallyPersonBtn.getAttribute('label').catch(() => '') || '')
    console.log(`[Onboarding] TC5340 iOS start: tax country "${taxValue}", PEP "${pepValue}"`)
    await this.selectEmploymentStatus('Employed')
    await this.typeElement(this.onboardingCompanyInput, 'Moneybase QA')
    await this.typeElement(this.onboardingOccupationInput, 'Tester')
    await browser.hideKeyboard().catch(() => {})
    const stays = async (tag: string) => {
      await this.onboardingDetailsNextBtn.click().catch(() => {})
      await browser.pause(4000)
      const still = await this.onboardingDetailsScreen.isDisplayed().catch(() => false)
      console.log(`[Onboarding] TC5340 iOS Next with ${tag}: ${still ? 'stayed' : 'moved on'}`)
      return still
    }
    if (!(await stays('the PEP answer missing'))) throw new Error('TC5340: Next moved on without the PEP answer (iOS)')
    await this.tap(this.onboardingPoliticallyPersonBtn)
    if (await this.politicallyPersonSearchInput.isDisplayed().catch(() => false)) await this.typeIntoSearchInput(this.politicallyPersonSearchInput, 'No')
    await this.selectVisibleOption('No')
    await this.waitForPickerClosed()
    const taxPrefilled = /[A-Za-z]{3}/.test(taxValue) && !/^(select|choose)|^tax country$|^country$/i.test(taxValue.trim())
    if (taxPrefilled) console.log(`[Onboarding] TC5340 iOS the tax country is prefilled ("${taxValue}"), so only the PEP answer can be left out`)
    else {
      if (!(await stays('the tax country missing'))) throw new Error('TC5340: Next moved on without a tax country (iOS)')
      await this.tap(this.onboardingTaxCountryBtn)
      await this.selectSearchOption(this.taxCountrySearchInput, 'Malta')
    }
    if (await stays('tax country and PEP answered')) throw new Error('TC5340: Next did not move on with the tax country and PEP answered (iOS)')
  }

  async verifyPreviousEmploymentFields(status: 'Pensioner' | 'Homemaker') {
    await this.selectEmploymentStatus(status)
    await this.onboardingCompanyInput.waitForDisplayed({ reverse: true, timeout: 10000 })
    const previousEmployment = browser.isIOS
      ? this.onboardingOccupationInput
      : this.labeledInput('Previous employment')
    await previousEmployment.waitForDisplayed({ timeout: 10000 })
    await waitForControlEnabled(previousEmployment, true, 'Previous employment')
  }

  async prepareEmailTermsValidation() {
    const context = await this.prepareOnboardingFormValidation()
    await this.fillSmokeOnboardingAddress(context)
    const email = `qa.${context.generatedPhone.local}@example.com`
    const input = await this.enterOnboardingEmail(email)
    const actual = browser.isIOS ? await input.getAttribute('value') : await input.getText()
    if (actual !== email) throw new Error('TEST_PRECONDITION: email input did not retain the requested address')
  }

  async verifyEmailContinueEnabled(enabled: boolean) {
    await this.onboardingEmailScreen.waitForDisplayed({ timeout: 10000 })
    // Android Compose exposes enabled directly on the tagged clickable View.
    const control = this.onboardingEmailContinueBtn
    await control.waitForDisplayed({ timeout: 10000 })
    await waitForControlEnabled(control, enabled, 'Onboarding email Continue')
  }

  async toggleEmailTermsForValidation() {
    await this.onboardingEmailScreen.waitForDisplayed({ timeout: 10000 })
    const checkbox = browser.isIOS ? this.termsCheckbox : this.onboardingTermsBtn
    await checkbox.waitForDisplayed({ timeout: 10000 })
    await this.tapElementCenter(checkbox)
  }

  async fillSmokeOnboardingAddress(context: Awaited<ReturnType<OnboardingPage['prepareSmokeOnboarding']>>) {
    const { data, generatedPhone, pin, generatedName } = context
    await this.fillDetailsAndAddress(
      {
        company: data.company || 'Moneybase QA',
        occupation: data.occupation || 'QA Automation',
        previousEmployment: data.previousEmployment || 'QA Automation',
      },
      {
        addressLine1: data.addressLine1 || '19 Republic Street',
        addressLine2: data.addressLine2 || 'Office 1',
        city: data.city || 'Valletta',
        postCode: data.postCode || 'VLT 1090',
        country: data.country || 'Malta',
      }
    )
  }

  async finishSmokeOnboarding(context: Awaited<ReturnType<OnboardingPage['prepareSmokeOnboarding']>>) {
    const { data, generatedPhone, pin, generatedName } = context
    await this.typeEmailAndAcceptTerms(data.email || `test.${generatedPhone.local}@mail.com`)
    saveOnboardedAccount(generatedPhone, pin)
  }

  async createAccountAndroid(data: OnboardingData = {}) {
    if (!browser.isAndroid) {
      throw new Error('Onboarding flow is currently implemented for Android only')
    }
    const context = await this.prepareSmokeOnboarding(data)
    await this.verifySmokeOnboardingMobile(context)
    await this.fillSmokeOnboardingPersonalDetails(context)
    await this.fillSmokeOnboardingAddress(context)
    await this.finishSmokeOnboarding(context)
  }

  async createAccountIOS(data: OnboardingData = {}) {
    if (!browser.isIOS) {
      throw new Error('iOS onboarding flow can only run on iOS')
    }
    const context = await this.prepareSmokeOnboarding(data)
    await this.verifySmokeOnboardingMobile(context)
    await this.fillSmokeOnboardingPersonalDetails(context)
    await this.fillSmokeOnboardingAddress(context)
    await this.finishSmokeOnboarding(context)
  }
}



  
