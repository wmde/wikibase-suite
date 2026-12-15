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
    ref           = "refs/heads/REL1_43"
    repo          = "https://github.com/wikimedia/mediawiki.git"
    commit        = "37ac383217fe68d35638150362e70f6b510086d4"
    version       = "1.43.13"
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
    tag    = "8.3.37-apache@sha256:28e8ffe3a7265b554113c252d42f1367edcc7f2d4d925f87c31b8529e1e58fcd"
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
    APCU_VERSION           = "5.1.27"
    PHP_REDIS_VERSION      = "5.3.4"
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

# Only Cloud's product-owned settings and entrypoint shim script come from WBStack.
# Choose a commit from the designated Cloud source branch for a reproducible build.
variable "CLOUD_SOURCE" {
  default = {
    repo   = "https://github.com/wbstack/mediawiki.git"
    commit = "a3ce3a6a154e1733abf40be6b55452605e3de9c6"
  }
}

# Bake solves the linked base as a separate target, so select its platforms
# together with the Cloud image's platforms.
variable "CLOUD_PLATFORMS" {
  type    = list(string)
  default = []
}

# Set Cloud's application layout when packaging the shared build.
target "wikibase-cloud-base" {
  inherits  = ["wikibase-base"]
  target    = "wikibase-application"
  platforms = CLOUD_PLATFORMS
  args = {
    WIKIBASE_APP_PATH  = "/var/www/html/w"
    WIKIBASE_APP_OWNER = "www-data:www-data"
  }
}

target "wikibase-cloud" {
  context   = "../wikibase-cloud"
  platforms = CLOUD_PLATFORMS
  contexts = {
    wikibase-application = "target:wikibase-cloud-base"
    cloud-source         = "${CLOUD_SOURCE.repo}#${CLOUD_SOURCE.commit}"
  }
  labels = {
    "org.opencontainers.image.title"       = "Wikibase Cloud compatibility POC"
    "org.opencontainers.image.description" = "Suite-built Wikibase with Cloud configuration"
    "org.opencontainers.image.version"     = MEDIAWIKI.version
    "org.opencontainers.image.source"      = "https://github.com/wmde/wikibase-suite"
    "org.opencontainers.image.licenses"    = "GPL-2.0-or-later"
  }
  tags   = ["wikibase/wikibase-cloud:mw${MEDIAWIKI.version}-poc"]
  output = [{ type = "docker" }]
}

group "default" {
  targets = ["wikibase"]
}
