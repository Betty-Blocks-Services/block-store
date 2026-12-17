# Genius components

Extra components for Genius pages. They are not in the standard page builder: you add them to your application yourself, as described below.

- [MultiFileUpload](store/components/MultiFileUpload/README.md): uploads several files at once with a presigned upload request, each file with its own progress, link and error.

## How it works

The page builder shows these components only while your application has a configuration `GENIUS_COMPONENT_SET` that holds the web address of the uploaded set. While it is on, the page builder shows this set instead of the standard components, for everyone who builds pages in that application. So you turn it on, place the components, and turn it off again.

The configuration only decides what the page builder offers. A component on a page keeps working whether the set is on or off, so acceptance and production do not need the configuration.

## Step by step

1. **Build what the components need**, such as their actions. The page of each component (links above) says what that is.
2. **Build the page with the standard components**: the page itself and, for each component, for example a Button and the Dialog it opens. While the set is on, the standard components are not in the page builder.
3. **Turn the set on** (below).
4. **Place the components** and fill in their options. You can place several in one go, for example an export and an import.
5. **Turn the set off** (below).

## Turn the set on

The first time:

1. Build the set: `bun install` and `bun run generate` in this folder write `public/components.json`.
2. In the IDE, open Public files and upload `components.json`. The IDE drops the extension, so the file is called `components`. Copy the web address that Public files shows for it.
3. In Configurations, add a configuration set `GENIUS_COMPONENT_SET` with one configuration `COMPONENTS`: kind Text, not secret, and as its value the web address you copied.
4. Reload the page builder. Its list now holds the components of this set.

The next times, the file and the configuration are already there: rename the configuration set from `GENIUS_COMPONENT_SET_OFF` back to `GENIUS_COMPONENT_SET` and reload the page builder.

## Turn the set off

Rename the configuration set to `GENIUS_COMPONENT_SET_OFF` and reload the page builder. The standard components are back. Do not delete the configuration set, because you need it again the next time.

## A new version of a component

A component on a page keeps the version it was placed with. To get a newer version, for a fix or a new option:

1. Build the set again with `bun run generate`.
2. In Public files, upload it again in place of the file `components`. Its web address stays the same, so the configuration needs no change.
3. Turn the set on.
4. Write down the options of the component on the page, such as its property, model and asset property. Delete the component, place it again and fill in those options again.
5. Turn the set off.

## Change or add a component

This folder also holds the editor these components are made in. How to run and change it is in [DEVELOPMENT.md](DEVELOPMENT.md).
