import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';
import { composeOverride, suiteImageServices } from './compose-image-overrides.js';
import type { ComposeConfiguration } from './compose.js';

const previewRegistry = 'ghcr.io/wmde/wikibase';
const previewTagPattern = /^(?:pr-[1-9][0-9]*|branch-main|branch-release-wbs-[1-9][0-9]*)$/u;

export function savePreviewSelection( root: string, tag: string ): void {
	if ( !previewTagPattern.test( tag ) ) {
		throw new Error( 'Invalid preview image tag.' );
	}
	mkdirSync( join( root, '.wbs' ), { recursive: true } );
	writeFileSync( join( root, '.wbs/install.env' ),
		`WBS_PREVIEW_TAG=${ tag }\nWBS_TOOLS_IMAGE=${ previewRegistry }/wbs-tools:${ tag }\n`, { mode: 0o600 } );
}

export function readPreviewTag( root = process.env.WBS_DIR || '/app/wbs' ): string | undefined {
	const path = join( root, '.wbs/install.env' );
	const tag = existsSync( path ) ? parseEnv( readFileSync( path, 'utf8' ) ).WBS_PREVIEW_TAG : undefined;
	if ( tag !== undefined && !previewTagPattern.test( tag ) ) {
		throw new Error( 'Invalid preview image tag in .wbs/install.env.' );
	}
	return tag;
}

export function previewImageOverride( config: ComposeConfiguration, tag: string ): string {
	return composeOverride( suiteImageServices( config ), previewRegistry, tag );
}
