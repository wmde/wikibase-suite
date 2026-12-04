import type { ComposeConfiguration } from './compose.js';

export type ComposeImageService = {
	service: string;
	image: string;
};

function imageRepository( image: string ): string {
	const digest = image.indexOf( '@' );
	if ( digest >= 0 ) return image.slice( 0, digest );
	const slash = image.lastIndexOf( '/' );
	const colon = image.lastIndexOf( ':' );
	return colon > slash ? image.slice( 0, colon ) : image;
}

export function composeImageServices( config: ComposeConfiguration ): ComposeImageService[] {
	return Object.entries( config.services ?? {} ).flatMap( ( [ service, definition ] ) =>
		typeof definition.image === 'string' ?
			[ { service, image: imageRepository( definition.image ) } ] : []
	);
}

export function suiteImageServices(
	config: ComposeConfiguration,
	repositories = [ 'wikibase/', 'ghcr.io/wmde/wikibase/' ]
): Array<ComposeImageService & { imageName: string }> {
	return composeImageServices( config ).flatMap( ( service ) => {
		const repository = repositories.find( prefix => service.image.startsWith( prefix ) );
		return repository ? [ { ...service, imageName: service.image.slice( repository.length ) } ] : [];
	} );
}

export function composeOverride(
	services: Array<ComposeImageService & { imageName: string }>,
	repository: string,
	tag: string,
	options: { pullPolicy?: string } = {}
): string {
	return [
		'# Generated from the root Compose service definitions. Do not edit.',
		services.length ? 'services:' : 'services: {}',
		...services.flatMap( ( service ) => [
			`  ${ service.service }:`,
			`    image: ${ JSON.stringify( `${ repository }/${ service.imageName }:${ tag }` ) }`,
			...( options.pullPolicy ? [ `    pull_policy: ${ JSON.stringify( options.pullPolicy ) }` ] : [] )
		] ),
		''
	].join( '\n' );
}
