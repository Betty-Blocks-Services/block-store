import type { Widget, WidgetOptionsCategory, WidgetParam } from '@/shared';
import { makeWidget, parseField } from './fieldCodec';

const MULTI_FILE_UPLOAD_PARAMS_JSON = `[{"name":"property","label":"Property","type":"schemaProperty","key":"schemaProperty","description":"Schema property this input binds to. Click through a has-many or habtm relation to the File or Image property; the form schema holds the uploaded file references as an array of text.","configuration":{"generatesSchemaProperty":true,"showOnDrop":true,"allowedKinds":["IMAGE_ARRAY","FILE_ARRAY"]}},{"name":"model","label":"Model","type":"model","description":"The related model used for asset storage (e.g. the has-many model holding each file record)"},{"name":"assetProperty","label":"Asset property","type":"property","description":"The File or Image property on the model where each uploaded file reference is stored","configuration":{"dependsOn":"model","hasFileUpload":true,"allowedKinds":["IMAGE","FILE"]}},{"name":"label","type":"variable","description":"Input label text","default":"File Upload"},{"name":"value","type":"staticOrVariable","description":"Current value of the component (array of references)","value":[""],"configuration":{"allowedKinds":["IMAGE_ARRAY","FILE_ARRAY"],"condition":{"type":"SHOW","option":"value","comparator":"EQ","value":"NEVER"},"isComponentState":true}},{"name":"required","label":"Required","type":"toggle","value":false,"description":"Whether the input is required"},{"name":"disabled","label":"Disabled","type":"toggle","value":false,"description":"Whether the input is disabled"},{"name":"allowedFileTypes","label":"Allowed file types","type":"variable","description":"Comma-separated MIME types or file extensions accepted by the file input (e.g. image/png,image/jpeg or .png,.jpg). Defaults to image/*.","default":"image/*"},{"name":"maxFiles","label":"Max files","type":"variable","description":"Maximum number of files that can be uploaded. Leave empty for unlimited.","default":""},{"name":"maxFileSize","label":"Max file size (bytes)","type":"number","description":"Maximum allowed file size in bytes. Leave empty or 0 to disable the size check."},{"name":"dropTitle","label":"Drop zone title","type":"variable","description":"Primary text shown in the empty drop zone","default":"Drop files here or click to upload"},{"name":"dropSubtitle","label":"Drop zone subtitle","type":"variable","description":"Secondary text shown below the drop zone title","default":"Specify which file extensions are supported"},{"name":"addMoreText","label":"Add more text","type":"variable","description":"Text shown in the compact drop zone when files are already uploaded","default":"Add more files"},{"name":"removeText","label":"Remove button text","type":"variable","description":"Aria label for the remove button on each file","default":"Remove"},{"key":"valueRequiredMessage","name":"valueRequiredMessage","type":"variable","label":"Value required message","default":"This field is required"}]`;

const MULTI_FILE_UPLOAD_CATEGORIES_JSON = `[{"label":"Validation","expanded":false,"members":["required","allowedFileTypes","maxFiles","maxFileSize"]},{"label":"Content","expanded":false,"members":["dropTitle","dropSubtitle","addMoreText","removeText"]}]`;

export const multiFileUploadParams: WidgetParam[] = parseField(
  MULTI_FILE_UPLOAD_PARAMS_JSON,
);

export const multiFileUploadCategories: WidgetOptionsCategory[] = parseField(
  MULTI_FILE_UPLOAD_CATEGORIES_JSON,
);

export const multiFileUpload: Widget = makeWidget({
  optionsCategories: multiFileUploadCategories,
  params: multiFileUploadParams,
});

export const noCategoriesParams: WidgetParam[] = [
  { label: 'Alpha', name: 'alpha', type: 'variable' },
  { name: 'beta', type: 'toggle', value: false },
];

export const noCategoriesWidget: Widget = makeWidget({
  params: noCategoriesParams,
});

export const interleavedParams: WidgetParam[] = [
  { name: 'ungroupedA', type: 'variable' },
  { name: 'groupedX', type: 'toggle', value: false },
  { name: 'ungroupedB', type: 'variable' },
  { name: 'groupedY', type: 'number' },
  { name: 'ungroupedC', type: 'variable' },
];

export const interleavedCategories: WidgetOptionsCategory[] = [
  { expanded: false, label: 'Group', members: ['groupedX', 'groupedY'] },
];

export const interleavedWidget: Widget = makeWidget({
  optionsCategories: interleavedCategories,
  params: interleavedParams,
});

export const duplicateNameParams: WidgetParam[] = [
  { label: 'First', name: 'dup', type: 'variable' },
  { label: 'Second', name: 'dup', type: 'toggle' },
];

export const duplicateNameWidget: Widget = makeWidget({
  params: duplicateNameParams,
});

export const namelessParams: Record<string, unknown>[] = [
  { label: 'Named', name: 'named', type: 'variable' },
  { label: 'Nameless option', type: 'variable' },
];

export const namelessWidget: Widget = makeWidget({ params: namelessParams });
