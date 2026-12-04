import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { renderPng } from '../../../src/render.mjs';
import { compileSubmission, readSubmission } from './evaluate.mjs';
import { feet } from './protocol.mjs';

function frame({ left, right }, id) {
  const bodyX = (left.x + right.x) / 2 - 9;
  const stones = Object.values(feet).map(({ to: { x, y } }) =>
    `<path d="M${x - 13} ${y + 3}l8 -3h14l7 4 -9 5 -19 -1z" fill="#828879" stroke="#525c52" stroke-width="1"/>`).join('');
  const legs = [[right, -3, '#735849'], [left, 4, '#a47151']].map(([{ x, y }, hip, ink]) => `
    <path d="M${bodyX + hip} 98 L${(bodyX + x) / 2 - 5} ${y - 14} L${x} ${y - 1}"
      fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <g transform="translate(${x} ${y})" fill="none" stroke="${ink}" stroke-width="1.7" stroke-linecap="round">
      <path d="M0 -3L0 0H7M0 0l5 -2M0 0l-3 1"/>
    </g>`).join('');
  return `
    <defs>
      <linearGradient id="sky-${id}" x2="0" y2="1"><stop stop-color="#213842"/><stop offset="1" stop-color="#a4b0a1"/></linearGradient>
      <linearGradient id="wet-${id}" x2="0" y2="1"><stop stop-color="#9a9d82"/><stop offset="1" stop-color="#5a7970"/></linearGradient>
    </defs>
    <rect width="240" height="160" fill="url(#sky-${id})"/>
    <circle cx="188" cy="50" r="13" fill="#fac787"/>
    <path d="M0 79L35 73l41 5 40 -4 45 4 22 1 57 -3V99H0z" fill="#4a6463"/>
    <path d="M0 85C25 80 46 86 69 84s45 -3 74 1 63 0 97 -1V160H0z" fill="#5f9090"/>
    <path d="M240 89c-74 -1 -110 9 -122 20s-2 23 -19 31 -51 16 -96 20h237z" fill="url(#wet-${id})"/>
    <path d="M233 92c-67 -1 -103 9 -115 20s-3 20 -24 29 -41 14 -75 16M0 104c24 -3 47 -3 76 -1m-76 9c16 -2 36 -1 55 -2m-43 29 24 -4m135 -36 32 -2"
      stroke="#d3ddc3" fill="none" stroke-linecap="round" opacity=".6"/>
    ${stones}${legs}
    <g transform="translate(${bodyX} 0)">
      <path d="M-25 87c9 1 11 -7 28 -7l13 3c1 -8 6 -14 14 -13 8 1 10 5 10 10l17 4 -16 3C34 93 23 90 19 96 10 109 -8 109 -18 102l-15 -15z" fill="#f3e7d0"/>
      <path d="M-33 87l9 1c10 -8 22 -11 34 -6l14 3C12 86 7 99 -5 100l-20 -5z" fill="#56676d"/>
      <path d="M20 78c3 -6 9 -9 16 -6l5 8 -6 2 -6 -5z" fill="#788380"/>
      <path d="M39 80l19 4 -18 3" fill="#b57957"/>
      <circle cx="34" cy="78.6" r="1.55" fill="#192d34"/>
    </g>`;
}

const [directory, output] = process.argv.slice(2);
assert(directory && output, 'Provide a receipt directory and output PNG');
const { source } = readSubmission(directory, 'gpt-6.2-sol', 'nsl');
const frames = compileSubmission('nsl', source);
const moments = [0.4, 1.3, 1.9, 3.1, 3.8, 5];
const panels = Object.entries(frames).flatMap(([variant, sample], row) =>
  moments.map((t, column) => {
    const id = `${row}-${column}`;
    return `<g transform="translate(${column * 250 + 15} ${row * 211 + 24})">
      ${frame(sample(t), id)}
      <text x="0" y="185">${variant} · ${t.toFixed(1)} s</text>
    </g>`;
  })).join('');
const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="1510" height="443" viewBox="0 0 1510 443">
  <rect width="1510" height="443" fill="#17292d"/>
  <g fill="#e5dfcc" font-family="sans-serif" font-size="15">${panels}</g>
</svg>`;
writeFileSync(output, renderPng(sheet));
