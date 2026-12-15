import { readFileSync } from 'node:fs';
import { readBakeValue } from '../../lib/bake.js';
import { defaultSettings } from '../_setup/make-test-settings.js';
import TestEnv from '../_setup/test-env.js';
import wdioConfig from '../_setup/wdio.conf.js';

export const testEnv = TestEnv.create( {
	...defaultSettings,
	name: 'wikibase-cloud',
	maxInstances: 1,
	specs: [ 'wikibase-cloud/*.spec.ts' ],
	configurationDirectories: [],
	composeFiles: [
		'../images/wikibase/cloud-poc/compose.yml',
		'wikibase-cloud/docker-compose.test.yml'
	],
	composeProfiles: [ 'backend' ],
	before: () => Promise.resolve()
} );

testEnv.vars.WIKIBASE_URL = 'http://cloud1.wikibase.test';
testEnv.vars.WBS_CLOUD_SECOND_TENANT_URL = 'http://cloud2.wikibase.test';
testEnv.vars.WBS_CLOUD_FIXTURE_DIR = '../images/wikibase/cloud-poc';
testEnv.vars.MEDIAWIKI_VERSION = readBakeValue(
	readFileSync(
		new URL( '../../images/wikibase/docker-bake.hcl', import.meta.url ),
		'utf8'
	),
	'MEDIAWIKI',
	'version'
);

export const config = wdioConfig( testEnv );
