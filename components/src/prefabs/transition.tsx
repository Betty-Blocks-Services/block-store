import { prefab, Icon } from '@betty-blocks/component-sdk';
import { Transition } from './structures';

const attributes = {
  category: 'LAYOUT',
  icon: Icon.ContainerIcon,
  keywords: ['Layout', 'transition', 'fade', 'animation'],
};

export default prefab('Transition', attributes, undefined, [Transition({}, [])]);
