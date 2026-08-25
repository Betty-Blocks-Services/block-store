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
      'hiddenBehavior',
      'reserveSpaceBeforeFirstShow',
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
  hiddenBehavior: dropdown(
    'Hidden behavior',
    [
      ['Reserve space', 'reserve-space'],
      ['Collapse space', 'collapse-space'],
      ['Remove from DOM', 'remove-from-dom'],
    ],
    {
      value: 'remove-from-dom',
      configuration: {
        dataType: 'string',
      },
    },
  ),
  reserveSpaceBeforeFirstShow: toggle('Reserve space before first show', {
    value: true,
    configuration: {
      // Only meaningful when hidden content stays mounted and reserves
      // space between shows; the other two behaviors already avoid taking
      // space before the first show too, so this wouldn't change anything.
      condition: showIf('hiddenBehavior', 'EQ', 'reserve-space'),
    },
  }),
  ...advanced('Transition'),
};
