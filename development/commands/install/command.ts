import type { Command } from 'commander';
import { join } from 'node:path';
import { addConfigureOptions } from '../../images/wbs-tools/commands/configure.js';
import { composeConfiguration } from '../../images/wbs-tools/lib/compose.js';
import { composeOverride, suiteImageServices } from '../../images/wbs-tools/lib/compose-image-overrides.js';
import type { RepositoryContext } from '../../lib/context.js';
import { ProcessCommandRunner } from '../../lib/process.js';
import { discoverImageNames } from '../../lib/projects.js';
import { buildImages } from '../build/images.js';

export function registerInstallCommand( program: Command, context: RepositoryContext ): void {
	addConfigureOptions( program.command( 'install' )
		.description( 'Build images from this checkout and run the WBS installer.' ) )
		.action( async () => {
			// Positional options keep the original subcommand arguments on the parent.
			const args = [ 'install', ...program.args.slice( 1 ) ];
			const root = context.hostRepositoryRoot;
			const projects = new Set( discoverImageNames( context ) );
			const services = suiteImageServices( await composeConfiguration( root ), [
				'wikibase/', 'ghcr.io/wmde/wikibase/'
			] ).filter( service => projects.has( service.imageName ) );
			const images = new Set( [ 'wbs-tools', ...services.map( service => service.imageName ) ] );
			const override = composeOverride( services, 'wikibase', 'latest', { pullPolicy: 'never' } );
			await buildImages( [ ...images ], [], context );

			await new ProcessCommandRunner().run( join( context.repositoryRoot, 'scripts/run-wbs-tools.sh' ), args, {
				cwd: root,
				output: 'inherit',
				env: {
					...process.env,
					WBS_DIR: root,
					WBS_TOOLS_IMAGE: 'wikibase/wbs-tools:latest',
					WBS_TOOLS_SKIP_PULL: 'true',
					WBS_SKIP_DEPENDENCY_INSTALLS: 'true',
					WBS_INSTALL_IMAGE_OVERRIDE: override
				}
			} );
		} );
}
