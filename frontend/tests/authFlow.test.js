import test from 'node:test';
import assert from 'node:assert/strict';

import { registerUserRequest } from '../src/services/authFlow.js';

test('registration request keeps confirmPassword and metadata intact', async () => {
  let lastArgs = null;

  const fakeApi = {
    post: async (url, payload) => {
      lastArgs = { url, payload };
      return { data: { ok: true } };
    },
  };

  const response = await registerUserRequest(fakeApi, {
    name: 'Jane Doe',
    email: 'jane@example.com',
    password: 'Password123!',
    confirmPassword: 'Password123!',
    plan: 'Premium 4K',
    avatar: 'cinema-lion',
  });

  assert.deepEqual(lastArgs, {
    url: '/auth/register',
    payload: {
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Password123!',
      confirmPassword: 'Password123!',
      plan: 'Premium 4K',
      avatar: 'cinema-lion',
    },
  });
  assert.deepEqual(response, { data: { ok: true } });
});
