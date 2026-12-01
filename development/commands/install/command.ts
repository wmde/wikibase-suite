import { Option, type Command } from 'commander';
import { join } from 'node:path';
import { composeConfiguration } from '../../images/wbs-tools/lib/compose.js';
import { composeOverride, suiteImageServices } from '../../images/wbs-tools/lib/compose-image-overrides.js';
import type { RepositoryContext } from '../../lib/context.js';
import { ProcessCommandRunner } from '../../lib/process.js';
import { discoverImageNames } from '../../lib/projects.js';
import { buildImages } from '../build/images.js';

export function registerInstallCommand( program: Command, context: RepositoryContext ): void {
	program.command( 'install' )
		.description( 'Build images from this checkout and run the WBS installer.' )
		.addOption( new Option( '--local', 'Use local hostnames without public DNS validation.' ) )
		.addOption( new Option( '--web', 'Use the browser configurator.' ) )
		.addOption( new Option( '--debug', 'Show verbose diagnostic output.' ) )
		.action( async ( options: { local?: boolean; web?: boolean; debug?: boolean } ) => {
			const root = context.hostRepositoryRoot;
			const projects = new Set( discoverImageNames( context ) );
			const services = suiteImageServices( await composeConfiguration( root ), [
				'wikibase/', 'ghcr.io/wmde/wikibase/'
			] ).filter( service => projects.has( service.imageName ) );
			const images = new Set( [ 'wbs-tools', ...services.map( service => service.imageName ) ] );
			const override = composeOverride( services, 'wikibase', 'latest', { pullPolicy: 'never' } );
			await buildImages( [ ...images ], [], context );

			const args = [ 'install' ];
			if ( options.local ) args.push( '--local' );
			if ( options.web ) args.push( '--web' );
			if ( options.debug ) args.push( '--debug' );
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
