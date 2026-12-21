import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnvContent } from './validation.js';
import { captureProcess, runProcess } from './command-runner.js';
import { readPreviewTag } from './preview-images.js';
import { checkForUpdates } from '../lib/update-check.js';

export type SuiteOptions = {
	update?: boolean;
	imageOverride?: string;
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
const PREVIEW_INSTALL_GUIDANCE = 'Run "wbs install" to select images for this preview.';

export const repositoryRoot = process.env.WBS_DIR || '/app/wbs';
const envFile = process.env.ENV_FILE_PATH || join( repositoryRoot, '.env' );
export const IMAGE_OVERRIDE_FILE = '.wbs/images.override.yml';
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

export function imageOverrideExists(): boolean {
	return existsSync( join( repositoryRoot, IMAGE_OVERRIDE_FILE ) );
}

function previewNeedsInstall(): boolean {
	return !imageOverrideExists() && readPreviewTag( repositoryRoot ) !== undefined;
}

function composeArgs( root = repositoryRoot, includeImageOverride = true ): string[] {
	const args = [
		'compose',
		'--project-directory', root,
		'--file', join( root, 'docker-compose.yml' )
	];
	const composeEnvFile = process.env.ENV_FILE_PATH || join( root, '.env' );
	if ( existsSync( composeEnvFile ) ) {
		args.push( '--env-file', composeEnvFile );
	}
	const imageOverride = join( root, IMAGE_OVERRIDE_FILE );
	if ( includeImageOverride && existsSync( imageOverride ) ) {
		args.push( '--file', imageOverride );
	}
	const conventionalOverride = join( root, 'docker-compose.override.yml' );
	if ( existsSync( conventionalOverride ) ) {
		args.push( '--file', conventionalOverride );
	}
	return args;
}

export async function composeConfiguration( root = repositoryRoot ): Promise<ComposeConfiguration> {
	const result = await captureProcess( 'docker', [
		...composeArgs( root, false ), 'config', '--format', 'json'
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

function activateImageOverride( contents: string ): void {
	const path = join( repositoryRoot, IMAGE_OVERRIDE_FILE );
	const temporaryPath = `${ path }.${ randomUUID() }.tmp`;
	mkdirSync( join( repositoryRoot, '.wbs' ), { recursive: true } );
	try {
		writeFileSync( temporaryPath, contents, { flag: 'wx', mode: 0o600 } );
		renameSync( temporaryPath, path );
	} finally {
		rmSync( temporaryPath, { force: true } );
	}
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
		...composeArgs(), 'ps', '--services', '--status', 'running'
	], 'services' );
	return services.length > 0;
}

async function composeServicesExist(): Promise<boolean> {
	const services = await dockerResourceNames( [ ...composeArgs(), 'ps', '--services', '--all' ], 'services' );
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

export async function up( options: SuiteOptions = {} ): Promise<void> {
	const missing = missingConfigurationKeys();
	if ( !missing || missing.length ) {
		const installed = await installedSuiteExists();
		const details = missing ? ` The configuration is missing ${ missing.join( ', ' ) }.` : '';
		throw new IncompleteConfigurationError( `${ incompleteConfigurationMessage( installed ) }${ details }` );
	}
	if ( options.imageOverride ) {
		activateImageOverride( options.imageOverride );
	} else if ( previewNeedsInstall() ) {
		throw new IncompleteConfigurationError( PREVIEW_INSTALL_GUIDANCE );
	}
	const args = composeArgs();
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
	await runProcess( 'docker', [ ...composeArgs(), 'down' ] );
}

export async function status(): Promise<void> {
	const servicesExist = await composeServicesExist();
	if ( servicesExist ) {
		await runProcess( 'docker', [ ...composeArgs(), 'ps', '--all' ] );
		return;
	}
	const installed = await installedSuiteExists( servicesExist );
	if ( installed ) {
		console.log( 'Wikibase Suite is stopped. Existing settings or volumes were found.' );
	}
	const missing = missingConfigurationKeys();
	if ( !missing || missing.length ) {
		console.log( incompleteConfigurationMessage( installed ) );
	} else if ( previewNeedsInstall() ) {
		console.log( PREVIEW_INSTALL_GUIDANCE );
	} else if ( !installed ) {
		console.log( 'Wikibase Suite is configured. Run "wbs up" to start.' );
	}
}

export async function reset( options: ResetOptions ): Promise<void> {
	// Use .env when available, then delete it only after Compose has removed the instance.
	if ( options.data ) {
		await runProcess(
			'docker',
			[ ...composeArgs(), 'down', '--volumes' ],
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
		rmSync( join( repositoryRoot, IMAGE_OVERRIDE_FILE ), { force: true } );
	}
	if ( options.environment ) {
		rmSync( envFile, { force: true } );
	}
}

export async function update( options: any ): Promise<void> {
	const { installed, nextMinor, nextMajor } = await checkForUpdates();
	console.log("Updating...");
	console.log({installed});
	console.log({nextMinor});
	console.log({nextMajor});
}