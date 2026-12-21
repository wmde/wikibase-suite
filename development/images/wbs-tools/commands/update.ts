import type { Command } from 'commander';
import { update } from '../lib/compose.js';

export function registerUpdateCommand( program: Command ): void {
    program.command( 'update' )
        .description( 'Update wikibase.' )
        .action( update );
}
