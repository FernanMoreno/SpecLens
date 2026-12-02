# Data Model: Spec Artifact Map

## FeatureDocumentStatus

An overview value derived from one feature and one supported document type.

| Field | Type | Constraints |
| --- | --- | --- |
| `featureSlug` | string | Existing feature slug; used by current reader navigation |
| `featureName` | string | Existing displayed feature name |
| `featureId` | string | Existing feature ID when present |
| `documentType` | string | One of `spec`, `plan`, `tasks`, `research`, `data-model`, `api-contract` |
| `documentLabel` | string | Existing reader label for the type |
| `present` | boolean | True only when the feature model contains that document type |

When `present` is true, the rendered action uses the existing feature slug and document type. An absent value has no source path and no navigation action.

## DocumentMap

A read-only list of the current features and their `FeatureDocumentStatus` values. It is derived on render from the project model; it is not persisted and does not change task, requirement, or feature status.
