/**
 * palettes.js — named colour systems.
 *
 * Each palette drives BOTH the CSS custom properties (the whole page
 * recolours) and the three.js shader uniforms (the energy field recolours).
 * Keep these in sync: `css` holds page tokens, `field` holds the three
 * accent colours used by the GPU as hex strings.
 */

export const PALETTES = [
  {
    id: 'reactor',
    name: 'Reactor',
    css: {
      '--bg': '#0B0A1F',
      '--bg-soft': '#14122E',
      '--text': '#ECEAFF',
      '--muted': '#8E8AB8',
      '--accent': '#19E3FF',
      '--accent-2': '#FF2E9A',
      '--accent-3': '#FFC53D',
      '--line': 'rgba(255,255,255,0.12)',
    },
    field: { bg: '#0B0A1F', a: '#19E3FF', b: '#FF2E9A', c: '#FFC53D' },
  },
  {
    id: 'voltage',
    name: 'Voltage',
    css: {
      '--bg': '#04060D',
      '--bg-soft': '#0B1426',
      '--text': '#EAF1FF',
      '--muted': '#6F7DA3',
      '--accent': '#2E7BFF',
      '--accent-2': '#00E0FF',
      '--accent-3': '#B9CCFF',
      '--line': 'rgba(120,160,255,0.16)',
    },
    field: { bg: '#04060D', a: '#2E7BFF', b: '#00E0FF', c: '#B9CCFF' },
  },
  {
    id: 'solar',
    name: 'Solar',
    css: {
      '--bg': '#160B02',
      '--bg-soft': '#26160A',
      '--text': '#FFF3E0',
      '--muted': '#B08A5E',
      '--accent': '#FFB020',
      '--accent-2': '#FF5A1F',
      '--accent-3': '#FFE08A',
      '--line': 'rgba(255,180,80,0.16)',
    },
    field: { bg: '#160B02', a: '#FFB020', b: '#FF5A1F', c: '#FFE08A' },
  },
  {
    id: 'plasma',
    name: 'Plasma',
    css: {
      '--bg': '#140019',
      '--bg-soft': '#250a2e',
      '--text': '#FCE9FF',
      '--muted': '#9C6FB0',
      '--accent': '#FF2E9A',
      '--accent-2': '#B026FF',
      '--accent-3': '#FF7A3D',
      '--line': 'rgba(255,120,220,0.16)',
    },
    field: { bg: '#140019', a: '#FF2E9A', b: '#B026FF', c: '#FF7A3D' },
  },
  {
    id: 'phosphor',
    name: 'Phosphor',
    css: {
      '--bg': '#021207',
      '--bg-soft': '#06210F',
      '--text': '#C9FFD8',
      '--muted': '#4F9E6E',
      '--accent': '#00FF6A',
      '--accent-2': '#57FFB0',
      '--accent-3': '#AEFF66',
      '--line': 'rgba(0,255,120,0.16)',
    },
    field: { bg: '#021207', a: '#00FF6A', b: '#57FFB0', c: '#AEFF66' },
  },
  {
    id: 'graphite',
    name: 'Graphite',
    css: {
      '--bg': '#0A0A0C',
      '--bg-soft': '#161619',
      '--text': '#F4F4F6',
      '--muted': '#7E8593',
      '--accent': '#FFFFFF',
      '--accent-2': '#BFC3CC',
      '--accent-3': '#7E8593',
      '--line': 'rgba(255,255,255,0.14)',
    },
    field: { bg: '#0A0A0C', a: '#FFFFFF', b: '#BFC3CC', c: '#7E8593' },
  },
];

export const DEFAULT_PALETTE = 'reactor';

export function getPalette(id) {
  return PALETTES.find((p) => p.id === id) || PALETTES[0];
}
