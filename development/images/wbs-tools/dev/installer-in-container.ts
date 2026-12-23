import { createRepositoryContext } from '../../../lib/context.js';
import { runInstallerDevWeb } from './prepare-web-installer.js';

const args = process.argv.slice( 2 );
const mockIndex = args.indexOf( '--mock' );
let mock: 'success' | 'failure' | undefined;
if ( mockIndex >= 0 ) {
	const outcome = args[ mockIndex + 1 ];
	if ( outcome === 'success' || outcome === 'failure' ) {
		mock = outcome;
		args.splice( mockIndex, 2 );
	} else if ( outcome === undefined || outcome.startsWith( '-' ) ) {
		mock = 'success';
		args.splice( mockIndex, 1 );
	} else {
		throw new Error( '--mock accepts success or failure.' );
	}
}

const context = createRepositoryContext();
await runInstallerDevWeb( { ...context, hostRepositoryRoot: process.env.WBS_DIR || context.hostRepositoryRoot }, { mock, args } );
