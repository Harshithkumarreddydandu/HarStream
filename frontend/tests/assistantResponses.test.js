import test from 'node:test';
import assert from 'node:assert/strict';
import { buildAssistantReply } from '../src/utils/assistantResponses.js';

test('explains what the assistant can help with', async () => {
  const reply = await buildAssistantReply('what can you do?', { pathname: '/' });
  assert.match(reply.text, /recommend|watchlist|upload|browse/i);
});

test('routes watchlist requests to the watchlist page', async () => {
  const reply = await buildAssistantReply('take me to my watchlist', { pathname: '/' });
  assert.equal(reply.action?.type, 'navigate');
  assert.equal(reply.action?.to, '/my-list');
});

test('answers upload questions with practical guidance', async () => {
  const reply = await buildAssistantReply('how do i upload a movie?', { pathname: '/upload' });
  assert.match(reply.text, /upload/i);
  assert.match(reply.text, /movie/i);
});
