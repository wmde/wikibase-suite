import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildImages } from '../../../commands/build/images.js';
import type { RepositoryContext } from '../../../lib/context.js';
import { discoverImageNames } from '../../../lib/projects.js';
import {
	type CommandRunner,
	ProcessCommandRunner
} from '../../../lib/process.js';
import { composeConfiguration } from '../lib/compose.js';
import { composeOverride, suiteImageServices } from '../lib/compose-image-overrides.js';

export interface InstallerDevWebDependencies {
	buildLocalImages: ( images: string[] ) => Promise<void>;
	commandRunner: CommandRunner;
	readComposeConfiguration: typeof composeConfiguration;
}

export interface InstallerDevWebOptions {
	mock?: 'success' | 'failure';
	args: string[];
}

function defaultDependencies(
	context: RepositoryContext
): InstallerDevWebDependencies {
	return {
		buildLocalImages: async images => await buildImages( images, [], context ),
		commandRunner: new ProcessCommandRunner(),
		readComposeConfiguration: composeConfiguration
	};
}

export async function runInstallerDevWeb(
	context: RepositoryContext,
	options: InstallerDevWebOptions,
	dependencies = defaultDependencies( context )
): Promise<void> {
	const root = context.hostRepositoryRoot;
	let imageOverride: string | undefined;
	if ( !options.mock ) {
		const projects = new Set( discoverImageNames( context ) );
		const services = suiteImageServices( await dependencies.readComposeConfiguration( root ) )
			.filter( service => projects.has( service.imageName ) );
		imageOverride = composeOverride( services, 'wikibase', 'latest', { pullPolicy: 'never' } );
		const images = new Set( [ 'wbs-tools', ...services.map( service => service.imageName ) ] );
		await dependencies.buildLocalImages( [ ...images ] );
	}

	const imageRegistry = process.env.WBS_TEST_IMAGE_REGISTRY ?? 'wikibase';
	const imageTag = process.env.WBS_TEST_IMAGE_TAG ?? 'latest';
	const mockState = options.mock ? await mkdtemp( join( tmpdir(), 'wbs-installer-mock-' ) ) : undefined;
	const stateRoot = mockState ?? ( process.env.WBS_STATE_DIR || join( root, '.wbs' ) );
	const logsRoot = join( stateRoot, 'logs' );
	const envFile = mockState ? join( mockState, '.env' ) :
		process.env.ENV_FILE_PATH || join( root, '.env' );
	try {
		await dependencies.commandRunner.run(
			'bash',
			[ 'images/wbs-tools/dev/run-in-container.sh', ...options.args ],
			{
				cwd: context.developmentRoot,
				output: 'inherit',
				env: {
					...process.env,
					DEBUG: 'false',
					ENV_FILE_PATH: envFile,
					INSTALLER_DEV: 'true',
					INSTALLER_DEV_MOCK: options.mock ? 'true' : 'false',
					INSTALLER_DEV_MOCK_OUTCOME: options.mock ?? 'success',
					LAUNCH_TRIGGER_PATH: join( stateRoot, 'installer-dev-launch-ready' ),
					WBS_LOG_PATH: join( logsRoot, 'installer-dev.log' ),
					INSTALLATION_LOG_PATH: join( logsRoot, 'installer-dev-installation.log' ),
					WBS_DIR: root,
					WBS_DEVELOPMENT_ROOT: context.developmentRoot,
					WBS_INSTALLER_CONTAINER_NAME: 'wbs-dev-installer-web',
					WBS_INSTALL_IMAGE_OVERRIDE: imageOverride,
					WBS_STATE_DIR: stateRoot,
					WBS_TOOLS_IMAGE: `${ imageRegistry }/wbs-tools:${ imageTag }`
				}
			}
		);
	} finally {
		if ( mockState ) {
			await rm( mockState, { recursive: true, force: true } );
		}
	}
}
