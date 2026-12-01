import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnvContent } from './validation.js';
import { captureProcess, runProcess } from './command-runner.js';
import { composeOverride, runtimeImageNames, suiteImageServices } from './compose-image-overrides.js';

export type SuiteOptions = {
	update?: boolean;
	build?: boolean;
	localImages?: boolean;
	onStartingServices?: () => void | Promise<void>;
};

export type ResetOptions = {
	environment: boolean;
	data: boolean;
};

export type ComposeConfiguration = {
	services?: Record<string, { image?: unknown }>;
	volumes?: Record<string, { name: string }>;
};

export const INSTALL_GUIDANCE = 'Wikibase Suite does not appear to be installed. Run "wbs install" to install.';

const repositoryRoot = process.env.WBS_DIR || '/app/wbs';
const envFile = process.env.ENV_FILE_PATH || join( repositoryRoot, '.env' );
const localSettingsFile = join( repositoryRoot, 'config/LocalSettings.php' );
const instanceSettingsFile = join( repositoryRoot, 'config/InstanceSettings.php' );
const REQUIRED_CONFIGURATION_KEYS = [
	'WIKIBASE_PUBLIC_HOST', 'WDQS_PUBLIC_HOST', 'MW_ADMIN_NAME', 'MW_ADMIN_EMAIL',
	'MW_ADMIN_PASS', 'DB_PASS', 'DB_NAME', 'DB_USER'
] as const;

function hasInstanceSettings(): boolean {
	return existsSync( instanceSettingsFile ) || existsSync( localSettingsFile );
}

function missingConfigurationKeys(): string[] | undefined {
	if ( !existsSync( envFile ) ) {
		return undefined;
	}
	const config = parseEnvContent( readFileSync( envFile, 'utf8' ) );
	const requiredKeys = hasInstanceSettings() ?
		REQUIRED_CONFIGURATION_KEYS.filter( key => key !== 'MW_ADMIN_PASS' && key !== 'DB_PASS' ) :
		REQUIRED_CONFIGURATION_KEYS;
	return requiredKeys.filter( ( key ) => !config[ key ]?.trim() );
}

export function configurationExists(): boolean {
	return existsSync( envFile );
}

function localImagesOverridePath(): string {
	return join( repositoryRoot, '.wbs/local-images.override.yml' );
}

function baseComposeArgs( root = repositoryRoot ): string[] {
	const args = [
		'compose',
		'--project-directory', root,
		'--file', join( root, 'docker-compose.yml' )
	];
	const composeEnvFile = process.env.ENV_FILE_PATH || join( root, '.env' );
	if ( existsSync( composeEnvFile ) ) {
		args.push( '--env-file', composeEnvFile );
	}
	const conventionalOverride = join( root, 'docker-compose.override.yml' );
	if ( existsSync( conventionalOverride ) ) {
		args.push( '--file', conventionalOverride );
	}
	return args;
}

export async function composeConfiguration( root = repositoryRoot ): Promise<ComposeConfiguration> {
	const result = await captureProcess( 'docker', [
		...baseComposeArgs( root ), 'config', '--format', 'json'
	] );
	if ( result.exitCode !== 0 ) {
		throw new Error( `Could not resolve Docker Compose configuration: ${ result.stderr.trim() }` );
	}
	try {
		return JSON.parse( result.stdout ) as ComposeConfiguration;
	} catch {
		throw new Error( 'Could not parse Docker Compose configuration.' );
	}
}

async function writeLocalImagesOverride(): Promise<string> {
	const repository = process.env.WBS_LOCAL_IMAGE_REPOSITORY || 'wikibase';
	const tag = process.env.WBS_LOCAL_IMAGE_TAG || 'latest';
	const pullPolicy = process.env.WBS_LOCAL_IMAGE_PULL_POLICY || 'never';
	const services = suiteImageServices( await composeConfiguration() );
	const images = Object.fromEntries( runtimeImageNames( services ).map(
		( imageName ) => [ imageName, `${ repository }/${ imageName }:${ tag }` ]
	) );
	const path = localImagesOverridePath();
	mkdirSync( join( repositoryRoot, '.wbs' ), { recursive: true } );
	writeFileSync( path, composeOverride( services, images, { pullPolicy } ), { mode: 0o600 } );
	return path;
}

async function composeArgs( localImages = false ): Promise<string[]> {
	const args = baseComposeArgs();
	if ( localImages ) {
		args.push( '--file', await writeLocalImagesOverride() );
	}
	return args;
}

async function dockerResourceNames( args: string[], kind: 'services' | 'volumes' ): Promise<string[]> {
	const result = await captureProcess( 'docker', args );
	if ( result.exitCode !== 0 ) {
		const detail = result.stderr.trim() || `Docker exited with status ${ result.exitCode }.`;
		throw new Error( `Could not inspect Wikibase Suite ${ kind }: ${ detail }` );
	}
	return result.stdout.trim().split( '\n' ).filter( Boolean );
}

export async function composeServicesAreRunning(): Promise<boolean> {
	const services = await dockerResourceNames( [
		...baseComposeArgs(), 'ps', '--services', '--status', 'running'
	], 'services' );
	return services.length > 0;
}

async function composeServicesExist(): Promise<boolean> {
	const services = await dockerResourceNames( [ ...baseComposeArgs(), 'ps', '--services', '--all' ], 'services' );
	return services.length > 0;
}

async function composeVolumesExist(): Promise<boolean> {
	const { volumes } = await composeConfiguration();
	const names = new Set( Object.values( volumes ?? {} ).map( volume => volume.name ) );
	if ( names.size === 0 ) {
		return false;
	}
	const existing = await dockerResourceNames( [ 'volume', 'ls', '--quiet' ], 'volumes' );
	return existing.some( name => names.has( name ) );
}

export async function installedSuiteExists( servicesExist?: boolean ): Promise<boolean> {
	return hasInstanceSettings() || ( servicesExist ?? await composeServicesExist() ) || await composeVolumesExist();
}

function incompleteConfigurationMessage( installed: boolean ): string {
	return installed ?
		'Restore or complete the existing Wikibase Suite configuration before starting.' :
		INSTALL_GUIDANCE;
}

export class IncompleteConfigurationError extends Error {}

async function buildImages(): Promise<void> {
	const developmentRoot = join( repositoryRoot, 'development' );
	await runProcess( 'docker', [
		'compose', '--project-directory', developmentRoot,
		'--file', join( developmentRoot, 'docker-compose.yml' ),
		'run', '--no-TTY', '--rm', 'wbs-dev', '-c',
		'pnpm exec tsx wbs-dev.ts build all'
	] );
}

export async function up( options: SuiteOptions = {} ): Promise<void> {
	const missing = missingConfigurationKeys();
	if ( !missing || missing.length ) {
		const installed = await installedSuiteExists();
		const details = missing ? ` The configuration is missing ${ missing.join( ', ' ) }.` : '';
		throw new IncompleteConfigurationError( `${ incompleteConfigurationMessage( installed ) }${ details }` );
	}
	const localImages = options.localImages === true || options.build === true;
	if ( options.build ) {
		console.log( 'Building Wikibase Suite images from this checkout...' );
		await buildImages();
	}
	const args = await composeArgs( localImages );
	if ( options.update ) {
		console.log( 'Pulling selected Wikibase Suite images...' );
		await runProcess( 'docker', [ ...args, 'pull' ] );
	}
	await options.onStartingServices?.();
	console.log( 'Starting Wikibase Suite services...' );
	await runProcess( 'docker', [ ...args, 'up', '--detach', '--wait' ] );
}

export async function down(): Promise<void> {
	if ( !configurationExists() && !await installedSuiteExists() ) {
		console.log( INSTALL_GUIDANCE );
		return;
	}
	await runProcess( 'docker', [ ...await composeArgs(), 'down' ] );
}

export async function status(): Promise<void> {
	const servicesExist = await composeServicesExist();
	if ( servicesExist ) {
		await runProcess( 'docker', [ ...baseComposeArgs(), 'ps', '--all' ] );
		return;
	}
	const installed = await installedSuiteExists( servicesExist );
	if ( installed ) {
		console.log( 'Wikibase Suite is stopped. Existing settings or volumes were found.' );
	}
	const missing = missingConfigurationKeys();
	if ( !missing || missing.length ) {
		console.log( incompleteConfigurationMessage( installed ) );
	} else if ( !installed ) {
		console.log( 'Wikibase Suite is configured. Run "wbs up" to start.' );
	}
}

export async function reset( options: ResetOptions ): Promise<void> {
	// Use .env when available, then delete it only after Compose has removed the instance.
	if ( options.data ) {
		await runProcess(
			'docker',
			[ ...await composeArgs(), 'down', '--volumes' ],
			{ quiet: true }
		);
		for ( const filename of [
			'LocalSettings.php',
			'InstanceSettings.php',
			'wikibase-php.ini',
			'wdqs-frontend-config.json'
		] ) {
			rmSync( join( repositoryRoot, 'config', filename ), { force: true } );
		}
		rmSync( join( repositoryRoot, 'config', '.wikibase-image' ), {
			recursive: true,
			force: true
		} );
	}
	if ( options.environment ) {
		rmSync( envFile, { force: true } );
	}
}
