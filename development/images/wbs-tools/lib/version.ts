import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';

const repositoryRoot = process.env.WBS_DIR || '/app/wbs';

function readEnvFile( path: string ): Record<string, string> {
	return existsSync( path ) ? parseEnv( readFileSync( path, 'utf8' ) ) : {};
}

function git( args: string[] ): string {
	try {
		return execFileSync( 'git', [ '-C', repositoryRoot, ...args ], {
			encoding: 'utf8',
			stdio: [ 'ignore', 'pipe', 'ignore' ]
		} ).trim();
	} catch {
		return '';
	}
}

function suiteVersion(): string {
	const release = readEnvFile( join( repositoryRoot, '.wbs/version' ) ).WBS_VERSION || 'unknown';
	const commit = git( [ 'rev-parse', 'HEAD' ] );
	const modified = Boolean( git( [ 'status', '--porcelain' ] ) );
	const releaseTag = `wbs@${ release }`;
	const isRelease = git( [ 'tag', '--points-at', 'HEAD' ] )
		.split( '\n' )
		.includes( releaseTag );
	if ( !commit || ( isRelease && !modified ) ) {
		return release;
	}
	return `${ release } (${ commit.slice( 0, 12 ) }${ modified ? ', modified' : '' })`;
}

export function versionText(): string {
	const releaseManifest = readEnvFile( join( repositoryRoot, '.wbs/version' ) );
	const toolsVersion = process.env.WBS_TOOLS_VERSION || 'unknown';
	const toolsImage = process.env.WBS_TOOLS_IMAGE || '';
	const toolsQualifier = toolsImage && toolsImage !== releaseManifest.WBS_TOOLS_IMAGE ?
		` (${ toolsImage })` : '';
	return [
		`Wikibase Suite: ${ suiteVersion() }`,
		`WBS Tools:      ${ toolsVersion }${ toolsQualifier }`
	].join( '\n' );
}
