import { Option, type Command } from 'commander';
import { up } from '../lib/compose.js';

export function registerUpCommand( program: Command ): void {
	program.command( 'up' )
		.description( 'Start the configured Wikibase Suite.' )
		.addOption( new Option( '--update', 'Pull selected images before starting.' ) )
		.addOption( new Option( '--build', 'Build and select images from this checkout.' ) )
		.action( up );
}
