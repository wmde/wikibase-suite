import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { composeOverride, runtimeImageNames, suiteImageServices } from './compose-image-overrides.js';
import { composeConfiguration } from './compose.js';

export async function applyPreviewImages( root: string, tag: string ): Promise<void> {
	if ( !/^(?:pr-[1-9][0-9]*|branch-main|branch-release-wbs-[1-9][0-9]*)$/u.test( tag ) ) {
		throw new Error( 'Invalid preview image tag.' );
	}
	const overridePath = join( root, 'docker-compose.override.yml' );
	if ( existsSync( overridePath ) ) {
		throw new Error( `${ overridePath } already exists; refusing to replace it.` );
	}
	const registry = 'ghcr.io/wmde/wikibase';
	const services = suiteImageServices( await composeConfiguration( root ) );
	const images = Object.fromEntries( runtimeImageNames( services ).map( name => [
		name, `${ registry }/${ name }:${ tag }`
	] ) );
	writeFileSync( overridePath, composeOverride( services, images ), { mode: 0o644 } );
	mkdirSync( join( root, '.wbs' ), { recursive: true } );
	writeFileSync( join( root, '.wbs/install.env' ), `WBS_TOOLS_IMAGE=${ registry }/wbs-tools:${ tag }\n`, { mode: 0o600 } );
}
