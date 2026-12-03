/**
 * Copies style assets to `dist/assets`.
 *
 * Runs on `prepare` so that installed (linked, git) checkouts
 * expose `dist/assets` without building the distribution bundles.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

import { getAllCombinations, toKebabCase } from './util.mjs';

const require = createRequire(import.meta.url);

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

const assets = [
  [ resolve('bpmn-js', 'dist/assets/diagram-js.css'), 'diagram-js.css' ],
  [ resolve('bpmn-js', 'dist/assets/bpmn-js.css'), 'bpmn-js.css' ],
  [ resolve('bpmn-js', 'dist/assets/bpmn-font/font'), 'bpmn-font/font' ],
  [ resolve('bpmn-js', 'dist/assets/bpmn-font/css'), 'bpmn-font/css' ],
  [ resolve('diagram-js-minimap', 'assets/diagram-js-minimap.css'), 'diagram-js-minimap.css' ],
  [ resolve('@bpmn-io/properties-panel', 'dist/assets/properties-panel.css'), 'properties-panel.css' ],
  [ resolve('bpmn-js-color-picker', 'colors/color-picker.css'), 'color-picker.css' ],
  [ resolve('bpmn-js-element-templates', 'dist/assets/element-templates.css'), 'element-templates.css' ],
  [ resolve('@bpmn-io/element-template-chooser', 'dist/element-template-chooser.css'), 'element-template-chooser.css' ],
  [ 'styles/popup-menu.css', 'popup-menu.css' ],
  ...getAllCombinations(domains, distributions).map(([ domain, dist ]) => {
    const name = `${ domain }-${ toKebabCase(dist) }.css`;

    return [ `styles/${ name }`, name ];
  })
];

for (const [ src, dest ] of assets) {
  fs.cpSync(src, path.join('dist/assets', dest), { recursive: true });
}


// helpers //////////////////////

function resolve(module, sub) {
  return path.join(path.dirname(require.resolve(module + '/package.json')), sub);
}
