import { expect } from 'chai';

import {
  bootstrapModeler,
  getBpmnJS,
  inject
} from 'test/TestHelper';

import coreModule from 'bpmn-js/lib/core';
import modelingModule from 'bpmn-js/lib/features/modeling';

import { getBusinessObject } from 'bpmn-js/lib/util/ModelUtil';

import zeebeModdle from 'zeebe-bpmn-moddle/resources/zeebe.json';

import {
  ResourcesModule,
  ResourceDrilldownModule
} from 'lib/camunda-cloud/features/external-resources';

import { OVERLAY_TYPE } from 'lib/camunda-cloud/features/external-resources/drilldown/ResourceDrilldown';

import diagramXML from './ResourceDrilldown.bpmn';
import resourcesJSON from '../../resources.json';


describe('camunda-cloud/features/external-resources - ResourceDrilldown', function() {

  beforeEach(bootstrapModeler(diagramXML, {
    modules: [
      coreModule,
      modelingModule,
      ResourcesModule,
      ResourceDrilldownModule
    ],
    moddleExtensions: {
      zeebe: zeebeModdle
    }
  }));

  beforeEach(inject(function(resources) {
    resources.set(resourcesJSON);
  }));


  describe('overlay', function() {

    it('should show on import', async function() {

      // when
      await getBpmnJS().importXML(diagramXML);

      // then
      expectOverlay(getBpmnJS().get('elementRegistry').get('CALL_ACTIVITY'), 'Payment Process');
    });


    it('should show for linked call activity', inject(function(elementRegistry) {

      // then
      expectOverlay(elementRegistry.get('CALL_ACTIVITY'), 'Payment Process');
    }));


    it('should show for linked business rule task', inject(function(elementRegistry) {

      // then
      expectOverlay(elementRegistry.get('BUSINESS_RULE_TASK'), 'Credit Score');
    }));


    it('should show for linked user task', inject(function(elementRegistry) {

      // then
      expectOverlay(elementRegistry.get('USER_TASK'), 'Invoice Form');
    }));


    [
      [ 'unknown resource', 'CALL_ACTIVITY_UNKNOWN' ],
      [ 'expression', 'CALL_ACTIVITY_EXPRESSION' ],
      [ 'no linked ID', 'CALL_ACTIVITY_EMPTY' ],
      [ 'form key', 'USER_TASK_FORM_KEY' ],
      [ 'unsupported element', 'TASK' ]
    ].forEach(([ description, id ]) => {

      it(`should NOT show for ${ description }`, inject(function(elementRegistry) {

        // then
        expectNoOverlay(elementRegistry.get(id));
      }));

    });

  });


  describe('update', function() {

    it('should show when resources change', inject(function(elementRegistry, resources) {

      // given
      const element = elementRegistry.get('CALL_ACTIVITY_UNKNOWN');

      // when
      resources.set([
        ...resourcesJSON,
        { type: 'bpmnProcess', name: 'Unknown Process', processId: 'unknownProcess' }
      ]);

      // then
      expectOverlay(element, 'Unknown Process');
    }));


    it('should hide when resources change', inject(function(elementRegistry, resources) {

      // given
      const element = elementRegistry.get('CALL_ACTIVITY');

      // when
      resources.set([]);

      // then
      expectNoOverlay(element);
    }));


    it('should update on linked ID change', inject(function(elementRegistry, modeling) {

      // given
      const element = elementRegistry.get('CALL_ACTIVITY');

      // when
      modeling.updateModdleProperties(element, getCalledElement(element), {
        processId: 'unknownProcess'
      });

      // then
      expectNoOverlay(element);
    }));


    it('should update on undo', inject(function(commandStack, elementRegistry, modeling) {

      // given
      const element = elementRegistry.get('CALL_ACTIVITY');

      modeling.updateModdleProperties(element, getCalledElement(element), {
        processId: 'unknownProcess'
      });

      // when
      commandStack.undo();

      // then
      expectOverlay(element, 'Payment Process');
    }));


    it('should NOT re-create unchanged overlay', inject(function(elementRegistry, modeling) {

      // given
      const element = elementRegistry.get('CALL_ACTIVITY');

      const button = getOverlayButton(element);

      // when
      modeling.updateProperties(element, { name: 'Renamed' });

      // then
      expect(getOverlayButton(element)).to.equal(button);
    }));

  });


  describe('drilldown', function() {

    it('should fire <resources.drilldown> on click', inject(function(elementRegistry, eventBus) {

      // given
      const element = elementRegistry.get('BUSINESS_RULE_TASK');

      const events = [];

      eventBus.on('resources.drilldown', event => events.push(event));

      // when
      getOverlayButton(element).click();

      // then
      expect(events).to.have.length(1);

      const { element: firedElement, resource } = events[0];

      expect(firedElement).to.equal(element);
      expect(resource).to.include({ type: 'dmnDecision', decisionId: 'creditScore' });
    }));

  });


  describe('API', function() {

    it('should return linked resource', inject(function(elementRegistry) {

      // when
      const resource = getResourceDrilldown().getLinkedResource(elementRegistry.get('USER_TASK'));

      // then
      expect(resource).to.include({ type: 'form', formId: 'invoiceForm' });
    }));


    it('should return null for unlinked element', inject(function(elementRegistry) {

      // when
      const resource = getResourceDrilldown().getLinkedResource(elementRegistry.get('TASK'));

      // then
      expect(resource).to.be.null;
    }));

  });

});


// helpers //////////

function getOverlays(element) {
  return getBpmnJS().get('overlays').get({ element, type: OVERLAY_TYPE });
}

function getResourceDrilldown() {
  return getBpmnJS().get('resources.drilldown');
}

function getOverlayButton(element) {
  const [ overlay ] = getOverlays(element);

  return overlay && overlay.html;
}

function expectOverlay(element, resourceName) {
  const button = getOverlayButton(element);

  expect(button, `drilldown on <${ element.id }>`).to.exist;
  expect(button.title).to.eql(`Open ${ resourceName }`);
}

function expectNoOverlay(element) {
  expect(getOverlays(element), `drilldown on <${ element.id }>`).to.be.empty;
}

function getCalledElement(element) {
  return getBusinessObject(element).get('extensionElements').get('values')[0];
}
