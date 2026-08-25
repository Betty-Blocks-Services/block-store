import {
  displayLogic,
  dropdown,
  number,
  showIf,
  size,
  toggle,
} from '@betty-blocks/component-sdk';
import { advanced } from '../../advanced';

const transitionTypeChoices: [string, string][] = [
  ['None', 'none'],
  ['Fade', 'fade'],
  ['Grow', 'grow'],
  ['Slide', 'slide'],
  ['Zoom', 'zoom'],
  ['Collapse', 'collapse'],
];

const directionChoices: [string, string][] = [
  ['Up', 'up'],
  ['Down', 'down'],
  ['Left', 'left'],
  ['Right', 'right'],
];

export const categories = [
  {
    label: 'Visibility',
    expanded: true,
    members: ['visible'],
  },
  {
    label: 'Show transition',
    expanded: true,
    members: [
      'showTransitionType',
      'showDirection',
      'showCollapsedSize',
      'showDuration',
    ],
  },
  {
    label: 'Hide transition',
    expanded: true,
    members: [
      'hideTransitionType',
      'hideDirection',
      'hideCollapsedSize',
      'hideDuration',
      'unmountOnExit',
      'mountOnEnter',
    ],
  },
  {
    label: 'Display logic',
    expanded: true,
    members: ['displayLogic'],
  },
  {
    label: 'Advanced Options',
    expanded: false,
    members: ['dataComponentAttribute'],
  },
];

export const transitionOptions = {
  visible: toggle('Initial visibility', {
    value: true,
    configuration: {
      as: 'VISIBILITY',
    },
  }),
  displayLogic: displayLogic('Display logic', {
    value: {},
  }),
  showTransitionType: dropdown('Show transition', transitionTypeChoices, {
    value: 'fade',
    configuration: {
      dataType: 'string',
    },
  }),
  showDirection: dropdown('Show direction', directionChoices, {
    value: 'up',
    configuration: {
      dataType: 'string',
      condition: showIf('showTransitionType', 'EQ', 'slide'),
    },
  }),
  showCollapsedSize: size('Show collapsed size', {
    value: '0px',
    configuration: {
      as: 'UNIT',
      condition: showIf('showTransitionType', 'EQ', 'collapse'),
    },
  }),
  showDuration: number('Show duration (ms)', {
    value: 300,
  }),
  hideTransitionType: dropdown('Hide transition', transitionTypeChoices, {
    value: 'fade',
    configuration: {
      dataType: 'string',
    },
  }),
  hideDirection: dropdown('Hide direction', directionChoices, {
    value: 'up',
    configuration: {
      dataType: 'string',
      condition: showIf('hideTransitionType', 'EQ', 'slide'),
    },
  }),
  hideCollapsedSize: size('Hide collapsed size', {
    value: '0px',
    configuration: {
      as: 'UNIT',
      condition: showIf('hideTransitionType', 'EQ', 'collapse'),
    },
  }),
  hideDuration: number('Hide duration (ms)', {
    value: 300,
  }),
  mountOnEnter: toggle('Mount on first show', {
    value: false,
    configuration: {
      // Only meaningful when hidden content stays mounted (reserving space)
      // between shows; if it unmounts on hide anyway, this has no effect.
      condition: showIf('unmountOnExit', 'EQ', false),
    },
  }),
  unmountOnExit: toggle('Unmount when hidden', {
    value: true,
  }),
  ...advanced('Transition'),
};
