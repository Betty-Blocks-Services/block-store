<Form onSubmit={() => {}} layout="vertical" buttonText="Save step">
  <MultiFileUpload
    property="attachments"
    label="Files"
    helperText="(optional, several at once, max. 20 MB per file)"
    maxFileSize={20971520}
    required={false}
    disabled={false}
  />
</Form>