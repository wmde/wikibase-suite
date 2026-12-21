import { describe, it } from 'mocha';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { RepositoryContext } from '../../../lib/context.js';
import type {
	CommandRunner,
	CommandRunOptions
} from '../../../lib/process.js';
import {
	runInstallerDevWeb,
	type InstallerDevWebDependencies
} from './prepare-web-installer.js';

class RecordingRunner implements CommandRunner {
	public calls: {
		command: string;
		args: string[];
		options: CommandRunOptions;
	}[] = [];

	public async run(
		command: string,
		args: string[],
		options: CommandRunOptions
	): Promise<string> {
		this.calls.push( { command, args, options } );
		return '';
	}
}

describe( 'installer-dev web environment', () => {
	it( 'builds local images and launches the real installer flow with live reload', async () => {
		const runner = new RecordingRunner();
		let localBuilds = 0;
		const context: RepositoryContext = {
			developmentRoot: '/container/repo/development',
			hostRepositoryRoot: '/host/repo',
			imagesRoot: resolve( 'images' ),
			repositoryRoot: '/container/repo',
			testRoot: '/container/repo/development/tests'
		};
		const dependencies: InstallerDevWebDependencies = {
			buildLocalImages: async () => {
				localBuilds++;
			},
			commandRunner: runner,
			readComposeConfiguration: async ( root ) => {
				assert.equal( root, '/host/repo' );
				return { services: { wikibase: { image: 'wikibase/wikibase:8' } } };
			}
		};

		await runInstallerDevWeb( context, { args: [ 'install', '--web', '--local', '--debug' ] }, dependencies );

		assert.equal( localBuilds, 1 );
		assert.equal( runner.calls.length, 1 );
		assert.equal( runner.calls[ 0 ].command, 'bash' );
		assert.deepEqual( runner.calls[ 0 ].args, [
			'images/wbs-tools/dev/run-in-container.sh', 'install', '--web', '--local', '--debug'
		] );
		const environment = runner.calls[ 0 ].options.env;
		assert.ok( environment );
		assert.equal(
			environment.WBS_DIR,
			'/host/repo'
		);
		assert.equal(
			environment.WBS_DEVELOPMENT_ROOT,
			'/container/repo/development'
		);
		assert.equal(
			environment.ENV_FILE_PATH,
			'/host/repo/.env'
		);
		assert.equal( environment.INSTALLER_DEV, 'true' );
		assert.equal( environment.INSTALLER_DEV_MOCK, 'false' );
		assert.match( environment.WBS_INSTALL_IMAGE_OVERRIDE ?? '', /wikibase\/wikibase:latest/u );
		assert.match( environment.WBS_INSTALL_IMAGE_OVERRIDE ?? '', /pull_policy: "never"/u );
	} );

	it( 'isolates mock configuration and logs in temporary state', async () => {
		const runner = new RecordingRunner();
		let localBuilds = 0;
		const context: RepositoryContext = {
			developmentRoot: '/container/repo/development',
			hostRepositoryRoot: '/host/repo',
			imagesRoot: '/container/repo/development/images',
			repositoryRoot: '/container/repo',
			testRoot: '/container/repo/development/tests'
		};
		const dependencies: InstallerDevWebDependencies = {
			buildLocalImages: async () => {
				localBuilds++;
			},
			commandRunner: runner,
			readComposeConfiguration: async () => assert.fail( 'Mock mode should not resolve Compose images.' )
		};

		await runInstallerDevWeb( context, { mock: 'failure', args: [ 'install', '--web', '--local' ] }, dependencies );

		assert.equal( localBuilds, 0 );
		assert.equal( runner.calls.length, 1 );
		const environment = runner.calls[ 0 ].options.env;
		assert.ok( environment );
		assert.equal( environment.INSTALLER_DEV_MOCK, 'true' );
		assert.equal( environment.INSTALLER_DEV_MOCK_OUTCOME, 'failure' );
		assert.equal( environment.WBS_INSTALL_IMAGE_OVERRIDE, undefined );
		assert.ok( environment.WBS_STATE_DIR );
		assert.equal( environment.ENV_FILE_PATH, join( environment.WBS_STATE_DIR, '.env' ) );
		assert.equal(
			environment.INSTALLATION_LOG_PATH,
			join( environment.WBS_STATE_DIR, 'logs', 'installer-dev-installation.log' )
		);
		assert.equal( existsSync( environment.WBS_STATE_DIR ), false );
	} );
} );
