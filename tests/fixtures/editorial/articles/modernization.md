---
type: article
title: "Example: legacy modernization"
slug: legacy-modernization
description: "Synthetic case study about choosing incremental migration."
language: en
publish: true
publication: published
featured: true
topics: [software-architecture]
format: case-study
publishedAt: "2025-01-01"
projectSlugs: [migration-lab]
---
This is a synthetic example, not professional experience.

## Context

Choose incremental change over a full rewrite.

## Trade-offs

```ts
const strategy = "incremental";
```

```mermaid
flowchart TD
  A[Legacy] --> B[Adapter]
  B --> C[New service]
```

See the [project](/projects/migration-lab/).
