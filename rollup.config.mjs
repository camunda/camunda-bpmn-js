
import nodeResolve from '@rollup/plugin-node-resolve';

import commonjs from '@rollup/plugin-commonjs';

import json from '@rollup/plugin-json';

import terser from '@rollup/plugin-terser';

import { capitalize, getAllCombinations, toKebabCase } from './tasks/util.mjs';


const outputDir = 'dist';

const domains = [
  'base',
  'camunda-cloud',
  'camunda-platform'
];

const distributions = [
  'modeler',
  'viewer',
  'navigatedViewer'
];

const buildMatrix = getAllCombinations(domains, distributions);

const distros = buildMatrix.map(function([ domain, dist ]) {
  return {
    name: 'Bpmn' + capitalize(dist),
    input: `${domain}/${capitalize(dist)}`,
    output: `${domain}-${toKebabCase(dist)}`
  };
});

const configs = distros.reduce(function(configs, distro) {
  const {
    input,
    output,
    name
  } = distro;

  return [
    ...configs,
    {
      input: `./lib/${input}.js`,
      output: {
        name: name,
        file: `${outputDir}/${output}.development.js`,
        format: 'umd'
      },
      plugins: pgl(),
      onwarn
    },
    {
      input: `./lib/${input}.js`,
      output: {
        name: name,
        file: `${outputDir}/${output}.production.min.js`,
        format: 'umd'
      },
      plugins: pgl([
        terser()
      ]),
      onwarn
    }
  ];
}, []);

export default configs;


// helpers //////////////////////

function pgl(plugins = []) {
  return [
    nodeResolve({
      mainFields: [
        'browser',
        'module',
        'main'
      ]
    }),
    commonjs(),
    json(),
    ...plugins
  ];
}

function onwarn(warning, warn) {
  const ERRORS_TO_IGNORE = [
    'CIRCULAR_DEPENDENCY',
    'THIS_IS_UNDEFINED'
  ];

  if (ERRORS_TO_IGNORE.includes(warning.code)) {
    return;
  }

  warn(warning);
}