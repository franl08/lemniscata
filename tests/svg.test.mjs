import { test } from 'node:test';
import assert from 'node:assert/strict';
import { latexToSvg } from '../src/math/svg.ts';
import { FORMULAS } from './formulas.mjs';

test('todas as fórmulas de teste se desenham como imagem', () => {
  for (const [name, latex] of Object.entries(FORMULAS)) {
    for (const display of [false, true]) {
      const { svg, width, height } = latexToSvg(latex, display, 40);
      assert.ok(width > 5 && height > 5, name);
      assert.match(svg, /<path /, name);
      assert.doesNotMatch(svg, /merror/, name);
    }
  }
});

test('os comandos do MathLive também se desenham', () => {
  for (const latex of ['\\int x\\,\\differentialD x', '\\exponentialE^{\\imaginaryI\\pi}', '\\mleft(x\\mright)']) {
    assert.doesNotThrow(() => latexToSvg(latex, false, 40), latex);
  }
});

test('um erro não fica desenhado na imagem: é lançado', () => {
  assert.throws(() => latexToSvg('\\naoexiste', false, 40));
});
