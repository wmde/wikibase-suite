import { describe, it } from 'mocha';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
	chmodSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { readWbsVersionManifest } from '../../lib/wbs-version.js';

describe('WBS installation image selection', () => {
	it('does not announce Docker when it is already installed', () => {
		const fixture = mkdtempSync(join(tmpdir(), 'wbs-docker-preflight-'));
		const fakeDocker = join(fixture, 'docker');
		writeFileSync(
			fakeDocker,
			`#!/bin/sh
case "$*" in
  "--version") echo "Docker version 28.0.0" ;;
  "compose version") echo "Docker Compose version v2.30.0" ;;
esac
exit 0
`
		);
		chmodSync(fakeDocker, 0o755);

		try {
			const result = spawnSync(
				'bash',
				[
					'-c',
					'source "$1"; SCRIPTS_DIR="$(dirname "$1")/scripts"; ' +
						'WBS_SKIP_DEPENDENCY_INSTALLS=false; ' +
						'DEBUG=false; prepare_install_runtime',
					'bash',
					resolve('../wbs')
				],
				{
					encoding: 'utf8',
					env: {
						...process.env,
						PATH: `${fixture}:${process.env.PATH}`,
						WBS_LOG_PATH: join(fixture, 'wbs.log')
					}
				}
			);
			assert.equal(result.status, 0, result.stderr);
			assert.doesNotMatch(result.stdout, /Docker installed/u);
		} finally {
			rmSync(fixture, { recursive: true, force: true });
		}
	});

	it('keeps the WBS release and bootstrap on its exact tools image', () => {
		const expectedImage = readWbsVersionManifest(
			readFileSync(resolve('../.wbs/version'), 'utf8')
		).toolsImage;
		assert.match(expectedImage, /:\d+\.\d+\.\d+$/u);
		const versionsScript = resolve('../scripts/_versions.sh');
		const selectedImage = execFileSync(
			'bash',
			[
				'-c',
				'source "$1"; printf "%s" "$WBS_TOOLS_IMAGE"',
				'bash',
				versionsScript
			],
			{
				encoding: 'utf8',
				env: {
					...process.env,
					WBS_DIR: resolve('..'),
					WBS_TOOLS_IMAGE: ''
				}
			}
		);

		assert.equal(selectedImage, expectedImage);
		assert.ok(
			readFileSync(resolve('../install'), 'utf8').includes(
				`WBS_TOOLS_IMAGE="\${WBS_TOOLS_IMAGE:-${expectedImage}}"`
			)
		);
	});

	it('runs lifecycle commands with an explicitly selected local tools image', () => {
		const fixture = mkdtempSync(join(tmpdir(), 'wbs-local-tools-image-'));
		const dockerLog = join(fixture, 'docker.log');
		const fakeDocker = join(fixture, 'docker');
		writeFileSync(
			fakeDocker,
			`#!/bin/sh
printf '%s\\n' "$*" >> "$FAKE_DOCKER_LOG"
exit 0
`
		);
		chmodSync(fakeDocker, 0o755);

		try {
			const result = spawnSync(resolve('../wbs'), ['status'], {
				encoding: 'utf8',
				env: {
					...process.env,
					FAKE_DOCKER_LOG: dockerLog,
					PATH: `${fixture}:${process.env.PATH}`,
					WBS_DIR: fixture,
					WBS_TOOLS_IMAGE: 'wikibase/wbs-tools:latest',
					WBS_TOOLS_SKIP_PULL: 'true'
				}
			});
			assert.equal(result.status, 0, result.stderr);
			assert.doesNotMatch(result.stdout, /Docker installed/u);
			const commands = readFileSync(dockerLog, 'utf8');
			assert.match(commands, /image inspect wikibase\/wbs-tools:latest/u);
			assert.match(commands, /wikibase\/wbs-tools:latest node \/app\/dist\/wbs\.js status/u);
			assert.doesNotMatch(
				commands,
				/^(?:info|pull|--version|compose version)/mu
			);
		} finally {
			rmSync(fixture, { recursive: true, force: true });
		}
	});

	it('selects source mode by flag or environment and forwards the command', () => {
		const fixture = mkdtempSync(join(tmpdir(), 'wbs-tools-source-'));
		try {
			const launcher = join(fixture, 'wbs');
			writeFileSync(launcher, readFileSync(resolve('../wbs')), { mode: 0o755 });
			mkdirSync(join(fixture, 'scripts'));
			mkdirSync(join(fixture, 'development/images/wbs-tools/dev'), { recursive: true });
			writeFileSync(
				join(fixture, 'development/images/wbs-tools/dev/launch-on-host.sh'),
				'#!/bin/sh\nprintf "%s\\n" "$@"\nexit 23\n',
				{ mode: 0o755 }
			);
			for (const [mode, prefix] of [['false', ['--dev']], ['true', []]] as const) {
				const result = spawnSync(launcher, [...prefix, 'up', '--update'], {
					encoding: 'utf8',
					env: {
						...process.env,
						SCRIPTS_DIR: '',
						WBS_DIR: '',
						WBS_TOOLS_DEV: mode
					}
				});
				assert.equal(result.status, 23, result.stderr);
				assert.equal(result.stdout, 'up\n--update\n');
				assert.equal(result.stderr, 'WBS Tools development mode: running from this checkout.\n');
			}
		} finally {
			rmSync(fixture, { recursive: true, force: true });
		}
	});

	it('uses its own checkout and pulls a missing tools image when invoked through a PATH symlink', () => {
		const fixture = mkdtempSync(join(tmpdir(), 'wbs-tools-runtime-'));
		const dockerLog = join(fixture, 'docker.log');
		const imageReady = join(fixture, 'image-ready');
		const fakeDocker = join(fixture, 'docker');
		writeFileSync(
			fakeDocker,
			`#!/bin/sh
printf '%s\\n' "$*" >> "$FAKE_DOCKER_LOG"
if [ "$1 $2" = "image inspect" ]; then
  test -f "$FAKE_IMAGE_READY"
elif [ "$1" = "pull" ]; then
  touch "$FAKE_IMAGE_READY"
fi
`
		);
		chmodSync(fakeDocker, 0o755);

		try {
			symlinkSync(resolve('../wbs'), join(fixture, 'wbs'));
			const result = spawnSync(
				'wbs',
				['status'],
				{
					cwd: fixture,
					encoding: 'utf8',
					env: {
						...process.env,
						FAKE_DOCKER_LOG: dockerLog,
						FAKE_IMAGE_READY: imageReady,
						PATH: `${fixture}:${process.env.PATH}`,
						WBS_DIR: '',
						WBS_LOG_PATH: join(fixture, 'wbs.log'),
						WBS_TOOLS_IMAGE: 'example/wbs-tools:9'
					}
				}
			);
			assert.equal(result.status, 0, result.stderr);
			const commands = readFileSync(dockerLog, 'utf8');
			assert.ok(commands.includes(`-w ${resolve('..')} `));
			assert.match(commands, /^image inspect example\/wbs-tools:9$/mu);
			assert.match(commands, /^pull example\/wbs-tools:9$/mu);
			assert.match(
				commands,
				/^run .*example\/wbs-tools:9 node \/app\/dist\/wbs\.js status$/mu
			);
		} finally {
			rmSync(fixture, { recursive: true, force: true });
		}
	});

	it('fails clearly when a missing tools image cannot be pulled', () => {
		const fixture = mkdtempSync(join(tmpdir(), 'wbs-tools-runtime-failure-'));
		const fakeDocker = join(fixture, 'docker');
		writeFileSync(
			fakeDocker,
			`#!/bin/sh
if [ "$1 $2" = "image inspect" ] || [ "$1" = "pull" ]; then
  exit 1
fi
`
		);
		chmodSync(fakeDocker, 0o755);

		try {
			const logPath = join(fixture, 'wbs.log');
			const result = spawnSync(
				resolve('../wbs'),
				['status'],
				{
					encoding: 'utf8',
					env: {
						...process.env,
						PATH: `${fixture}:${process.env.PATH}`,
						WBS_DIR: fixture,
						WBS_LOG_PATH: logPath,
						WBS_TOOLS_IMAGE: 'example/wbs-tools:missing'
					}
				}
			);
			assert.notEqual(result.status, 0);
			assert.match(
				readFileSync(logPath, 'utf8'),
				/Could not pull example\/wbs-tools:missing\. For a source checkout, run wbs-dev install to build and install locally\./u
			);
		} finally {
			rmSync(fixture, { recursive: true, force: true });
		}
	});
});

describe('wbs-dev install', () => {
	it('builds the selected source images before handing off to the shared installer', () => {
		const root = mkdtempSync(join(tmpdir(), 'wbs-dev-install-'));
		const developmentRoot = join(root, 'development');
		try {
			for (const image of ['wikibase', 'wbs-tools', 'unused']) {
				const imageRoot = join(developmentRoot, 'images', image);
				mkdirSync(imageRoot, { recursive: true });
				writeFileSync(join(imageRoot, 'docker-bake.hcl'), '');
			}
			mkdirSync(join(developmentRoot, 'tests'));
			mkdirSync(join(developmentRoot, 'commands/build'), { recursive: true });
			writeFileSync(join(root, 'docker'), `#!/bin/sh
echo '{"services":{"wikibase":{"image":"wikibase/wikibase:8"},"wikibase-jobrunner":{"image":"ghcr.io/wmde/wikibase/wikibase:pr-123"},"mysql":{"image":"mariadb:10.11"}}}'
`, { mode: 0o755 });
			writeFileSync(join(developmentRoot, 'commands/build/image.sh'), `#!/bin/sh
touch "../built-$1"
`, { mode: 0o755 });
			writeFileSync(join(root, 'wbs'), `#!/bin/sh
set -eu
test -f "$WBS_DIR/built-wbs-tools"
test -f "$WBS_DIR/built-wikibase"
test ! -f "$WBS_DIR/built-unused"
test "$WBS_TOOLS_IMAGE" = wikibase/wbs-tools:latest
test "$WBS_TOOLS_SKIP_PULL" = true
printf '%s\n' "$*" "$WBS_INSTALL_IMAGE_OVERRIDE"
`, { mode: 0o755 });
			const install = (...options: string[]) => spawnSync(resolve('node_modules/.bin/tsx'), [
				resolve('wbs-dev.ts'), 'install', ...options
			], {
				cwd: developmentRoot,
				encoding: 'utf8',
				env: { ...process.env, HOST_PWD: root, PATH: `${root}:${process.env.PATH}` }
			});
			const help = install('--help');
			assert.equal(help.status, 0, help.stderr);
			for (const flag of ['--local', '--web', '--debug']) {
				assert.ok(help.stdout.includes(flag));
			}
			const invalid = install('--lokal');
			assert.equal(invalid.status, 1, invalid.stderr);
			assert.match(invalid.stderr, /unknown option '--lokal'/u);
			assert.equal(existsSync(join(root, 'built-wbs-tools')), false);

			const result = install('--debug', '--local', '--web');
			assert.equal(result.status, 0, result.stderr);
			assert.match(result.stdout, /^install --debug --local --web$/mu);
			for (const service of ['wikibase', 'wikibase-jobrunner']) {
				assert.ok(result.stdout.includes(`  ${service}:\n    image: "wikibase/wikibase:latest"\n    pull_policy: "never"`));
			}
			assert.doesNotMatch(result.stdout, /mariadb/u);
			assert.equal(existsSync(join(root, '.wbs/images.override.yml')), false);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});
});

describe('WBS lifecycle command contracts', () => {
	const completeConfiguration = [
		'WIKIBASE_PUBLIC_HOST=wikibase.test',
		'WDQS_PUBLIC_HOST=query.wikibase.test',
		'MW_ADMIN_NAME=Admin',
		'MW_ADMIN_EMAIL=admin@example.test',
		'MW_ADMIN_PASS=test-admin-password',
		'DB_PASS=test-db-password',
		'DB_NAME=my_wiki',
		'DB_USER=sqluser'
	].join('\n');

	function runLifecycle(
		command: string | string[],
		{ configuration = completeConfiguration, imageOverride = false, preview = false, failure = false, state = 'empty' }: {
			configuration?: string | null;
			imageOverride?: boolean;
			preview?: boolean;
			failure?: boolean | 'volume' | 'down';
			state?: 'empty' | 'containers' | 'volumes' | 'unrelated-volume';
		} = {}
	): {
		status: number | null;
		output: string;
		calls: string;
		imageOverrideContents?: string;
		conventionalOverrideExists: boolean;
		previewMetadataExists: boolean;
	} {
		const root = mkdtempSync(join(tmpdir(), 'wbs-lifecycle-'));
		const override = join(root, '.wbs/images.override.yml');
		const conventionalOverride = join(root, 'docker-compose.override.yml');
		const installMetadata = join(root, '.wbs/install.env');
		try {
			if (configuration !== null) {
				writeFileSync(join(root, '.env'), configuration);
			}
			writeFileSync(join(root, 'docker-compose.yml'), 'services: {}\n');
			if (imageOverride || preview) {
				mkdirSync(join(root, '.wbs'));
			}
			if (imageOverride) {
				writeFileSync(override, 'services: {}\n');
				writeFileSync(conventionalOverride, 'services: {}\n');
			}
			if (preview) {
				writeFileSync(installMetadata, 'WBS_PREVIEW_TAG=pr-942\n');
			}
			writeFileSync(
				join(root, 'docker'),
				`#!/bin/sh
printf '%s\\n' "$*" >> "$FAKE_DOCKER_LOG"
if [ "$FAKE_DOCKER_FAILURE" = true ] || [ "$FAKE_DOCKER_FAILURE" = "$1" ]; then
  echo 'Cannot connect to Docker daemon' >&2
  exit 1
fi
case "$*" in
  *' down --volumes')
    if [ "$FAKE_DOCKER_FAILURE" = down ]; then exit 1; fi ;;
  *'ps --services --status running'|*'ps --services --all')
    if [ "$FAKE_DOCKER_STATE" = containers ]; then echo mysql; fi ;;
  *'ps --all') echo 'wikibase exited'; echo 'mysql running' ;;
  *' config --format json') echo '{"services":{"wikibase":{"image":"wikibase/wikibase:8"},"mysql":{"image":"mariadb:10.11"}},"volumes":{"mysql-data":{"name":"wbs-test_mysql-data"}}}' ;;
  'volume ls --quiet')
    case "$FAKE_DOCKER_STATE" in
      volumes) echo wbs-test_mysql-data ;;
      unrelated-volume) echo wbs-test_quickstatements3-data ;;
    esac ;;
esac
`,
				{ mode: 0o755 }
			);
			const log = join(root, 'docker.log');
			writeFileSync(log, '');
			const result = spawnSync(
				process.execPath,
				['--import=tsx', resolve('images/wbs-tools/wbs.ts'), ...[command].flat()],
				{
					encoding: 'utf8',
					input: '\n'.repeat(10),
					env: {
						...process.env,
						PATH: `${root}:${process.env.PATH}`,
						WBS_DIR: root,
						ENV_FILE_PATH: join(root, '.env'),
						WBS_LOG_PATH: join(root, 'wbs.log'),
						FAKE_DOCKER_LOG: log,
						FAKE_DOCKER_FAILURE: String(failure),
						FAKE_DOCKER_STATE: state
					}
				}
			);
			return {
				status: result.status,
				output: result.stdout + result.stderr,
				calls: readFileSync(log, 'utf8'),
				imageOverrideContents: existsSync(override) ? readFileSync(override, 'utf8') : undefined,
				conventionalOverrideExists: existsSync(conventionalOverride),
				previewMetadataExists: existsSync(installMetadata)
			};
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	}

	it('reconciles a partially running stack instead of returning early', () => {
		const result = runLifecycle('up', { state: 'containers' });
		assert.equal(result.status, 0, result.output);
		assert.match(result.calls, /up --detach --wait/u);
		assert.doesNotMatch(result.output, /already running/u);
	});

	it('removes existing containers through Compose down even when configuration is absent', () => {
		const result = runLifecycle('down', { configuration: null, state: 'containers' });
		assert.equal(result.status, 0, result.output);
		assert.match(result.calls, / down$/mu);
	});

	it('reuses the installed image selection and gives the user override precedence', () => {
		for (const command of ['up', 'down']) {
			const result = runLifecycle(command, { imageOverride: true });
			assert.equal(result.status, 0, result.output);
			assert.match(result.calls, /\.wbs\/images\.override\.yml --file .*\/docker-compose\.override\.yml/u);
			assert.ok(result.imageOverrideContents);
		}
	});

	it('clears the installed image override only after a successful data reset', () => {
		for (const failure of [false, 'down'] as const) {
			const result = runLifecycle(['reset', '--force'], { configuration: null, imageOverride: true, preview: true, failure });
			assert.equal(result.status, failure ? 1 : 0, result.output);
			assert.match(result.calls, /\.wbs\/images\.override\.yml --file .*\/docker-compose\.override\.yml down --volumes/u);
			assert.equal(Boolean(result.imageOverrideContents), Boolean(failure));
			assert.equal(result.conventionalOverrideExists, true);
			assert.equal(result.previewMetadataExists, true);
		}
	});

	it('directs a preview without installed images to install and recreates its image selection', () => {
		for (const command of ['up', 'status']) {
			const result = runLifecycle(command, { preview: true });
			assert.equal(result.status, command === 'up' ? 1 : 0, result.output);
			assert.match(result.output, /^Run "wbs install" to select images for this preview\.$/mu);
			assert.doesNotMatch(result.calls, / up --detach/u);
		}
		const result = runLifecycle(['install', '--local'], { preview: true });
		assert.equal(result.status, 0, result.output);
		assert.match(result.imageOverrideContents ?? '', /ghcr\.io\/wmde\/wikibase\/wikibase:pr-942/u);
		assert.doesNotMatch(result.imageOverrideContents ?? '', /mariadb/u);
		assert.match(result.calls, /\.wbs\/images\.override\.yml up --detach --wait/u);
		assert.equal(result.conventionalOverrideExists, false);
	});

	for (const command of ['down', 'reset']) {
		it(`points ${command} to install when configuration and installation data are missing`, () => {
			const result = runLifecycle(command, { configuration: null });
			assert.equal(result.status, 0, result.output);
			assert.equal(result.output.trim(), 'Wikibase Suite does not appear to be installed. Run "wbs install" to install.');
			assert.doesNotMatch(result.calls, / down(?: |$)/mu);
		});
	}

	it('shows stopped services alongside running services', () => {
		const result = runLifecycle('status', { state: 'containers' });
		assert.equal(result.status, 0, result.output);
		assert.match(result.output, /wikibase exited/u);
		assert.match(result.output, /mysql running/u);
	});

	it('reports a stopped installation when containers are gone and volumes remain', () => {
		const result = runLifecycle('status', { state: 'volumes' });
		assert.equal(result.status, 0, result.output);
		assert.match(result.output, /Wikibase Suite is stopped/u);
		assert.doesNotMatch(result.calls, /ps --all/u);
	});

	it('ignores volumes the current Compose configuration does not use', () => {
		const result = runLifecycle('status', { configuration: null, state: 'unrelated-volume' });
		assert.equal(result.status, 0, result.output);
		assert.match(result.output, /Run "wbs install" to install/u);
	});

	it('points a configured checkout with no instance to up', () => {
		const result = runLifecycle('status');
		assert.equal(result.status, 0, result.output);
		assert.match(result.output, /Wikibase Suite is configured\. Run "wbs up" to start\./u);
	});

	for (const command of ['status', 'up']) {
		it(`points ${command} to install when configuration and installation data are missing`, () => {
			const result = runLifecycle(command, { configuration: null });
			assert.equal(result.status, command === 'status' ? 0 : 1, result.output);
			assert.match(result.output, /^Wikibase Suite does not appear to be installed\. Run "wbs install" to install\.$/mu);
			assert.doesNotMatch(result.output, /The configuration is missing/u);
			assert.doesNotMatch(result.calls, /up --detach/u);
		});

		it(`points ${command} to configuration recovery when volumes remain`, () => {
			const result = runLifecycle(command, { configuration: null, state: 'volumes' });
			assert.equal(result.status, command === 'status' ? 0 : 1, result.output);
			assert.match(result.output, /^Restore or complete the existing Wikibase Suite configuration before starting\.$/mu);
			assert.doesNotMatch(result.output, /wbs install/u);
			assert.doesNotMatch(result.calls, /up --detach/u);
		});
	}

	it('lists missing settings when a configuration file exists', () => {
		const configuration = completeConfiguration.replace('DB_USER=sqluser', 'DB_USER=');
		const result = runLifecycle('up', { configuration });
		assert.equal(result.status, 1, result.output);
		assert.match(result.output, /The configuration is missing DB_USER\./u);
		assert.doesNotMatch(result.calls, /up --detach/u);
	});

	for (const command of ['up', 'down', 'status']) {
		it(`fails visibly when Docker fails during ${command}`, () => {
			const result = runLifecycle(command, { failure: true });
			assert.notEqual(result.status, 0);
			assert.match(result.output, /Cannot connect to Docker daemon/u);
			assert.doesNotMatch(result.output, /not currently running/u);
		});
	}

	for (const [failure, resource] of [[true, 'services'], ['volume', 'volumes']] as const) {
		it(`stops reset when Docker cannot inspect the ${resource}`, () => {
			const result = runLifecycle('reset', { failure });
			assert.notEqual(result.status, 0);
			assert.ok(result.output.includes(`Could not inspect Wikibase Suite ${resource}: Cannot connect to Docker daemon`));
			assert.doesNotMatch(result.calls, /down --volumes/u);
		});
	}
});
