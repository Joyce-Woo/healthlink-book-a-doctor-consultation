import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { describe, it } from 'node:test';
import { app } from '../src/server.js';

function callRoute(method, path, { query = {}, body = {} } = {}) {
  const layer = app.router.stack.find((item) => item.route?.path === path && item.route.methods[method.toLowerCase()]);
  assert.ok(layer, `Expected ${method} ${path} route to exist`);
  const handler = layer.route.stack[0].handle;
  const response = {
    statusCode: 200,
    payload: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.payload = payload;
      return this;
    },
  };
  handler({ query, body }, response, (error) => { throw error; });
  return response;
}

describe('HealthLink API route handlers', () => {
  it('reports health and lists available doctors', () => {
    const health = callRoute('GET', '/health');
    assert.equal(health.statusCode, 200);
    assert.deepEqual(health.payload, { status: 'ok' });

    const doctorResponse = callRoute('GET', '/doctors');
    assert.equal(doctorResponse.statusCode, 200);
    assert.equal(doctorResponse.payload.length, 3);
    assert.ok(doctorResponse.payload.every((doctor) => doctor.id && doctor.name && doctor.specialty));
  });

  it('lists only the requested patient’s consultations in descending time order', () => {
    const patientId = `patient-test-${randomUUID()}`;
    const later = new Date(Date.now() + 3 * 86400000).toISOString();
    const sooner = new Date(Date.now() + 2 * 86400000).toISOString();

    for (const preferredTime of [later, sooner]) {
      const response = callRoute('POST', '/consultations', {
        body: { patientId, doctorId: 'dr-sarah-lim', type: 'Chat', preferredTime, reason: 'Follow-up visit' },
      });
      assert.equal(response.statusCode, 201);
    }

    const response = callRoute('GET', '/consultations', { query: { patientId } });
    assert.equal(response.statusCode, 200);
    assert.equal(response.payload.length, 2);
    assert.deepEqual(response.payload.map((visit) => visit.preferredTime), [later, sooner]);
  });

  it('creates a normalized scheduled consultation', () => {
    const patientId = `patient-test-${randomUUID()}`;
    const preferredTime = new Date(Date.now() + 86400000).toISOString();
    const response = callRoute('POST', '/consultations', {
      body: {
        patientId,
        doctorId: 'dr-aiman-rashid',
        type: 'Video',
        preferredTime,
        reason: '  Discuss ongoing symptoms  ',
      },
    });

    assert.equal(response.statusCode, 201);
    assert.equal(response.payload.patientId, patientId);
    assert.equal(response.payload.doctorName, 'Dr. Aiman Rashid');
    assert.equal(response.payload.type, 'Video');
    assert.equal(response.payload.reason, 'Discuss ongoing symptoms');
    assert.equal(response.payload.status, 'Scheduled');
    assert.ok(response.payload.id);
  });

  it('rejects invalid doctor, type, time, and reason values', () => {
    const valid = {
      doctorId: 'dr-sarah-lim',
      type: 'Chat',
      preferredTime: new Date(Date.now() + 86400000).toISOString(),
      reason: 'Follow-up visit',
    };
    const invalidCases = [
      [{ ...valid, doctorId: 'unknown-doctor' }, 'Choose a valid doctor.'],
      [{ ...valid, type: 'Email' }, 'Consultation type must be Chat or Video.'],
      [{ ...valid, preferredTime: new Date(Date.now() - 86400000).toISOString() }, 'Choose a future consultation time.'],
      [{ ...valid, preferredTime: 'not-a-date' }, 'Choose a future consultation time.'],
      [{ ...valid, reason: ' no ' }, 'Reason must be between 5 and 500 characters.'],
      [{ ...valid, reason: 'x'.repeat(501) }, 'Reason must be between 5 and 500 characters.'],
    ];

    for (const [body, error] of invalidCases) {
      const response = callRoute('POST', '/consultations', { body });
      assert.equal(response.statusCode, 400);
      assert.deepEqual(response.payload, { error });
    }
  });

  it('returns a JSON 404 for unknown routes', () => {
    const notFoundLayer = app.router.stack.filter((item) => !item.route).at(-1);
    const notFound = notFoundLayer.handle;
    const response = {
      statusCode: 200,
      payload: undefined,
      status(code) { this.statusCode = code; return this; },
      json(payload) { this.payload = payload; return this; },
    };
    notFound({}, response);
    assert.equal(response.statusCode, 404);
    assert.deepEqual(response.payload, { error: 'Route not found.' });
  });
});
