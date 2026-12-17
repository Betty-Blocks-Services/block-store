(() => {
  const { env, useText } = B;
  const isDev = env === 'dev';
  const props = typeof resolveProps === 'undefined' ? options : resolveProps();

  const {
    className,
    disabled,
    required,
    value,
    assetProperty,
    maxFileSize,
    onChange,
  } = props;

  const textOf = isDev ? (text) => useText(text) : (text) => text;
  const label = textOf(props.label);
  const helperText = textOf(props.helperText);
  const allowedFileTypes = String(textOf(props.allowedFileTypes) || '').trim();
  const maxFiles = parseInt(textOf(props.maxFiles), 10) || 0;
  const texts = {
    dropTitle: textOf(props.dropTitle),
    choose: textOf(props.chooseText),
    done: textOf(props.doneText),
    uploading: textOf(props.uploadingText),
    remove: textOf(props.removeText),
    stop: textOf(props.stopText),
    dismiss: textOf(props.dismissText),
    chooseOther: textOf(props.chooseOtherText),
    failed: textOf(props.failedText),
    tooLarge: textOf(props.tooLargeText),
    wrongType: textOf(props.wrongTypeText),
    tooMany: textOf(props.tooManyText),
    uploadFailed: textOf(props.uploadFailedText),
    required: textOf(props.valueRequiredMessage),
    waitForUpload: textOf(props.waitForUploadMessage),
  };

  const fill = (template, values) =>
    String(template || '').replace(/\{(\w+)\}/g, (match, key) =>
      key in values ? String(values[key]) : match,
    );

  const sizeLabel = (bytes) => {
    const size = Number(bytes) || 0;
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${Math.round(size / 1024)} kB`;
    if (size < 1024 * 1024 * 1024) {
      const mb = size / (1024 * 1024);
      return `${mb < 10 ? Math.round(mb * 10) / 10 : Math.round(mb)} MB`;
    }
    return `${Math.round((size / (1024 * 1024 * 1024)) * 10) / 10} GB`;
  };

  const nameFromUrl = (url) => {
    try {
      const path = new URL(url, window.location.href).pathname;
      return decodeURIComponent(path.split('/').pop() || url);
    } catch (e) {
      return String(url);
    }
  };

  const toItems = (raw) => {
    if (raw === null || raw === undefined || raw === '') return [];
    if (typeof raw === 'string') {
      try {
        return toItems(JSON.parse(raw));
      } catch (e) {
        return [raw];
      }
    }
    if (Array.isArray(raw)) {
      return raw.filter((item) => item !== null && item !== '');
    }
    return [raw];
  };

  const rowOfItem = (item, index) => {
    const isObject = typeof item === 'object';
    const url = isObject ? item.url || '' : String(item);
    return {
      id: `existing-${index}`,
      name: (isObject && (item.name || item.fileName)) || nameFromUrl(url),
      size: isObject ? item.size : undefined,
      status: 'done',
      url,
      ref: isObject ? item.reference || url : url,
      existing: true,
    };
  };

  const sampleRows = [
    { id: 's1', name: 'letter.pdf', size: 98304, status: 'done', url: '#' },
    {
      id: 's2',
      name: 'house_rules.docx',
      size: 40960,
      status: 'uploading',
      percent: 60,
    },
    {
      id: 's3',
      name: 'entrance.mp4',
      size: 88080384,
      status: 'failed',
      reason: fill(texts.tooLarge, { max: '20 MB', size: '84 MB' }),
    },
  ];

  const idRef = useRef(null);
  if (idRef.current === null) {
    idRef.current = `multi-file-upload-${Math.random().toString(36).slice(2, 9)}`;
  }
  const baseId = idRef.current;

  const [rows, setRows] = useState(() => toItems(value).map(rowOfItem));
  const [dragActive, setDragActive] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const rowsRef = useRef(rows);
  const requestsRef = useRef({});
  const artifactRef = useRef(null);
  const fileInputRef = useRef(null);
  const replaceInputRef = useRef(null);
  const replaceIdRef = useRef(null);
  const chooseRef = useRef(null);
  const validityRef = useRef(null);
  const lastEmittedRef = useRef(JSON.stringify(toItems(value)));
  const onChangeRef = useRef(onChange);
  const counterRef = useRef(0);

  useEffect(() => {
    onChangeRef.current = onChange;
  });

  useEffect(() => {
    rowsRef.current = rows;
  }, [rows]);

  useEffect(() => {
    if (isDev) {
      return;
    }
    const incoming = JSON.stringify(toItems(value));
    if (incoming === lastEmittedRef.current) return;
    lastEmittedRef.current = incoming;
    setRows((previous) => [
      ...toItems(value).map(rowOfItem),
      ...previous.filter((row) => !row.existing && row.status !== 'done'),
    ]);
  }, [value]);

  useEffect(() => {
    if (isDev) {
      return;
    }
    const emitted = rows
      .filter((row) => row.status === 'done')
      .map((row) => row.ref);
    const serialised = JSON.stringify(emitted);
    if (serialised === lastEmittedRef.current) return;
    lastEmittedRef.current = serialised;
    if (onChangeRef.current) onChangeRef.current(emitted);
  }, [rows]);

  useEffect(() => {
    if (isDev) {
      return undefined;
    }
    return () => {
      Object.values(requestsRef.current).forEach((request) => request.abort());
      rowsRef.current.forEach((row) => {
        if (row.objectUrl) URL.revokeObjectURL(row.objectUrl);
      });
    };
  }, []);

  const uploading = rows.some((row) => row.status === 'uploading');
  const doneCount = rows.filter((row) => row.status === 'done').length;
  const validityMessage = uploading
    ? texts.waitForUpload || 'Wait for the upload to finish'
    : required && doneCount === 0
      ? texts.required || 'This field is required'
      : '';

  useEffect(() => {
    if (isDev) {
      return;
    }
    if (validityRef.current) {
      validityRef.current.setCustomValidity(validityMessage);
    }
    if (errorMessage) setErrorMessage(validityMessage);
  }, [validityMessage]);

  const updateRow = (id, changes) =>
    setRows((previous) =>
      previous.map((row) => (row.id === id ? { ...row, ...changes } : row)),
    );

  const failRow = (id, reason, name) => {
    updateRow(id, { status: 'failed', reason, percent: undefined });
    setAnnouncement(`${name}: ${fill(texts.failed, { reason })}`);
  };

  const loadArtifact = () => {
    if (!artifactRef.current) {
      artifactRef.current = fetch('/static/artifact.json').then((response) => {
        if (!response.ok) throw new Error(`artifact ${response.status}`);
        return response.json();
      });
    }
    return artifactRef.current;
  };

  const propertyIdOf = (option) => {
    if (Array.isArray(option)) return option[0];
    if (option && typeof option === 'object') return propertyIdOf(option.id);
    return option;
  };

  const tokenOf = () => {
    const fromStorage = localStorage.getItem('TOKEN');
    if (fromStorage) return fromStorage;
    const cookie = document.cookie
      .split('; ')
      .find((part) => part.startsWith('betty_jwt='));
    return cookie ? cookie.split('=')[1] : null;
  };

  const requestUpload = async (file) => {
    const artifact = await loadArtifact();
    const property = artifact.properties[propertyIdOf(assetProperty)];
    const model = property && artifact.models[property.modelId];
    if (!property || !model) {
      throw new Error('Choose a model and an asset property');
    }
    const token = tokenOf();
    const response = await fetch(
      `${artifact.apiUrl}/${artifact.applicationId}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          operationName: 'GenerateFileUploadRequest',
          query:
            'mutation GenerateFileUploadRequest($modelName: String!, $propertyName: String!, $contentType: String!, $fileName: String!) { generateFileUploadRequest(modelName: $modelName, propertyName: $propertyName, contentType: $contentType, fileName: $fileName) { ... on PresignedPostRequest { reference fields url } } }',
          variables: {
            modelName: model.name,
            propertyName: property.name,
            contentType: file.type || 'application/octet-stream',
            fileName: file.name,
          },
        }),
      },
    );
    const { data, errors } = await response.json();
    if (errors && errors.length) throw new Error(errors[0].message);
    const request = data && data.generateFileUploadRequest;
    if (!request || !request.url) throw new Error('No upload request');
    return request;
  };

  const sendFile = (id, file, request) =>
    new Promise((resolve, reject) => {
      const fields =
        typeof request.fields === 'string'
          ? JSON.parse(request.fields)
          : request.fields || {};
      const formData = new FormData();
      Object.entries(fields).forEach(([key, fieldValue]) =>
        formData.append(key, fieldValue),
      );
      formData.append('file', file);
      const xhr = new XMLHttpRequest();
      requestsRef.current[id] = xhr;
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          updateRow(id, {
            percent: Math.min(
              99,
              Math.round((event.loaded / event.total) * 100),
            ),
          });
        }
      };
      xhr.onload = () => {
        delete requestsRef.current[id];
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve();
          return;
        }
        const xml = new DOMParser().parseFromString(
          xhr.responseText || '',
          'text/xml',
        );
        const message = xml.querySelector('Message');
        reject(new Error(message ? message.textContent : ''));
      };
      xhr.onerror = () => {
        delete requestsRef.current[id];
        reject(new Error(''));
      };
      xhr.onabort = () => {
        delete requestsRef.current[id];
        reject(new Error('aborted'));
      };
      xhr.open('POST', request.url);
      xhr.send(formData);
    });

  const upload = async (id, file) => {
    try {
      const request = await requestUpload(file);
      if (!rowsRef.current.some((row) => row.id === id)) return;
      await sendFile(id, file, request);
      updateRow(id, {
        status: 'done',
        percent: 100,
        ref: request.reference,
        objectUrl: URL.createObjectURL(file),
      });
      setAnnouncement(`${file.name}: ${texts.done}`);
    } catch (error) {
      if (error && error.message === 'aborted') return;
      if (!rowsRef.current.some((row) => row.id === id)) return;
      failRow(id, (error && error.message) || texts.uploadFailed, file.name);
    }
  };

  const typeAllowed = (file) => {
    if (!allowedFileTypes || allowedFileTypes === '*') return true;
    const name = file.name.toLowerCase();
    const type = (file.type || '').toLowerCase();
    return allowedFileTypes
      .split(',')
      .map((pattern) => pattern.trim().toLowerCase())
      .filter(Boolean)
      .some((pattern) => {
        if (pattern.startsWith('.')) return name.endsWith(pattern);
        if (pattern.endsWith('/*'))
          return type.startsWith(pattern.slice(0, -1));
        return type === pattern;
      });
  };

  const addFiles = (files, replaceId) => {
    if (disabled || !files.length) return;
    const kept = rowsRef.current.filter((row) => row.id !== replaceId);
    let active = kept.filter((row) => row.status !== 'failed').length;
    const added = files.map((file) => {
      counterRef.current += 1;
      const id = `${baseId}-${counterRef.current}`;
      const base = { id, name: file.name, size: file.size };
      if (!typeAllowed(file)) {
        return { ...base, status: 'failed', reason: texts.wrongType };
      }
      if (maxFileSize && file.size > maxFileSize) {
        return {
          ...base,
          status: 'failed',
          reason: fill(texts.tooLarge, {
            max: sizeLabel(maxFileSize),
            size: sizeLabel(file.size),
          }),
        };
      }
      if (maxFiles && active >= maxFiles) {
        return {
          ...base,
          status: 'failed',
          reason: fill(texts.tooMany, { max: maxFiles }),
        };
      }
      active += 1;
      return { ...base, status: 'uploading', percent: 0, file };
    });
    const replaced = rowsRef.current.find((row) => row.id === replaceId);
    const next = replaced
      ? kept
          .slice(0, rowsRef.current.indexOf(replaced))
          .concat(added, kept.slice(rowsRef.current.indexOf(replaced)))
      : kept.concat(added);
    rowsRef.current = next;
    setRows(next);
    setErrorMessage('');
    added
      .filter((row) => row.status === 'uploading')
      .forEach((row) => upload(row.id, row.file));
    added
      .filter((row) => row.status === 'failed')
      .forEach((row) =>
        setAnnouncement(
          `${row.name}: ${fill(texts.failed, { reason: row.reason })}`,
        ),
      );
  };

  const removeRow = (id) => {
    const request = requestsRef.current[id];
    if (request) request.abort();
    const row = rowsRef.current.find((item) => item.id === id);
    if (row && row.objectUrl) URL.revokeObjectURL(row.objectUrl);
    const next = rowsRef.current.filter((item) => item.id !== id);
    rowsRef.current = next;
    setRows(next);
    if (chooseRef.current) chooseRef.current.focus();
  };

  const chooseFiles = () => {
    if (fileInputRef.current) fileInputRef.current.click();
  };

  const onDropzoneClick = (event) => {
    if (disabled || event.target.closest('button, input')) return;
    chooseFiles();
  };

  const chooseReplacement = (id) => {
    replaceIdRef.current = id;
    if (replaceInputRef.current) replaceInputRef.current.click();
  };

  const onFilesChosen = (event) => {
    addFiles(Array.from(event.target.files || []));
    event.target.value = '';
  };

  const onReplacementChosen = (event) => {
    addFiles(Array.from(event.target.files || []), replaceIdRef.current);
    replaceIdRef.current = null;
    event.target.value = '';
  };

  const onDragOver = (event) => {
    event.preventDefault();
    if (!disabled) setDragActive(true);
  };

  const onDragLeave = (event) => {
    event.preventDefault();
    setDragActive(false);
  };

  const onDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    addFiles(Array.from(event.dataTransfer.files || []));
  };

  const shownRows = isDev ? sampleRows : rows;
  const labelId = `${baseId}-label`;
  const errorId = `${baseId}-error`;
  const accept =
    allowedFileTypes && allowedFileTypes !== '*' ? allowedFileTypes : undefined;

  const fileIcon = (
    <svg
      className={classes.fileIcon}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z" />
      <path d="M14 3v5h5" />
    </svg>
  );

  const crossIcon = (
    <svg
      className={classes.crossIcon}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </svg>
  );

  return (
    <div
      className={`${classes.root} ${isDev ? includeStyling() : className || ''}`}
      data-disabled={disabled ? 'true' : 'false'}
    >
      {(label || helperText) && (
        <span id={labelId} className={classes.label}>
          {label}
          {helperText && (
            <span className={classes.labelHint}> {helperText}</span>
          )}
        </span>
      )}
      <div
        className={classes.list}
        role="group"
        aria-labelledby={label ? labelId : undefined}
      >
        {shownRows.map((row) => (
          <div key={row.id} className={classes.row} data-status={row.status}>
            {fileIcon}
            <div className={classes.name}>
              {row.status === 'done' && (row.url || row.objectUrl) ? (
                <a
                  className={classes.fileLink}
                  href={row.url || row.objectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {row.name}
                </a>
              ) : (
                <span className={classes.fileName}>{row.name}</span>
              )}
              {row.status === 'uploading' && (
                <div
                  className={classes.bar}
                  role="progressbar"
                  aria-valuenow={row.percent || 0}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={row.name}
                >
                  <span
                    className={classes.barFill}
                    style={{ width: `${row.percent || 0}%` }}
                  />
                </div>
              )}
              {row.status === 'failed' ? (
                <span className={classes.reason}>
                  {fill(texts.failed, { reason: row.reason })}
                </span>
              ) : (
                <span className={classes.meta}>
                  {row.status === 'uploading'
                    ? fill(texts.uploading, { percent: row.percent || 0 })
                    : [
                        row.size !== undefined ? sizeLabel(row.size) : '',
                        texts.done,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                </span>
              )}
            </div>
            {row.status === 'done' && (
              <button
                type="button"
                className={classes.removeButton}
                disabled={disabled}
                onClick={() => removeRow(row.id)}
                aria-label={`${texts.remove} ${row.name}`}
              >
                {texts.remove}
              </button>
            )}
            {row.status === 'failed' && (
              <button
                type="button"
                className={classes.textButton}
                disabled={disabled}
                onClick={() => chooseReplacement(row.id)}
              >
                {texts.chooseOther}
              </button>
            )}
            {row.status !== 'done' && (
              <button
                type="button"
                className={classes.iconButton}
                disabled={disabled && row.status !== 'uploading'}
                onClick={() => removeRow(row.id)}
                aria-label={fill(
                  row.status === 'uploading' ? texts.stop : texts.dismiss,
                  { name: row.name },
                )}
              >
                {crossIcon}
              </button>
            )}
          </div>
        ))}
        <div
          className={classes.dropzone}
          data-active={String(dragActive)}
          data-disabled={String(Boolean(disabled))}
          onDragOver={onDragOver}
          onDragEnter={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          onClick={onDropzoneClick}
        >
          <svg
            className={classes.uploadIcon}
            viewBox="0 0 24 24"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M12 16V4" />
            <path d="M7 9l5-5 5 5" />
            <path d="M5 20h14" />
          </svg>
          <span>
            {texts.dropTitle}{' '}
            <button
              ref={chooseRef}
              type="button"
              className={classes.chooseButton}
              disabled={disabled}
              onClick={chooseFiles}
              aria-describedby={errorMessage ? errorId : undefined}
            >
              {texts.choose}
            </button>
          </span>
          <input
            ref={fileInputRef}
            className={classes.hiddenInput}
            type="file"
            multiple
            accept={accept}
            tabIndex={-1}
            aria-hidden="true"
            disabled={disabled}
            onChange={onFilesChosen}
          />
          <input
            ref={replaceInputRef}
            className={classes.hiddenInput}
            type="file"
            accept={accept}
            tabIndex={-1}
            aria-hidden="true"
            disabled={disabled}
            onChange={onReplacementChosen}
          />
        </div>
      </div>
      <input
        ref={validityRef}
        className={classes.hiddenInput}
        tabIndex={-1}
        aria-hidden="true"
        name={label}
        value={String(doneCount)}
        onChange={() => {}}
        disabled={disabled}
        onInvalid={(event) => {
          event.preventDefault();
          setErrorMessage(event.target.validationMessage);
          if (chooseRef.current) chooseRef.current.focus();
        }}
      />
      {errorMessage && (
        <p id={errorId} className={classes.error} role="alert">
          {errorMessage}
        </p>
      )}
      <div className={classes.srOnly} aria-live="polite">
        {announcement}
      </div>
    </div>
  );
})()