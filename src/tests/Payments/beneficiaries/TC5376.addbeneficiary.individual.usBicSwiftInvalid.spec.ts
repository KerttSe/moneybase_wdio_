import { browser } from '@wdio/globals'
import { LoginPage } from '../../../pages/LoginPage'
import AddBeneficiaryPage from '../../../pages/AddBeneficiaryPage'
import EditBeneficiaryDraftPage from '../../../pages/EditBeneficiaryDraftPage'
import { AUTH } from '../../../data/credentials'

describe('[TC5376] Add Beneficiary - Another person (US) - Invalid BIC/SWIFT [DRAFT]', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))
  const loginPage = new LoginPage()
  const addBeneficiaryPage = new AddBeneficiaryPage()
  const editBeneficiaryDraftPage = new EditBeneficiaryDraftPage()

  beforeEach(async function () {
    await loginPage.loginFlow(AUTH)
  })

  it('[DRAFT] Invalid BIC/SWIFT blocks progress until corrected', async function () {
    const name = 'Test'
    const surname = 'Beneficiary'
    const accountNumber = process.env.US_ACCOUNT_NUMBER_EXAMPLE || '123'
    const invalidBicSwift = process.env.INVALID_BIC_SWIFT || 'BOFA'
    if (browser.isIOS) {
      // iOS 2.26 shows no BIC error text: the invalid BIC is refused by Continue staying on the form until it is corrected.
      await addBeneficiaryPage.openAnotherPersonBeneficiaryIOS()
      await addBeneficiaryPage.selectUnitedStatesUsdIOS()
      await addBeneficiaryPage.verifyInvalidBicBlocksUntilCorrectedIOS({
        name, surname, account: process.env.US_ACCOUNT_NUMBER_EXAMPLE || '123456789', invalidBic: invalidBicSwift,
        validBic: process.env.US_BIC_EXAMPLE || 'BOFAUS3NXXX', bankName: 'Bank of America',
      })
      return
    }

    await addBeneficiaryPage.startAddBeneficiaryAndroid()
    await addBeneficiaryPage.chooseAnotherPersonAndroid()

    const redesignPresent = await editBeneficiaryDraftPage.isRedesignedCountryScreenPresentAndroid()
    if (!redesignPresent) return this.skip()

    await editBeneficiaryDraftPage.selectCountryAndCurrencyDraftAndroid('United States of America', 'USD')
    await editBeneficiaryDraftPage.enterBeneficiaryNameDraftAndroid(name, surname)
    await editBeneficiaryDraftPage.enterAccountNumberDraftAndroid(accountNumber)
    await editBeneficiaryDraftPage.enterBicSwiftDraftAndroid(invalidBicSwift)
    await editBeneficiaryDraftPage.verifyInvalidBicSwiftErrorDraftAndroid()
  })
})
