import { join } from 'node:path';
import { composeConfiguration } from '../../images/wbs-tools/lib/compose.js';
import { composeOverride, suiteImageServices } from '../../images/wbs-tools/lib/compose-image-overrides.js';
import { buildAllImages } from '../build/images.js';
import type { RepositoryContext } from '../../lib/context.js';
import {
	type CommandRunner,
	ProcessCommandRunner
} from '../../lib/process.js';

export interface InstallerDevWebDependencies {
	buildLocalImages: () => Promise<void>;
	commandRunner: CommandRunner;
	readComposeConfiguration: typeof composeConfiguration;
}

export interface InstallerDevWebOptions {
	mock?: 'success' | 'failure';
}

function defaultDependencies(
	context: RepositoryContext
): InstallerDevWebDependencies {
	return {
		buildLocalImages: async () => await buildAllImages( context ),
		commandRunner: new ProcessCommandRunner(),
		readComposeConfiguration: composeConfiguration
	};
}

export async function runInstallerDevWeb(
	context: RepositoryContext,
	options: InstallerDevWebOptions = {},
	dependencies = defaultDependencies( context )
): Promise<void> {
	const root = context.hostRepositoryRoot;
	let imageOverride: string | undefined;
	if ( !options.mock ) {
		const services = suiteImageServices( await dependencies.readComposeConfiguration( root ) );
		imageOverride = composeOverride( services, 'wikibase', 'latest', { pullPolicy: 'never' } );
		await dependencies.buildLocalImages();
	}

	const imageRegistry = process.env.WBS_TEST_IMAGE_REGISTRY ?? 'wikibase';
	const imageTag = process.env.WBS_TEST_IMAGE_TAG ?? 'latest';
	const stateRoot = join( root, '.wbs' );
	const logsRoot = join( stateRoot, 'logs' );
	await dependencies.commandRunner.run(
		'pnpm',
		[ '--filter', 'wbs-tools', 'exec', 'tsx', 'wbs.ts', 'install', '--web', '--local' ],
		{
			cwd: context.developmentRoot,
			output: 'inherit',
			env: {
				...process.env,
				DEBUG: 'false',
				ENV_FILE_PATH: join( root, '.env' ),
				INSTALLER_DEV: 'true',
				INSTALLER_DEV_MOCK: options.mock ? 'true' : 'false',
				INSTALLER_DEV_MOCK_OUTCOME: options.mock ?? 'success',
				CONFIGURE_ONLY: 'false',
				LAUNCH_TRIGGER_PATH: join( stateRoot, 'installer-dev-launch-ready' ),
				LOCALHOST: 'true',
				WBS_LOG_PATH: join( logsRoot, 'installer-dev.log' ),
				INSTALLATION_LOG_PATH: join( logsRoot, 'installer-dev-installation.log' ),
				WBS_DIR: root,
				WBS_DEVELOPMENT_ROOT: context.developmentRoot,
				WBS_INSTALLER_CONTAINER_NAME: 'wbs-dev-installer-web',
				WBS_INSTALLER_WORKER_CONTAINER_NAME: 'wbs-dev-installer-worker',
				WBS_INSTALL_IMAGE_OVERRIDE: imageOverride,
				WBS_STATE_DIR: stateRoot,
				WBS_TOOLS_IMAGE: `${ imageRegistry }/wbs-tools:${ imageTag }`
			}
		}
	);
}
