import assert from 'node:assert/strict';

async function queryApi( tenantUrl: string, params: Record<string, string> ) {
	const apiUrl = new URL( '/w/api.php', tenantUrl );
	apiUrl.search = new URLSearchParams( {
		format: 'json',
		formatversion: '2',
		...params
	} ).toString();
	const response = await fetch( apiUrl );
	assert.ok( response.ok, `${ apiUrl } returned HTTP ${ response.status }` );
	return response.json();
}

const siteInfo = { action: 'query', meta: 'siteinfo', siprop: 'general|extensions' };
const lexeme = { name: 'WikibaseLexeme' };

describe( 'Wikibase Cloud runtime', function () {
	it( 'resolves each tenant and loads its configured extensions', async function () {
		const generator = `MediaWiki ${ testEnv.vars.MEDIAWIKI_VERSION }`;
		const first = await queryApi( testEnv.vars.WIKIBASE_URL, siteInfo );
		const second = await queryApi( testEnv.vars.WBS_CLOUD_SECOND_TENANT_URL, siteInfo );

		expect( first.query.general ).toMatchObject( { generator, sitename: 'Cloud POC One' } );
		expect( second.query.general ).toMatchObject( { generator, sitename: 'Cloud POC Two' } );
		expect( first.query.extensions ).not.toContainEqual( expect.objectContaining( lexeme ) );
		expect( second.query.extensions ).toContainEqual( expect.objectContaining( lexeme ) );

		await browser.url( `${ testEnv.vars.WIKIBASE_URL }/wiki/Main_Page` );
		await expect( browser ).toHaveTitle( /Cloud POC One/ );
	} );

	it( 'keeps a tenant-scoped CLI edit isolated', async function () {
		await testEnv.runDockerComposeCmd( 'exec -T -e WBS_DOMAIN=cloud1.wikibase.test wikibase ' +
			'sh -c \'printf "Tenant-scoped smoke edit.\\n" | php /var/www/html/w/maintenance/run.php edit --user CloudAdmin CloudIsolationCheck\'' );
		const params = {
			action: 'query',
			titles: 'CloudIsolationCheck',
			prop: 'revisions',
			rvprop: 'content',
			rvslots: 'main'
		};

		const first = await queryApi( testEnv.vars.WIKIBASE_URL, params );
		const second = await queryApi( testEnv.vars.WBS_CLOUD_SECOND_TENANT_URL, params );
		expect( first.query.pages[ 0 ].revisions[ 0 ].slots.main.content ).toContain( 'Tenant-scoped smoke edit.' );
		expect( second.query.pages[ 0 ].missing ).toBe( true );
	} );

	it( 'initializes a tenant administrator through the backend role', async function () {
		const username = `CloudSmokeAdmin-${ Date.now() }`;
		const output = await testEnv.runDockerComposeCmd(
			'exec -T backend curl --fail --silent --show-error ' +
			'--header "Host: cloud2.wikibase.test" ' +
			`--data "action=wbstackInit&format=json&username=${ username }" http://localhost/w/api.php`
		);
		expect( JSON.parse( output ).wbstackInit ).toMatchObject( { success: '1', userSet: username } );

		const tenantUrl = testEnv.vars.WBS_CLOUD_SECOND_TENANT_URL;
		const users = await queryApi( tenantUrl, {
			action: 'query',
			list: 'users',
			ususers: username,
			usprop: 'groups'
		} );
		expect( users.query.users[ 0 ].groups ).toEqual( expect.arrayContaining( [ 'sysop', 'bureaucrat' ] ) );

		const publicModules = await queryApi( tenantUrl, { action: 'paraminfo', modules: 'main|wbstackInit' } );
		const modules = publicModules.paraminfo.modules;
		expect( modules ).toContainEqual( expect.objectContaining( { name: 'main' } ) );
		expect( modules ).not.toContainEqual( expect.objectContaining( { name: 'wbstackInit' } ) );
	} );
} );
