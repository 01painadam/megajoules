/**
 * directions.js — the selectable visual directions for the energy field.
 * `id` maps to a visual factory registered in src/three/stage.js.
 */

export const DIRECTIONS = [
  {
    id: 'core',
    name: 'Core',
    desc: 'A particle reactor you charge by hand.',
  },
  {
    id: 'field',
    name: 'Field',
    desc: 'Curl-noise plasma, flowing without end.',
  },
  {
    id: 'grid',
    name: 'Grid',
    desc: 'A spatial heightfield — energy as terrain.',
  },
];

export const DEFAULT_DIRECTION = 'core';

export function getDirection(id) {
  return DIRECTIONS.find((d) => d.id === id) || DIRECTIONS[0];
}
