import {
  displayLogic,
  dropdown,
  number,
  showIf,
  size,
  toggle,
} from '@betty-blocks/component-sdk';
import { advanced } from '../../advanced';

export const categories = [
  {
    label: 'Visibility',
    expanded: true,
    members: ['visible', 'displayLogic'],
  },
  {
    label: 'Transition',
    expanded: true,
    members: [
      'transitionType',
      'direction',
      'collapsedSize',
      'transitionInOnRender',
      'duration',
      'mountOnEnter',
      'unmountOnExit',
    ],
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
  transitionType: dropdown(
    'Transition type',
    [
      ['Fade', 'fade'],
      ['Grow', 'grow'],
      ['Slide', 'slide'],
      ['Zoom', 'zoom'],
      ['Collapse', 'collapse'],
    ],
    {
      value: 'fade',
      configuration: {
        dataType: 'string',
      },
    },
  ),
  direction: dropdown(
    'Direction',
    [
      ['Up', 'up'],
      ['Down', 'down'],
      ['Left', 'left'],
      ['Right', 'right'],
    ],
    {
      value: 'up',
      configuration: {
        dataType: 'string',
        condition: showIf('transitionType', 'EQ', 'slide'),
      },
    },
  ),
  collapsedSize: size('Collapsed size', {
    value: '0px',
    configuration: {
      as: 'UNIT',
      condition: showIf('transitionType', 'EQ', 'collapse'),
    },
  }),
  transitionInOnRender: toggle('Transition in on render', {
    value: false,
  }),
  duration: number('Duration (ms)', {
    value: 300,
  }),
  mountOnEnter: toggle('Mount on first show', {
    value: false,
  }),
  unmountOnExit: toggle('Unmount when hidden', {
    value: false,
  }),
  ...advanced('Transition'),
};
