import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';
import { captureProcess } from './command-runner.js';
import { repositoryRoot } from './compose.js';

const DEFAULT_REPOSITORY = 'https://github.com/wmde/wikibase-suite.git';

export type UpdateCheck = {
	/** Installed WBS version, for example 8.0.1. */
	installed: string;
	/** Newest release in the installed major series (minor or patch update), if newer. */
	nextMinor?: string;
	/** Newest release in the next major series, if one exists. */
	nextMajor?: string;
};

type Version = [ major: number, minor: number, patch: number ];

function parse( version: string ): Version | undefined {
	const match = /^(\d+)\.(\d+)\.(\d+)$/u.exec( version.trim() );
	return match ? [ Number( match[ 1 ] ), Number( match[ 2 ] ), Number( match[ 3 ] ) ] : undefined;
}

function compare( a: Version, b: Version ): number {
	return a[ 0 ] - b[ 0 ] || a[ 1 ] - b[ 1 ] || a[ 2 ] - b[ 2 ];
}

/**
 * Reads the installed WBS version and looks up the newest stable wbs@X.Y.Z
 * release tags to find the available updates. Throws if the version or the
 * releases cannot be read, so a failed check is never mistaken for "up to date".
 */
export async function checkForUpdates(): Promise<UpdateCheck> {
	const versionFile = join( repositoryRoot, '.wbs/version' );
	const installed = existsSync( versionFile ) ?
		parseEnv( readFileSync( versionFile, 'utf8' ) ).WBS_VERSION?.trim() :
		undefined;

	const current = installed ? parse( installed ) : undefined;
	if ( !installed || !current ) {
		throw new Error( `Could not read an installed Wikibase Suite version from ${ versionFile }.` );
	}

	const origin = await captureProcess( 'git', [ '-C', repositoryRoot, 'remote', 'get-url', 'origin' ] );
	const repository = origin.exitCode === 0 && origin.stdout.trim() ? origin.stdout.trim() : DEFAULT_REPOSITORY;
	const remote = await captureProcess( 'git', [ 'ls-remote', '--tags', '--refs', repository, 'refs/tags/wbs@*' ] );
	if ( remote.exitCode !== 0 ) {
		throw new Error( `Could not list Wikibase Suite releases from ${ repository }: ${ remote.stderr.trim() }` );
	}

	const releases: Array<{ version: string; parts: Version }> = [];
	for ( const line of remote.stdout.split( '\n' ) ) {
		const tag = line.split( '\t' )[ 1 ] ?? '';
		
		if ( !tag.startsWith( 'refs/tags/wbs@' ) ) {
			continue;
		}
		
		const version = tag.replace( 'refs/tags/wbs@', '' );
		const parts = parse( version );
		if ( parts ) {
			releases.push( { version, parts } );
		}
	}

	releases.sort( ( a, b ) => compare( b.parts, a.parts ) );
	
	if ( releases.length === 0 ) {
		throw new Error( `No stable Wikibase Suite release was found in ${ repository }.` );
	}

	const nextMinor = releases.find( ( r ) => r.parts[ 0 ] === current[ 0 ] && compare( r.parts, current ) > 0 );
	const nextMajor = releases.find( ( r ) => r.parts[ 0 ] === current[ 0 ] + 1 );
	return {
		installed,
		...( nextMinor ? { nextMinor: nextMinor.version } : {} ),
		...( nextMajor ? { nextMajor: nextMajor.version } : {} )
	};
}