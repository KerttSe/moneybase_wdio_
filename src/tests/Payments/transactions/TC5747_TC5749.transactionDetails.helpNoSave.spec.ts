import { browser } from '@wdio/globals'
import { AUTH } from '../../../data/credentials'
import { loginPage } from '../../../pages/LoginPage'
import home from '../../../pages/HomeScreenPage'
import TransactionsPage from '../../../pages/TransactionsPage'

describe('[TC5747] [TC5749] Transaction details Help and no Save beneficiary', function () {
  this.timeout(Number(process.env.SPEC_MOCHA_TIMEOUT_MS || 600000))

  it('[TC5747/TC5749] A payment\'s details have no Save beneficiary button and Support opens the Support sheet', async function () {
    // Android 2.28; LAZ's latest Recent Activity row is an outgoing P2P payment. Read-only.
    await loginPage.loginFlow(AUTH)
    await home.ensureIndividualAccount()
    const tx = new TransactionsPage()
    if (browser.isIOS) await tx.openFirstRecentTransactionIOS()
    else await tx.openFirstRecentTransactionAndroid()
    if (browser.isIOS) await tx.verifyDetailsHelpAndNoSaveBeneficiaryIOS()
    else await tx.verifyDetailsHelpAndNoSaveBeneficiaryAndroid()
  })
})
