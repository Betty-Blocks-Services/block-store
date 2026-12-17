import { registerValidator } from './registry';
import { jsonValidator } from './validators/jsonValidator';
import { jssValidator } from './validators/jssValidator';
import { jsxValidator } from './validators/jsxValidator';

registerValidator('jsx', jsxValidator);
registerValidator('jss', jssValidator);
registerValidator('params', jsonValidator);
registerValidator('triggers', jsonValidator);
registerValidator('optionsCategories', jsonValidator);
registerValidator('dependencies', jsonValidator);
