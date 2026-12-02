/**
 * Copyright Camunda Services GmbH and/or licensed to Camunda Services GmbH
 * under one or more contributor license agreements. See the NOTICE file
 * distributed with this work for additional information regarding copyright
 * ownership.
 *
 * Camunda licenses this file to you under the MIT; you may not use this file
 * except in compliance with the MIT License.
 */

import { getBusinessObject, is } from 'bpmn-js/lib/util/ModelUtil';

export const OVERLAY_TYPE = 'resources-drilldown';

const ARROW_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 16 16"><path fill-rule="evenodd" d="M4.81801948,3.50735931 L10.4996894,9.1896894 L10.5,4 L12,4 L12,12 L4,12 L4,10.5 L9.6896894,10.4996894 L3.75735931,4.56801948 C3.46446609,4.27512627 3.46446609,3.80025253 3.75735931,3.50735931 C4.05025253,3.21446609 4.52512627,3.21446609 4.81801948,3.50735931 Z"/></svg>';

/**
 * Elements that can link to a resource, and how to resolve the link.
 *
 * The linked ID is read from `extensionElementType#property` and matched
 * against `resource[property]` of resources with type `resourceType`.
 */
export const LINKS = [
  {
    elementType: 'bpmn:CallActivity',
    extensionElementType: 'zeebe:CalledElement',
    property: 'processId',
    resourceType: 'bpmnProcess'
  },
  {
    elementType: 'bpmn:BusinessRuleTask',
    extensionElementType: 'zeebe:CalledDecision',
    property: 'decisionId',
    resourceType: 'dmnDecision'
  },
  {
    elementType: 'bpmn:UserTask',
    extensionElementType: 'zeebe:FormDefinition',
    property: 'formId',
    resourceType: 'form'
  }
];

/**
 * Adds a drilldown button to elements linked to a known resource.
 *
 * Clicking the button fires `resources.drilldown` with `{ element, resource }`.
 * Opening the resource is up to the integrator.
 */
export class ResourceDrilldown {
  static $inject = [
    'eventBus',
    'elementRegistry',
    'overlays',
    'resources',
    'translate'
  ];

  constructor(eventBus, elementRegistry, overlays, resources, translate) {
    this._eventBus = eventBus;
    this._elementRegistry = elementRegistry;
    this._overlays = overlays;
    this._resources = resources;
    this._translate = translate;

    /**
     * @type { Map<string, Object> }
     */
    this._shown = new Map();

    eventBus.on([ 'import.render.complete', 'resources.changed' ], () => {
      this._updateAll();
    });

    eventBus.on('elements.changed', ({ elements }) => {
      elements.forEach(element => this._update(element));
    });

    eventBus.on('diagram.clear', () => {
      this._shown.clear();
    });
  }

  /**
   * Get the resource the given element links to, if known.
   *
   * @param {Object} element
   *
   * @return {Object|null}
   */
  getLinkedResource(element) {
    const link = LINKS.find(link => is(element, link.elementType));

    if (!link) {
      return null;
    }

    const linkedId = getLinkedId(element, link);

    if (!linkedId || isExpression(linkedId)) {
      return null;
    }

    return this._resources.getAll().find(resource => {
      return resource.type === link.resourceType && resource[ link.property ] === linkedId;
    }) || null;
  }

  /**
   * Fire drilldown for the given element.
   *
   * @param {Object} element
   */
  drilldown(element) {
    const resource = this.getLinkedResource(element);

    if (!resource) {
      return;
    }

    this._eventBus.fire('resources.drilldown', { element, resource });
  }

  _updateAll() {
    this._elementRegistry.getAll().forEach(element => this._update(element));
  }

  _update(element) {
    if (element.labelTarget || !this._elementRegistry.get(element.id)) {
      return;
    }

    const resource = this.getLinkedResource(element);

    if (this._shown.get(element.id) === resource) {
      return;
    }

    this._removeOverlay(element);

    if (resource) {
      this._addOverlay(element, resource);
    }
  }

  _addOverlay(element, resource) {
    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'bjs-drilldown';
    button.innerHTML = ARROW_SVG;

    button.setAttribute('title', this._translate('Open {name}', { name: resource.name }));

    button.addEventListener('click', () => this.drilldown(element));

    this._overlays.add(element, OVERLAY_TYPE, {
      position: {
        bottom: -7,
        right: -8
      },
      html: button
    });

    this._shown.set(element.id, resource);
  }

  _removeOverlay(element) {
    this._overlays.remove({ element, type: OVERLAY_TYPE });

    this._shown.delete(element.id);
  }
}


// helpers //////////

function getLinkedId(element, link) {
  const extensionElements = getBusinessObject(element).get('extensionElements');

  if (!extensionElements) {
    return;
  }

  const extensionElement = extensionElements.get('values').find(value => {
    return is(value, link.extensionElementType);
  });

  return extensionElement && extensionElement.get(link.property);
}

function isExpression(value) {
  return typeof value === 'string' && value.startsWith('=');
}
