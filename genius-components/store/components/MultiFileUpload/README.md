# MultiFileUpload

A form input that uploads several files at once. Every file gets its own row:

- **Uploading**: a progress bar with the percentage, and a cross to stop the upload.
- **Done**: the name opens the file in a new tab, Remove takes it out of the value (the record only changes when the form is sent).
- **Failed**: a red row with the reason in plain words (too large, type not allowed, too many files, or the upload itself failed), a button to choose another file in its place, and a cross to take it away.

The form cannot be sent while a file is still uploading: the browser shows the "Still uploading message" at the component.

## What it needs

1. A form field for the list of upload references. Pick it as **Property** (a File (multiple) or Image (multiple) property, or a new form field).
2. A **File** or **Image** property where each file is stored, usually on a model with one record per file that belongs to the main record. Choose its model as **Model** and the property as **Asset property**. Every file is uploaded with `generateFileUploadRequest(modelName, propertyName, contentType, fileName)` and then posted straight to storage with the fields of that request.
3. An action that loops over the references and creates one record per file, setting the asset property to the reference. A reference is only accepted by the property it was requested for ("Invalid file reference" otherwise), and a create step cannot set a File (multiple) property ("Arguments 'input.<field>' do not exist").
4. The person on the page needs the right to upload to that property (the presigned request runs as them).

## Options

The options panel follows the order a builder fills them in: the field and its label at the top, then these groups.

| Group                                 | Options                                                                                                                                                                                                                |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| (top)                                 | Property, Label, Helper text (the grey text next to the label, such as the size limit), Disabled (no adding or removing)                                                                                               |
| Upload                                | Model and Asset property: where each file is stored and the upload request is made for                                                                                                                                 |
| Validation                            | Required (at least one uploaded file), Allowed file types (`.pdf,.docx,image/*`; empty allows every type), Max files (empty allows any number), Max file size in bytes (20971520 is 20 MB; empty or 0 allows any size) |
| Texts: drop zone                      | The drop zone text and the choose button                                                                                                                                                                               |
| Texts: file rows                      | Uploading (`{percent}`), done, Remove, Choose another file, failed (`{reason}`)                                                                                                                                        |
| Texts: reasons a file is not uploaded | Too large (`{max}`, `{size}`), wrong type, too many files (`{max}`), upload failed                                                                                                                                     |
| Texts: form messages                  | Value required, and the message while a file is still uploading                                                                                                                                                        |
| Texts: screen readers                 | The names of the stop and take-away buttons (`{name}`)                                                                                                                                                                 |

## Styling

Colours, radius, gap and the height of the drop zone read css custom properties, each with its default as fallback. Set one on the component or any element around it to change it, for example:

```css
.my-uploader {
  --bb-multi-file-upload-primary: #3a475f;
  --bb-multi-file-upload-radius: 4px;
}
```

`text`, `muted`, `primary`, `focus`, `danger`, `danger-background`, `danger-border`, `border`, `row-background`, `drop-border`, `drop-background`, `drop-active-background`, `track`, `radius`, `gap`, `drop-height` (each prefixed with `--bb-multi-file-upload-`).

The component does not declare these properties itself: the page compiler drops the leading `--` of a declared custom property, so a declaration in `widget.jss` never reaches the page.

## Event

- **Change**: the list of upload references changed.
