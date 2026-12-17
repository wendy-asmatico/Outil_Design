#!/usr/bin/env node
// Vérifie la bascule Gemini -> OpenRouter SANS appel réel : les réponses des API sont simulées.
// Lancement : npm run test:repli

import assert from 'node:assert/strict';

const env = { GEMINI_API_KEY: 'x', OPENROUTER_API_KEY: 'y' };
const params = { env, imageBase64: 'AAAA', mimeType: 'image/jpeg', prompt: 'test' };
const PAGE = '<!DOCTYPE html><html><body>ok</body></html>';

const reponses = {
  geminiOk: () => json(200, { candidates: [{ content: { parts: [{ text: PAGE }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 20 } }),
  geminiQuotaJour: () => json(429, { error: { message: 'You exceeded your current quota.', details: [{ violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] }] } }),
  geminiRequeteInvalide: () => json(400, { error: { message: 'Invalid argument' } }),
  orOk: (model) => json(200, { model, choices: [{ message: { content: PAGE }, finish_reason: 'stop' }], usage: { prompt_tokens: 10, completion_tokens: 20 } }),
  orQuota: () => json(429, { error: { message: 'Rate limit exceeded: free-models-per-day' } }),
  geminiMinute: () => json(429, { error: { message: 'Resource exhausted: too many requests per minute.' } }),
  orPlusGratuit: () => json(404, { error: { message: 'This model is unavailable for free.' } }),
  gemini503puisOk: (() => { let n = 0; return () => (n++ === 0 ? json(503, { error: { message: 'The model is overloaded.' } }) : reponses.geminiOk()); })(),
};
function json(status, corps) { return new Response(JSON.stringify(corps), { status, headers: { 'content-type': 'application/json' } }); }

let appels = [];
function simuler({ gemini, geminiLite, gemma, auto }) {
  appels = [];
  globalThis.fetch = async (url, init) => {
    if (String(url).includes('generativelanguage')) {
      const lite = String(url).includes('lite');
      appels.push(lite ? 'gemini-lite' : 'gemini');
      return reponses[lite ? (geminiLite || gemini) : gemini]();
    }
    const model = JSON.parse(init.body).model;
    appels.push(model);
    return model === 'openrouter/free' ? reponses[auto](model) : reponses[gemma](model);
  };
}
let n = 0;
const charger = () => import(`../server/providers/index.js?instance=${++n}`); // mémoire des quotas vierge

const tests = [
  ['Gemini répond : pas de bascule', async () => {
    const { generer } = await charger();
    simuler({ gemini: 'geminiOk', gemma: 'orOk', auto: 'orOk' });
    const r = await generer('gratuit', params);
    assert.equal(r.modele, 'gemini-flash');
    assert.deepEqual(appels, ['gemini']);
  }],
  ['Quota Gemini du jour atteint : bascule sur Gemma, puis Gemini est sauté aux appels suivants', async () => {
    const { generer, etatQuotas } = await charger();
    simuler({ gemini: 'geminiQuotaJour', gemma: 'orOk', auto: 'orOk' });
    const r1 = await generer('gratuit', params);
    assert.equal(r1.modele, 'openrouter-gemma');
    assert.equal(r1.replis[0].modele, 'gemini-flash');
    const r2 = await generer('gratuit', params);
    assert.equal(r2.modele, 'openrouter-gemma');
    assert.deepEqual(appels, ['gemini', 'gemini-lite', 'google/gemma-4-31b-it:free', 'google/gemma-4-31b-it:free']);
    assert.equal(etatQuotas()[0].id, 'gemini-flash');
  }],
  ['Gemini Flash épuisé : bascule sur Gemini Flash-Lite avant OpenRouter', async () => {
    const { generer } = await charger();
    simuler({ gemini: 'geminiQuotaJour', geminiLite: 'geminiOk', gemma: 'orOk', auto: 'orOk' });
    const r = await generer('gratuit', params);
    assert.equal(r.modele, 'gemini-lite');
    assert.deepEqual(appels, ['gemini', 'gemini-lite']);
  }],
  ['Gemini et Gemma épuisés : bascule sur le routeur gratuit', async () => {
    const { generer } = await charger();
    simuler({ gemini: 'geminiQuotaJour', gemma: 'orQuota', auto: 'orOk' });
    const r = await generer('gratuit', params);
    assert.equal(r.modele, 'openrouter-auto');
    assert.equal(r.replis.length, 3);
  }],
  ['Modèle OpenRouter plus gratuit (404) : bascule sur le routeur gratuit', async () => {
    const { generer } = await charger();
    simuler({ gemini: 'geminiQuotaJour', gemma: 'orPlusGratuit', auto: 'orOk' });
    const r = await generer('gratuit', params);
    assert.equal(r.modele, 'openrouter-auto');
  }],
  ['Gemini surchargé (503) une fois : nouvel essai réussi, sans bascule', async () => {
    const { generer } = await charger();
    simuler({ gemini: 'gemini503puisOk', gemma: 'orOk', auto: 'orOk' });
    const r = await generer('gratuit', params);
    assert.equal(r.modele, 'gemini-flash');
    assert.deepEqual(appels, ['gemini', 'gemini']);
  }],
  ['Tout bloqué « par minute » : le coup suivant retente quand même (pas d\'abandon)', async () => {
    const { generer, etatQuotas } = await charger();
    simuler({ gemini: 'geminiMinute', gemma: 'orQuota', auto: 'orQuota' });
    await assert.rejects(generer('gratuit', params), /Aucune IA disponible/);
    simuler({ gemini: 'geminiOk', gemma: 'orOk', auto: 'orOk' }); // les limites par minute sont levées
    const r = await generer('gratuit', params);
    assert.equal(r.modele, 'gemini-flash');
    const g = etatQuotas().find((x) => x.id === 'gemini-flash');
    assert.equal(g.reussites, 1);
    assert.equal(g.refus, 1);
  }],
  ['Quota du jour mémorisé : message avec le délai, sans nouvel appel inutile', async () => {
    const { generer } = await charger();
    simuler({ gemini: 'geminiQuotaJour', gemma: 'orQuota', auto: 'orQuota' });
    await assert.rejects(generer('gratuit', params));
    simuler({ gemini: 'geminiOk', gemma: 'orQuota', auto: 'orQuota' });
    appels = [];
    // Tous en quota du jour : aucun nouvel appel, message avec le délai
    await assert.rejects(generer('gratuit', params), /de nouveau disponible dans/);
    assert.ok(!appels.includes('gemini'));
  }],
  ['Requête invalide chez Gemini : pas de bascule, l\'erreur remonte', async () => {
    const { generer } = await charger();
    simuler({ gemini: 'geminiRequeteInvalide', gemma: 'orOk', auto: 'orOk' });
    await assert.rejects(generer('gratuit', params), /Gemini 400/);
    assert.deepEqual(appels, ['gemini']);
  }],
  ['Tout est épuisé : message clair', async () => {
    const { generer } = await charger();
    simuler({ gemini: 'geminiQuotaJour', gemma: 'orQuota', auto: 'orQuota' });
    await assert.rejects(generer('gratuit', params), /Aucune IA disponible/);
  }],
];

let ok = 0;
for (const [nom, f] of tests) {
  try { await f(); ok++; console.log(`✓ ${nom}`); } catch (e) { console.log(`✗ ${nom}\n   ${e.message}`); }
}
console.log(`\n${ok}/${tests.length} vérifications réussies`);
process.exit(ok === tests.length ? 0 : 1);
