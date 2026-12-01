import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { parseEnv, promisify } from 'node:util';
import { applyPreviewImages } from './preview-images.js';

const execFileAsync = promisify( execFile );
const STABLE_REF = /^wbs@(\d+)\.\d+\.\d+$/u;
const COMMIT_SHA = /^[0-9a-f]{40}$/u;

async function latestStableRef( repository: string ): Promise<string> {
	const { stdout } = await execFileAsync( 'git', [
		'ls-remote', '--tags', '--refs', repository, 'refs/tags/wbs@*'
	] );
	const refs = stdout.split( '\n' )
		.map( ( line ) => line.split( '\t' )[ 1 ]?.replace( 'refs/tags/', '' ) )
		.filter( ( ref ): ref is string => STABLE_REF.test( ref ?? '' ) )
		.sort( ( left, right ) => {
			const a = left.slice( 4 ).split( '.' ).map( Number );
			const b = right.slice( 4 ).split( '.' ).map( Number );
			return b[ 0 ] - a[ 0 ] || b[ 1 ] - a[ 1 ] || b[ 2 ] - a[ 2 ];
		} );
	if ( !refs[ 0 ] ) {
		throw new Error( `No stable Wikibase Suite release was found in ${ repository }.` );
	}
	return refs[ 0 ];
}

async function trackBranch( target: string, branch: string ): Promise<void> {
	const git = ( ...args: string[] ) => execFileAsync( 'git', [ '-C', target, ...args ] );
	const ref = `refs/heads/${ branch }`;
	const upstream = `refs/remotes/origin/${ branch }`;
	await git( 'check-ref-format', ref );
	const { stdout: advertised } = await git( 'ls-remote', '--heads', 'origin', ref );
	if ( !advertised.trim() ) {
		return;
	}
	const { stdout: shallow } = await git( 'rev-parse', '--is-shallow-repository' );
	await git( 'fetch', '--quiet', '--no-tags', ...( shallow.trim() === 'true' ? [ '--unshallow' ] : [] ),
		'origin', `${ ref }:${ upstream }` );
	const { stdout: containingRefs } = await git( 'for-each-ref', '--contains', 'HEAD', '--format=%(refname)', upstream );
	if ( containingRefs.trim() !== upstream ) {
		return;
	}
	await git( 'remote', 'set-branches', 'origin', branch );
	await git( 'switch', '--quiet', '--create', branch );
	await git( 'branch', `--set-upstream-to=origin/${ branch }` );
}

export async function prepareRepository( options: {
	target: string;
	repository: string;
	ref?: string;
	sourceBranch?: string;
	previewTag?: string;
} ): Promise<void> {
	if ( existsSync( join( options.target, '.git' ) ) ) {
		console.log( `Wikibase Suite already exists at ${ options.target }.` );
		return;
	}
	const ref = options.ref || await latestStableRef( options.repository );
	const major = STABLE_REF.exec( ref )?.[ 1 ];
	const branch = options.sourceBranch || ( major && `release/wbs-${ major }` );
	if ( options.previewTag && ( !options.sourceBranch || !COMMIT_SHA.test( ref ) ) ) {
		throw new Error( 'Preview installation requires a source branch and commit SHA.' );
	}
	const targetExisted = existsSync( options.target );
	try {
		mkdirSync( dirname( options.target ), { recursive: true } );
		if ( COMMIT_SHA.test( ref ) ) {
			await execFileAsync( 'git', [ 'init', '--quiet', options.target ] );
			await execFileAsync( 'git', [ '-C', options.target, 'remote', 'add', 'origin', options.repository ] );
			await execFileAsync( 'git', [ '-C', options.target, 'fetch', '--quiet', '--depth', '1', 'origin', ref ] );
			await execFileAsync( 'git', [ '-C', options.target, 'checkout', '--quiet', '--detach', 'FETCH_HEAD' ] );
		} else {
			await execFileAsync( 'git', [
				'clone', '--branch', ref, '--single-branch', '--depth', '1',
				options.repository, options.target
			] );
		}
		const { stdout: resolvedShaOutput } = await execFileAsync(
			'git', [ '-C', options.target, 'rev-parse', 'HEAD' ]
		);
		const resolvedSha = resolvedShaOutput.trim();
		if ( COMMIT_SHA.test( ref ) && resolvedSha !== ref ) {
			throw new Error( `Checkout resolved to ${ resolvedSha }, expected ${ ref }.` );
		}
		if ( branch ) {
			try {
				await trackBranch( options.target, branch );
			} catch ( error ) {
				console.warn( `Could not set up tracking for origin/${ branch }.`, error );
			}
		}
		if ( options.previewTag ) {
			await applyPreviewImages( options.target, options.previewTag );
		}
		const versionPath = join( options.target, '.wbs/version' );
		const version = existsSync( versionPath ) ?
			parseEnv( readFileSync( versionPath, 'utf8' ) ).WBS_VERSION :
			undefined;
		console.log( `Checked out ${ ref } at ${ resolvedSha }${ version ? ` (Wikibase Suite ${ version })` : '' } in ${ options.target }.` );
	} catch ( error ) {
		if ( !targetExisted ) {
			rmSync( options.target, { recursive: true, force: true } );
		}
		throw error;
	}
}
