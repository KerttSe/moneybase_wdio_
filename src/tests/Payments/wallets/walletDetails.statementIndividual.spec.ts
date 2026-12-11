import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'

describe('[TC5366] [TC5367] [TC5368] WALLET-008 [TC2917] Individual wallet statements', function () {
  before(async function () {
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    await home.openCurrentWalletDetails()
  })

  it('[TC2917] Opens statements from wallet details', async function () {
    await home.verifyWalletStatementAction(true)
  })

  it('[TC2933/TC2935] Statement date range', async function () {
    await home.verifyStatementDateRange()
  })

  it('[TC2936] Statement export formats', async function () {
    await home.verifyStatementFormatSelection()
  })

  it('[TC2937] Statement account type selection', async function () {
    await home.verifyStatementTypeSelection()
  })
})
