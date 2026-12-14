# Wikibase image manifest
#
# Extension source metadata and pins are in build/extensions.json.
# This file selects image-level build inputs, metadata, and tags.

variable "IMAGE_NAME" {
  default = "wikibase"
}

variable "IMAGE_VERSION" {
  default = "8.3.0"

  validation {
    condition     = can(regex("^[0-9]+\\.[0-9]+\\.[0-9]+$", IMAGE_VERSION))
    error_message = "IMAGE_VERSION must be a stable MAJOR.MINOR.PATCH version."
  }
}

variable "IMAGE_REPOSITORY" {
  default = "wikibase/wikibase"
}

variable "TAGS" {
  type    = list(string)
  default = ["latest"]
}

# ==============================================================================
# MediaWiki
# ==============================================================================
# Selection, compatibility, and version-impact policy: ./UPDATING.md

variable "MEDIAWIKI" {
  default = {
    # To select a new MediaWiki release line, change only this ref, then run wbs-dev update wikibase.
    # The updater reads the version from that branch's source and pins its commit.
    ref           = "refs/heads/REL1_46"
    repo          = "https://github.com/wikimedia/mediawiki.git"
    commit        = "5b13bf6feef30a6876a5dfcd4219e569142b4088"
    version       = "1.46.2"
    release_notes = "https://phabricator.wikimedia.org/source/mediawiki/browse/{branch}/RELEASE-NOTES-{line}"
  }
}

# ==============================================================================
# Base images
# ==============================================================================

variable "COMPOSER_IMAGE" {
  default = {
    image    = "docker-registry.wikimedia.org/releng/composer-php83"
    tag      = "8.3.23-s5"
    platform = "linux/amd64"
    source   = "https://docker-registry.wikimedia.org/releng/composer-php83/tags/"
  }
}

# Update only patch versions for security releases.
# Choose the latest LTS version for major releases.
variable "PHP_IMAGE" {
  default = {
    image  = "php"
    tag    = "8.3.37-apache-bookworm"
    source = "https://hub.docker.com/_/php"
    info   = "https://www.php.net/supported-versions.php"
  }
}

function "image_tags" {
  params = [tag]
  result = [for repository in split(",", IMAGE_REPOSITORY) : "${repository}:${tag}"]
}

target "wikibase-base" {
  target = "wikibase-suite"

  args = {
    WIKIBASE_IMAGE_VERSION = IMAGE_VERSION
    MEDIAWIKI_REPO         = MEDIAWIKI.repo
    MEDIAWIKI_COMMIT       = MEDIAWIKI.commit
    COMPOSER_IMAGE_URL     = "${COMPOSER_IMAGE.image}:${COMPOSER_IMAGE.tag}"
    COMPOSER_IMAGE_PLATFORM = COMPOSER_IMAGE.platform
    PHP_IMAGE_URL          = "${PHP_IMAGE.image}:${PHP_IMAGE.tag}"
  }

  labels = {
    "org.opencontainers.image.title"       = IMAGE_NAME
    "org.opencontainers.image.description" = "Wikibase Suite: a production-ready Wikibase stack"
    "org.opencontainers.image.version"     = IMAGE_VERSION
    "org.opencontainers.image.source"      = "https://github.com/wmde/wikibase-suite"
    "org.opencontainers.image.licenses"    = "GPL-2.0-or-later"
  }
}

# A neutral Wikibase runtime for externally owned configuration. It is an
# implementation target for development and derivative images, not a release
# target: callers must supply their own MW_CONFIG_FILE and configuration.
target "wikibase-core-base" {
  inherits = ["wikibase-base"]
  target   = "wikibase"

  labels = {
    "org.opencontainers.image.title"       = "Wikibase core image"
    "org.opencontainers.image.description" = "Wikibase runtime for externally managed configuration"
    "org.opencontainers.image.version"     = IMAGE_VERSION
    "org.opencontainers.image.source"      = "https://github.com/wmde/wikibase-suite"
    "org.opencontainers.image.licenses"    = "GPL-2.0-or-later"
  }
}

target "wikibase-core" {
  inherits = ["wikibase-core-base"]
  tags     = ["wikibase/wikibase-core:latest"]
}

target "wikibase" {
  inherits = ["wikibase-base"]
  tags     = image_tags(TAGS[0])
  output   = [{ type = "docker" }]
}

target "wikibase-release" {
  inherits = ["wikibase-base"]
  tags = distinct(flatten([
    image_tags(IMAGE_VERSION),
    image_tags(split(".", IMAGE_VERSION)[0]),
    image_tags(join(".", slice(split(".", IMAGE_VERSION), 0, 2))),
    image_tags("mw${MEDIAWIKI.version}")
  ]))
}

# Local proof-of-concept Cloud derivative. It intentionally has separate tags
# and is not part of the default group or release targets.
target "wikibase-cloud-base" {
  inherits = ["wikibase-base"]
  target   = "wikibase-cloud"

  labels = {
    "org.opencontainers.image.title"       = "Wikibase Cloud image proof of concept"
    "org.opencontainers.image.description" = "Wikibase image with Cloud-specific runtime integration"
    "org.opencontainers.image.version"     = IMAGE_VERSION
    "org.opencontainers.image.source"      = "https://github.com/wmde/wikibase-suite"
    "org.opencontainers.image.licenses"    = "GPL-2.0-or-later"
  }
}

target "wikibase-cloud" {
  inherits = ["wikibase-cloud-base"]
  tags     = ["wikibase/wikibase-cloud:latest"]
  output   = [{ type = "docker" }]
}

# Match the upstream source and PHP inputs of Cloud's sha-a3ce3a6 image.
target "wikibase-cloud-143" {
  target = "wikibase-cloud-143"
  contexts = {
    cloud-143-dist = "https://github.com/wbstack/mediawiki.git#a3ce3a6a154e1733abf40be6b55452605e3de9c6:dist"
  }
  args = {
    # Docker parses the Composer stage's FROM even though this target skips it.
    COMPOSER_IMAGE_URL = "${COMPOSER_IMAGE.image}:${COMPOSER_IMAGE.tag}"
    PHP_IMAGE_URL      = "php:8.3.37-apache@sha256:28e8ffe3a7265b554113c252d42f1367edcc7f2d4d925f87c31b8529e1e58fcd"
    APCU_VERSION       = "5.1.27"
    PHP_REDIS_VERSION  = "5.3.4"
  }
  labels = {
    "org.opencontainers.image.title"    = "Wikibase Cloud 1.43 compatibility POC"
    "org.opencontainers.image.source"   = "https://github.com/wmde/wikibase-suite"
    "org.opencontainers.image.version" = "1.43.13"
  }
  tags   = ["wikibase/wikibase-cloud:mw1.43.13-poc"]
  output = [{ type = "docker" }]
}

group "default" {
  targets = ["wikibase"]
}
