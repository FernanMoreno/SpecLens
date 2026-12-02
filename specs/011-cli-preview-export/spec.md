# Feature Specification: Local CLI Preview and Static Export

**Feature Branch**: `[011-cli-preview-export]`

**Created**: 2026-12-02

**Status**: Implemented

**Input**: Product vision from the original SpecLens proposal: start a local visual reader for a Spec Kit project and produce a static portal from its existing specifications.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Preview the current project (Priority: P1)

As a developer with a Spec Kit project, I want to start SpecLens from the command line so the portal opens with my project's specifications already loaded.

**Why this priority**: The product vision describes a simple first-run experience that discovers the current project and starts a local viewer without manual folder selection.

**Independent Test**: Run the preview command against a fixture project and verify the printed local URL opens an Overview for that project with the same recognized features and documents as direct folder loading.

**Acceptance Scenarios**:

1. **Given** a supported project in the current directory, **When** I run `speclens` or `speclens preview`, **Then** the local portal starts with that project's recognized specifications loaded and prints its URL.
2. **Given** a supported project in another directory, **When** I pass that path to the preview command, **Then** the portal opens the selected project while the current directory remains unchanged.
3. **Given** the preview is running, **When** I open its local URL, **Then** the portal behaves like the browser folder-loading experience and source actions refer to the selected project's relative paths.

---

### User Story 2 - Share a static project portal (Priority: P1)

As a project maintainer, I want to export a static SpecLens portal so teammates can browse the specifications using a static web host.

**Why this priority**: The proposal includes a static build as the path to publish the visual specification portal on an existing hosting service.

**Independent Test**: Build a fixture project into a new output directory, serve that directory with a static HTTP server, and verify its Overview and document reader show the project's recognized content and source paths.

**Acceptance Scenarios**:

1. **Given** a supported project, **When** I run `speclens build`, **Then** SpecLens creates a static portal in the default output directory.
2. **Given** I select an output directory, **When** the build succeeds, **Then** the portal contains the recognized project documents and the assets needed for the visual reader.
3. **Given** a generated portal is served by a static host, **When** a teammate opens it, **Then** they can navigate the project's supported Spec Kit views without needing the original repository checkout.

---

### User Story 3 - Understand command results and protect files (Priority: P2)

As a developer, I want clear CLI help and actionable errors so I can correct a command without risking my project or an existing export.

**Why this priority**: Reliable defaults and visible failures make the first-run commands usable across different projects and local environments.

**Independent Test**: Exercise help, invalid project paths, projects with no recognized documents, an occupied preview port, and a non-empty output directory; verify clear messages and no files are overwritten.

**Acceptance Scenarios**:

1. **Given** I request help, **When** I run the CLI help option, **Then** I see the supported commands and their options.
2. **Given** I request the CLI version, **When** I run its version option, **Then** I see the current package version.
3. **Given** the project path is missing or has no recognized Spec Kit documents, **When** I start preview or build, **Then** the command exits with an actionable explanation and does not create an export.
4. **Given** the selected output directory already contains files, **When** I run build, **Then** the command refuses to overwrite them and explains how to select another directory.
5. **Given** the requested preview port is already in use, **When** I start preview, **Then** the command exits with the URL/port issue and a way to choose another port.

## Edge Cases

- The project contains a constitution but no recognized feature documents.
- The project contains unrelated Markdown, binary files, nested directories, and hidden files alongside Spec Kit artifacts.
- The project path contains spaces or non-ASCII characters.
- The static output path is an empty existing directory, a non-empty directory, or the same as the project root.
- Authored Markdown contains text that resembles HTML or a closing script tag.
- The requested preview port is invalid, reserved, or unavailable.
- The preview server is stopped while the browser is still open.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The CLI MUST start a local preview when invoked without a subcommand and when invoked with `preview`.
- **FR-002**: Preview and build MUST use the current working directory by default and MUST allow a project path to be selected explicitly.
- **FR-003**: The CLI MUST read only the Spec Kit constitution and supported feature documents recognized by SpecLens; unrelated project files MUST NOT be included in the portal.
- **FR-004**: A successful preview MUST display the selected project in the existing SpecLens views and print the local URL.
- **FR-005**: The preview MUST be reachable from the local machine only, MUST NOT modify project files, and MUST NOT transmit project content to an external service.
- **FR-006**: The preview MUST allow a user-selected port and MUST report a clear error if that port is invalid or unavailable.
- **FR-007**: The build command MUST create a static portal with the visual assets and recognized project content needed to browse supported SpecLens views.
- **FR-008**: The build MUST allow an output path to be selected and MUST refuse to overwrite a non-empty output directory.
- **FR-009**: Preview and build MUST fail with an actionable message when the project path cannot be read or contains no recognized Spec Kit documents.
- **FR-010**: The CLI MUST provide help that describes its commands and options, and a version option that prints the current package version.
- **FR-011**: Authored Markdown MUST remain data in the rendered portal; markup in project documents MUST NOT execute as active page content.
- **FR-012**: The exported portal MUST be usable from a static web host without a backend service or original project checkout.

### Key Entities *(include if feature involves data)*

- **CLI invocation**: A command, project path, and command-specific options supplied by the user.
- **Project snapshot**: The project name and the supported Markdown file paths and contents read for one preview or build.
- **Preview session**: A local-only read session that serves the selected snapshot at a printed URL.
- **Static portal**: The reader assets and project snapshot written to an output directory for static hosting.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A supported project can be opened in the visual portal with one CLI invocation and without manually selecting its folder in the browser.
- **SC-002**: The project Overview shows every recognized feature and document that direct folder loading would show, with no unrelated Markdown included.
- **SC-003**: A successful build can be served as static files and provides the same supported navigation and source-reading behavior as preview.
- **SC-004**: Preview does not modify any project file and binds only to the local machine.
- **SC-005**: Invalid inputs, an occupied port, and a non-empty build destination each produce an actionable error without overwriting existing files.

## Assumptions

- Node.js 20 or later is available, matching the current repository requirement.
- The project directory is the current working directory unless an explicit path is supplied.
- The preview prints its URL and leaves opening a browser to the user; browser auto-launch is outside this increment.
- Preview reads one snapshot at startup; restarting it reloads file changes.
- A static build contains the recognized Markdown content needed by the portal, so the generated directory must be shared or published deliberately.
- Git history and change comparison remain a later feature.
