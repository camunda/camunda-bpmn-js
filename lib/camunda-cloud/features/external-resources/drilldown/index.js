/**
 * Copyright Camunda Services GmbH and/or licensed to Camunda Services GmbH
 * under one or more contributor license agreements. See the NOTICE file
 * distributed with this work for additional information regarding copyright
 * ownership.
 *
 * Camunda licenses this file to you under the MIT; you may not use this file
 * except in compliance with the MIT License.
 */

import OverlaysModule from 'diagram-js/lib/features/overlays';

import { ResourceDrilldown } from './ResourceDrilldown.js';

export const ResourceDrilldownModule = {
  __depends__: [ OverlaysModule ],
  __init__: [ 'resources.drilldown' ],
  'resources.drilldown': [ 'type', ResourceDrilldown ]
};
