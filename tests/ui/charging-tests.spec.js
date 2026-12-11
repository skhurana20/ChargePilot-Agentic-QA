
const { test, expect } = require('@playwright/test');

test.describe('ChargePilot Customer Portal UI Tests', () => {

  test.beforeEach(async ({ page }) => {
    await page.goto('/charging.html');
    await expect(page.getByTestId('stations')).toBeVisible();
  });

  test('UI-01 - Customer portal should load successfully', async ({ page }) => {
    await expect(page).toHaveTitle('ChargePilot | EV Charging');
    await expect(page.getByRole('heading', {
      name: 'Find your charging station'
    })).toBeVisible();
  });

  test('UI-02 - All three charging stations should be displayed', async ({ page }) => {
    await expect(page.locator('.station')).toHaveCount(3);
  });

  test('UI-03 - Delhi Central station should display correct details', async ({ page }) => {
    const station = page.locator('.station').filter({
      hasText: 'Delhi Central Charging Hub'
    });

    await expect(station).toContainText('Connaught Place');
    await expect(station).toContainText('CCS2');
    await expect(station).toContainText('₹18 per kWh');
  });

  test('UI-04 - North Delhi station should show available slots', async ({ page }) => {
    const station = page.locator('.station').filter({
      hasText: 'North Delhi EV Hub'
    });

    await expect(station).toContainText('Available slots: 2');
    await expect(station).toContainText('Available');
  });

  test('UI-05 - Fully occupied station should not be selectable', async ({ page }) => {
    const option = page.getByTestId('station-select')
      .locator('option[value="ST003"]');

    await expect(option).toBeDisabled();
  });

  test('UI-06 - Reservation button should reject missing station', async ({ page }) => {
    await page.getByTestId('reserve-button').click();

    await expect(page.getByTestId('message'))
      .toContainText('userId and stationId are required');
  });

  test('UI-07 - Customer should successfully reserve a charging slot', async ({ page }) => {
    await page.getByTestId('user-id').fill('UI_TEST_CUSTOMER_07');
    await page.getByTestId('station-select').selectOption('ST001');
    await page.getByTestId('reserve-button').click();

    await expect(page.getByTestId('message'))
      .toContainText('reserved successfully');

    await expect(page.getByTestId('details'))
      .toContainText('Reservation confirmed');

    await expect(page.getByTestId('start-button')).toBeEnabled();
  });

  test('UI-08 - Customer should successfully start charging', async ({ page }) => {
    await page.getByTestId('user-id').fill('UI_TEST_CUSTOMER_08');
    await page.getByTestId('station-select').selectOption('ST001');
    await page.getByTestId('reserve-button').click();

    await page.getByTestId('start-button').click();

    await expect(page.getByTestId('details'))
      .toContainText('Session status: ACTIVE');

    await expect(page.getByTestId('stop-button')).toBeEnabled();
  });

  test('UI-09 - Customer should successfully stop charging and view bill', async ({ page }) => {
    await page.getByTestId('user-id').fill('UI_TEST_CUSTOMER_09');
    await page.getByTestId('station-select').selectOption('ST001');
    await page.getByTestId('reserve-button').click();

    await page.getByTestId('start-button').click();

    await page.getByTestId('energy-input').fill('25');
    await page.getByTestId('stop-button').click();

    await expect(page.getByTestId('details'))
      .toContainText('Total bill: ₹450');

    await expect(page.getByTestId('details'))
      .toContainText('Final status: COMPLETED');
  });

  test('UI-10 - Customer should see an error for invalid energy consumption', async ({ page }) => {
    await page.getByTestId('user-id').fill('UI_TEST_CUSTOMER_10');
    await page.getByTestId('station-select').selectOption('ST001');
    await page.getByTestId('reserve-button').click();

    await page.getByTestId('start-button').click();

    await page.getByTestId('energy-input').fill('0');
    await page.getByTestId('stop-button').click();

    await expect(page.getByTestId('message'))
      .toContainText('energyConsumedKwh must be a positive number');
  });

});
