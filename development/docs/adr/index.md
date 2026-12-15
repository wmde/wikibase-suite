# Architecture decision records

This directory collects Architecture Decision Records, as outlined by Michael Nygard in his article: http://thinkrelevance.com/blog/2011/11/15/documenting-architecture-decisions

Architecture (understood widely) decisions should be documented in the ADR format.

A template for this repository is provided in the [ADR template](./NNNN-adr-template.md).

ADRs related to possible changed, superseded or any other outdated decisions should NOT be removed from the directory. Superseding decisions should reference ADRs they're changing or overriding.

Current ADRs include:

- [1 - docker image repository](0001-docker-image-repository.md)
- [2 - tarball hosting](0002-tarball-hosting.md)
- [3 - tarball contents](0003-tarball-contents.md)
- [4 - wdqs tarball contents](0004-wdqs-tarball-content.md)
- [5 - release notes process](0005-release-notes-process.md)
- [6 - pipeline runner](0006-pipline-runner.md)
- [7 - wikibase release notes publishing](0007-wikibase-release-notes-publish.md)
- [8 - WMDE repository release notes](0008-wmde-repo-release-notes.md)
- [9 - non-WMDE release notes](0009-non-WMDE-release-notes.md)
- [10 - queryservice tarball](0010-queryservice-tarball.md)
- [11 - wikibase bundle](0011-wikibase-bundle.md)
- [12 - versioning](0012-versioning.md)
- [13 - docker latest tag](0013-docker-latest-tag.md)
- [14 - signing release packages](0014-signing-release-packages.md)
- [15 - security fixes non wmde software](0015-security-fixes-non-wmde-software.md)
- [16 - updating non wmde software](0016-updating-non-wmde-software.md)
- [17 - using mediawiki docker image](0017-using-mediawiki-docker-image.md)
- [18 - anonymous access defaults for the Wikibase Docker Image](0018-anonymous-access-defaults.md)
- [19 - support multi-platform image builds (AMD64 and ARM64)](0019-multi-platform-images.md)
- [20 - generate upstream updates and image changelogs](0020-upstream-updates-and-changelogs.md)
- [21 - product-first monorepo](0021-product-first-monorepo.md)
- [22 - WBS Tools foundation](0022-wbs-tools-foundation.md)
- [23 - release preflight checks](0023-release-preflight.md)
- [24 - WBS upgrade command](0024-wbs-upgrade-command.md)
- [25 - ontology presets](0025-ontology-presets.md)
- [26 - shared Wikibase application image for Suite and Cloud](0026-shared-wikibase-application-image.md)
