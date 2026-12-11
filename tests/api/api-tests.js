
const test = require('node:test');
const assert = require('node:assert/strict');

const BASE_URL = 'http://localhost:3000';

let reservationId;
let sessionId;

test('ChargePilot API Test Suite', async (t) => {

  await t.test('01 - Health API should return UP', async () => {
    const response = await fetch(`${BASE_URL}/api/health`);
    const data = await response.json();

    assert.equal(response.status, 200);
    assert.equal(data.status, 'UP');
  });

  await t.test('02 - Stations API should return all stations', async () => {
    const response = await fetch(`${BASE_URL}/api/stations`);
    const data = await response.json();

    assert.equal(response.status, 200);
    assert.equal(data.totalStations, 3);
    assert.equal(data.stations.length, 3);
  });

  await t.test('03 - Should return details for valid station', async () => {
    const response = await fetch(`${BASE_URL}/api/stations/ST001`);
    const data = await response.json();

    assert.equal(response.status, 200);
    assert.equal(data.id, 'ST001');
    assert.equal(data.name, 'Delhi Central Charging Hub');
  });

  await t.test('04 - Should reject an invalid station ID', async () => {
    const response = await fetch(`${BASE_URL}/api/stations/ST999`);
    const data = await response.json();

    assert.equal(response.status, 404);
    assert.equal(data.error, 'Charging station not found');
  });

  await t.test('05 - Should reject reservation without userId', async () => {
    const response = await fetch(`${BASE_URL}/api/reservations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stationId: 'ST002' })
    });

    const data = await response.json();

    assert.equal(response.status, 400);
    assert.equal(data.error, 'userId and stationId are required');
  });

  await t.test('06 - Should reject reservation without stationId', async () => {
    const response = await fetch(`${BASE_URL}/api/reservations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: 'API_USER_06' })
    });

    const data = await response.json();

    assert.equal(response.status, 400);
    assert.equal(data.error, 'userId and stationId are required');
  });

  await t.test('07 - Should reject reservation for invalid station', async () => {
    const response = await fetch(`${BASE_URL}/api/reservations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: 'API_USER_07',
        stationId: 'ST999'
      })
    });

    const data = await response.json();

    assert.equal(response.status, 404);
    assert.equal(data.error, 'Charging station not found');
  });

  await t.test('08 - Should reject reservation when no slots are available', async () => {
    const response = await fetch(`${BASE_URL}/api/reservations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: 'API_USER_08',
        stationId: 'ST003'
      })
    });

    const data = await response.json();

    assert.equal(response.status, 409);
    assert.equal(data.error, 'No charging slots available');
  });

  await t.test('09 - Should successfully create a reservation', async () => {
    const response = await fetch(`${BASE_URL}/api/reservations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: 'API_AUTOMATION_USER',
        stationId: 'ST002'
      })
    });

    const data = await response.json();

    assert.equal(response.status, 201);
    assert.equal(data.reservation.status, 'CONFIRMED');
    assert.ok(data.reservation.reservationId);

    reservationId = data.reservation.reservationId;
  });

  await t.test('10 - Reservations API should return created reservation', async () => {
    const response = await fetch(`${BASE_URL}/api/reservations`);
    const data = await response.json();

    assert.equal(response.status, 200);
    assert.ok(data.reservations.some(
      reservation => reservation.reservationId === reservationId
    ));
  });

  await t.test('11 - Should reject session start without reservationId', async () => {
    const response = await fetch(`${BASE_URL}/api/sessions/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });

    const data = await response.json();

    assert.equal(response.status, 400);
    assert.equal(data.error, 'reservationId is required');
  });

  await t.test('12 - Should reject session start for invalid reservation', async () => {
    const response = await fetch(`${BASE_URL}/api/sessions/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reservationId: 'INVALID_RESERVATION' })
    });

    const data = await response.json();

    assert.equal(response.status, 404);
    assert.equal(data.error, 'Reservation not found');
  });

  await t.test('13 - Should successfully start a charging session', async () => {
    const response = await fetch(`${BASE_URL}/api/sessions/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reservationId })
    });

    const data = await response.json();

    assert.equal(response.status, 201);
    assert.equal(data.session.status, 'ACTIVE');
    assert.ok(data.session.sessionId);

    sessionId = data.session.sessionId;
  });

  await t.test('14 - Should prevent starting the same reservation twice', async () => {
    const response = await fetch(`${BASE_URL}/api/sessions/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reservationId })
    });

    const data = await response.json();

    assert.equal(response.status, 409);
    assert.equal(data.error, 'Reservation is not available for starting a session');
  });

  await t.test('15 - Should reject stopping session without required fields', async () => {
    const response = await fetch(`${BASE_URL}/api/sessions/stop`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });

    const data = await response.json();

    assert.equal(response.status, 400);
    assert.equal(data.error, 'sessionId and energyConsumedKwh are required');
  });

  await t.test('16 - Should reject stopping an invalid session', async () => {
    const response = await fetch(`${BASE_URL}/api/sessions/stop`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: 'INVALID_SESSION',
        energyConsumedKwh: 10
      })
    });

    const data = await response.json();

    assert.equal(response.status, 404);
    assert.equal(data.error, 'Charging session not found');
  });

  await t.test('17 - Should reject zero energy consumption', async () => {
    const response = await fetch(`${BASE_URL}/api/sessions/stop`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, energyConsumedKwh: 0 })
    });

    const data = await response.json();

    assert.equal(response.status, 400);
    assert.equal(data.error, 'energyConsumedKwh must be a positive number');
  });

  await t.test('18 - Should reject negative energy consumption', async () => {
    const response = await fetch(`${BASE_URL}/api/sessions/stop`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, energyConsumedKwh: -5 })
    });

    const data = await response.json();

    assert.equal(response.status, 400);
    assert.equal(data.error, 'energyConsumedKwh must be a positive number');
  });

  await t.test('19 - Should successfully stop session and calculate bill', async () => {
    const response = await fetch(`${BASE_URL}/api/sessions/stop`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, energyConsumedKwh: 25 })
    });

    const data = await response.json();

    assert.equal(response.status, 200);
    assert.equal(data.session.status, 'COMPLETED');
    assert.equal(data.session.totalCost, 400);
  });

  await t.test('20 - Should prevent stopping the same session twice', async () => {
    const response = await fetch(`${BASE_URL}/api/sessions/stop`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, energyConsumedKwh: 25 })
    });

    const data = await response.json();

    assert.equal(response.status, 409);
    assert.equal(data.error, 'Charging session is not active');
  });

  await t.test('21 - Sessions API should return created session', async () => {
    const response = await fetch(`${BASE_URL}/api/sessions`);
    const data = await response.json();

    assert.equal(response.status, 200);
    assert.ok(data.sessions.some(
      session => session.sessionId === sessionId
    ));
  });

  await t.test('22 - Should return details for valid session ID', async () => {
    const response = await fetch(`${BASE_URL}/api/sessions/${sessionId}`);
    const data = await response.json();

    assert.equal(response.status, 200);
    assert.equal(data.sessionId, sessionId);
    assert.equal(data.totalCost, 400);
  });

  await t.test('23 - Should reject an invalid session ID', async () => {
    const response = await fetch(`${BASE_URL}/api/sessions/INVALID_SESSION`);
    const data = await response.json();

    assert.equal(response.status, 404);
    assert.equal(data.error, 'Charging session not found');
  });

});
