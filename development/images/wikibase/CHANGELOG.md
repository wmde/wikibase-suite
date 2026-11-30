# 9.0.0 (2026-10-23)

## Dependency updates

- PHP base image from 8.3.37 to 8.5.13 (Apache, Debian Bookworm). [PHP 8.5.13 changelog](https://www.php.net/ChangeLog-8.php#8.5.13)
- APCu from 5.1.21 to 5.1.28 for PHP 8.5 compatibility. [APCu changelog](https://pecl.php.net/package-changelog.php?package=APCu&release=5.1.28)
- MediaWiki from 1.46.2 to 1.47.0-rc.1 ([Release notes](https://phabricator.wikimedia.org/source/mediawiki/browse/REL1_47/RELEASE-NOTES-1.47)).
- MediaWiki REL1_47 ([Diff](https://github.com/wikimedia/mediawiki/compare/5b13bf6feef30a6876a5dfcd4219e569142b4088...86c70b14d84141bb808cb9af62f222f06da2ddbb)).
- Wikibase REL1_47 ([Diff](https://github.com/wikimedia/mediawiki-extensions-Wikibase/compare/f4439bff9baebaa027a7b37be2bcaa8019b8f861...2ecc5b579c3a67c0a9c29ba0a3cc7c587f32f5bc)).
- WikibaseEdtf master ([Diff](https://github.com/ProfessionalWiki/WikibaseEdtf/compare/23d233ca8a5b29de55735b276b682f115eaff688...80680d14e309c715fdb0ab0faaad8bad232c7a95)).
- EntitySchema REL1_47 ([Diff](https://github.com/wikimedia/mediawiki-extensions-EntitySchema/compare/8744b3ce1421b69d442e5f28255c90fe431a81cc...174c3bc575a3a54804314d9f32cfdfc5faf2506e)).
- WikibaseManifest REL1_47 ([Diff](https://github.com/wikimedia/mediawiki-extensions-WikibaseManifest/compare/2b51fbf491251f1dc8cccaa926e2c391729b51a9...945b9873c74e29992b1a8289ff8306295adf7f36)).
- Babel REL1_47 ([Diff](https://github.com/wikimedia/mediawiki-extensions-Babel/compare/230f87efdb1c25e47a7957510b576a25b3c9e740...5761feb128b848388b28b94a98f87965a893bf89)).
- cldr REL1_47 ([Diff](https://github.com/wikimedia/mediawiki-extensions-cldr/compare/db24690ec0c55a85a7b056392faaf2e2e3b88d04...22c8e7bcf74c21dc49863fc685b579274fc5d4db)).
- UniversalLanguageSelector REL1_47 ([Diff](https://github.com/wikimedia/mediawiki-extensions-UniversalLanguageSelector/compare/ddc5f9e10c4657cbe4f5eae2b4d401a634561e48...bb7a3aa7fffa5d939357157b8799d9fe2bf5bbda)).
- Elastica REL1_47 ([Diff](https://github.com/wikimedia/mediawiki-extensions-Elastica/compare/95f908d2f9f80939d4e0546023405305b436379b...0b569d1423a4f0efab2e3684189a136cf474319d)).
- CirrusSearch REL1_47 ([Diff](https://github.com/wikimedia/mediawiki-extensions-CirrusSearch/compare/69e99251173745d119b8cb1cef7f761a02bdbd77...fd3f03aa6f93e567ef35ff145975c9db88828cff)).
- WikibaseCirrusSearch REL1_47 ([Diff](https://github.com/wikimedia/mediawiki-extensions-WikibaseCirrusSearch/compare/c0e9eec7ebce110077fb7e492095b4ee85e58f8b...753e081e26dee3d9a77b99b5bdb265488ec133f2)).
- OAuth REL1_47 ([Diff](https://github.com/wikimedia/mediawiki-extensions-OAuth/compare/c92da9c9b5cf51aacab5e58a9e6a07d034664955...a85c30e97a6dc98fee166461a584bfc97c05698d)).
- PluggableAuth REL1_47 ([Diff](https://github.com/wikimedia/mediawiki-extensions-PluggableAuth/compare/1224083a4ecb8f12b9198921f6dc5a09acaa494c...9539213b2956de75817a1466a55b463e501e78b0)).
- WSOAuth REL1_47 ([Diff](https://github.com/wikimedia/mediawiki-extensions-WSOAuth/compare/63da4d1e21cec7d9af97e3a0b38717525b9fd3d3...9493017f6c29338a9693233b9a6c2ef38c7af6d8)).

# 8.3.0 (2026-11-19)

## Changes

- Adds `Special:OntologyPresets`, where administrators can create a curated set of core properties on a new Wikibase installation. ([T428746](https://phabricator.wikimedia.org/T428746))
- Wikibase once again runs database updates on every web startup to ensure required extension migrations are applied. Users may need to sign in again after a restart. ([T445048](https://phabricator.wikimedia.org/T445048))

## Dependency updates

- PHP base image from 8.3.36 to 8.3.37 (Apache, Debian Bookworm), including security fixes. ([PHP 8.3.37 changelog](https://www.php.net/ChangeLog-8.php#8.3.37)).
- Added MediaWiki REL1_46 at [Commit](https://github.com/wikimedia/mediawiki/commit/5b13bf6feef30a6876a5dfcd4219e569142b4088).
- Wikibase REL1_46 ([Diff](https://github.com/wikimedia/mediawiki-extensions-Wikibase/compare/eecdda89725f7b89c634c006fdda21f21f754bdb...f4439bff9baebaa027a7b37be2bcaa8019b8f861)).
- EntitySchema REL1_46 ([Diff](https://github.com/wikimedia/mediawiki-extensions-EntitySchema/compare/8767fa92e3f30e4658b31e82efb242d92489c3f4...8744b3ce1421b69d442e5f28255c90fe431a81cc)).
- WikibaseLocalMedia master ([Diff](https://github.com/ProfessionalWiki/WikibaseLocalMedia/compare/26795a660a2d870e7f87f29e388ca8abb9220510...3cc1f1a0c7a601947b63820af8da9abddf8f8528)).
- WikibaseManifest REL1_46 ([Diff](https://github.com/wikimedia/mediawiki-extensions-WikibaseManifest/compare/8c034383637dcfceb966f207367305cd5fbb9ef2...2b51fbf491251f1dc8cccaa926e2c391729b51a9)).
- Babel REL1_46 ([Diff](https://github.com/wikimedia/mediawiki-extensions-Babel/compare/1e2ca31e1a8ef0373a95fb14e7d7e4b671eac39a...230f87efdb1c25e47a7957510b576a25b3c9e740)).
- cldr REL1_46 ([Diff](https://github.com/wikimedia/mediawiki-extensions-cldr/compare/470ae38ff7a29ac596fb8ce519d2e4a1f8d02523...db24690ec0c55a85a7b056392faaf2e2e3b88d04)).
- UniversalLanguageSelector REL1_46 ([Diff](https://github.com/wikimedia/mediawiki-extensions-UniversalLanguageSelector/compare/584a24c468593ba3c5a5e5bf8dbe399687212f98...ddc5f9e10c4657cbe4f5eae2b4d401a634561e48)).
- Elastica REL1_46 ([Diff](https://github.com/wikimedia/mediawiki-extensions-Elastica/compare/a3326af107aafd75f6958e8b4ae8e3d00f22b65f...95f908d2f9f80939d4e0546023405305b436379b)).
- CirrusSearch REL1_46 ([Diff](https://github.com/wikimedia/mediawiki-extensions-CirrusSearch/compare/a89f321d857906a8450295aee40793d61ef18543...69e99251173745d119b8cb1cef7f761a02bdbd77)).
- WikibaseCirrusSearch REL1_46 ([Diff](https://github.com/wikimedia/mediawiki-extensions-WikibaseCirrusSearch/compare/5e404f0fea531ede4c9a92252d682bf8c160e86f...c0e9eec7ebce110077fb7e492095b4ee85e58f8b)).
- OAuth REL1_46 ([Diff](https://github.com/wikimedia/mediawiki-extensions-OAuth/compare/80b5f7b4297f0a9db5865c59d8d9b1bd22dc00d1...c92da9c9b5cf51aacab5e58a9e6a07d034664955)).
- PluggableAuth REL1_46 ([Diff](https://github.com/wikimedia/mediawiki-extensions-PluggableAuth/compare/d1e588302c7ccb7806b04f46f62a9b5c34ea1715...1224083a4ecb8f12b9198921f6dc5a09acaa494c)).
- WSOAuth REL1_46 ([Diff](https://github.com/wikimedia/mediawiki-extensions-WSOAuth/compare/0eb464df201ab7caf8264b2a84b4ef67ed309b94...63da4d1e21cec7d9af97e3a0b38717525b9fd3d3)).

# 8.2.1 (2026-10-21)

## Dependency updates

- PHP base image from 8.3.23 to 8.3.36 (Apache, Debian Bookworm). *PHP 8.3.36 includes fixes for the critical vulnerabilities CVE-2026-109618 and CVE-2026-109619* ([PHP security advisory](https://www.php.net/archive/2026.php#2026-10-21-5)).
- Wikibase REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/Wikibase/+log/324348a949555ec045b57b835c3e84f2bf18764e..eecdda89725f7b89c634c006fdda21f21f754bdb)).
- Babel REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/Babel/+log/173476e2bca8935ec93ae6d146baec5006d36695..1e2ca31e1a8ef0373a95fb14e7d7e4b671eac39a)).
- UniversalLanguageSelector REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/UniversalLanguageSelector/+log/8acd63baa3db207895e8811df53512402573decd..584a24c468593ba3c5a5e5bf8dbe399687212f98)).
- CirrusSearch REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/CirrusSearch/+log/e0b04ff6cf0c06560f9255278dd74f6218d004f7..a89f321d857906a8450295aee40793d61ef18543)).
- OAuth REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/OAuth/+log/f103f51c1da53be3112fdfd06fe1995b1e907a91..80b5f7b4297f0a9db5865c59d8d9b1bd22dc00d1)).

# 8.2.0 (2026-10-09)

## Changes

- Adds Wikibase Dashboard with wikibase information and links for new users and redirects to this for base URL on Wikibases without any items or properties.
- Fixes bug with migrations to versions before 8

## Dependency updates

- Wikibase REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/Wikibase/+log/822e4ea226eb6d6bd988316eca04a464d38f1289..324348a949555ec045b57b835c3e84f2bf18764e)).
- EntitySchema REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/EntitySchema/+log/493143aecc5a8828c4e63d480d8106c4b6da7f90..8767fa92e3f30e4658b31e82efb242d92489c3f4)).
- WikibaseManifest REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/WikibaseManifest/+log/6393ad94da90dbbfd4566839b879fcdf76eff08d..8c034383637dcfceb966f207367305cd5fbb9ef2)).
- Babel REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/Babel/+log/24dd6313a79c7b6c34a739331709d17dafba4b17..173476e2bca8935ec93ae6d146baec5006d36695)).
- cldr REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/cldr/+log/036ce126463e4ccda416afae17eb9dfc6f7006ba..470ae38ff7a29ac596fb8ce519d2e4a1f8d02523)).
- UniversalLanguageSelector REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/UniversalLanguageSelector/+log/b24dde40118e10fb1aaf4ab353dd978f10e2db30..8acd63baa3db207895e8811df53512402573decd)).
- CirrusSearch REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/CirrusSearch/+log/31f225d73fd8337e91dc540eecf0549ec046704b..e0b04ff6cf0c06560f9255278dd74f6218d004f7)).
- WikibaseCirrusSearch REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/WikibaseCirrusSearch/+log/02f1727ebda1c54fdb5b4537c18912e0cf42916d..5e404f0fea531ede4c9a92252d682bf8c160e86f)).
- OAuth REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/OAuth/+log/54cae417f5e1c4df51281e9415b9c5c8e6791d27..f103f51c1da53be3112fdfd06fe1995b1e907a91)).
- WSOAuth REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/WSOAuth/+log/13896db4ff33255576203bfb535e6889070d96e5..0eb464df201ab7caf8264b2a84b4ef67ed309b94)).

# 8.1.2 (2026-10-05)

## Dependency updates

- MediaWiki from 1.46.0 to 1.46.2 ([Release notes](https://phabricator.wikimedia.org/source/mediawiki/browse/REL1_46/RELEASE-NOTES-1.46)).
- Wikibase REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/Wikibase/+log/e2f3a9ce8d964d231ae5b15a6f46765b4f6f0b72..822e4ea226eb6d6bd988316eca04a464d38f1289)).
- EntitySchema REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/EntitySchema/+log/36cb3b08f8ad64d88fa41b83ebc1b9c1809e303e..493143aecc5a8828c4e63d480d8106c4b6da7f90)).
- WikibaseManifest REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/WikibaseManifest/+log/c2bc551300acad1331cbc210ab7d00b5dd71af0c..6393ad94da90dbbfd4566839b879fcdf76eff08d)).
- Babel REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/Babel/+log/a74fe25a2ad893c20c5905bd0b8ca46b8c770737..24dd6313a79c7b6c34a739331709d17dafba4b17)).
- cldr REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/cldr/+log/3735a309027d82ddca71e3ad19aa6a4e1a21e911..036ce126463e4ccda416afae17eb9dfc6f7006ba)).
- UniversalLanguageSelector REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/UniversalLanguageSelector/+log/b088469c714fdf835cd398181aee4d8496789d6e..b24dde40118e10fb1aaf4ab353dd978f10e2db30)).
- Elastica REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/Elastica/+log/3a4dafa5edfb99ed4f9401ad77be6e62e59faa1c..a3326af107aafd75f6958e8b4ae8e3d00f22b65f)).
- CirrusSearch REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/CirrusSearch/+log/a435ba5d7025c5a14b99c69f6f9ab84b9d7b126f..31f225d73fd8337e91dc540eecf0549ec046704b)).
- WikibaseCirrusSearch REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/WikibaseCirrusSearch/+log/4b954b114234f353fb4d3f2292041a82d67003c3..02f1727ebda1c54fdb5b4537c18912e0cf42916d)).
- OAuth REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/OAuth/+log/2722c662c8bfe930bd17f578fde2878a9f0fa67d..54cae417f5e1c4df51281e9415b9c5c8e6791d27)).
- PluggableAuth REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/PluggableAuth/+log/ee69d0ddede47c665a737c398289d733c9a7f402..d1e588302c7ccb7806b04f46f62a9b5c34ea1715)).
- WSOAuth REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/WSOAuth/+log/b57d90e6527e2b85be6df39c98d698d610fcc619..13896db4ff33255576203bfb535e6889070d96e5)).

# 8.1.1 (2026-09-30)

## Dependency updates

- Wikibase REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/Wikibase/+log/eaa851d89d36136ab718f1fe5fa81a8b770c0d59..e2f3a9ce8d964d231ae5b15a6f46765b4f6f0b72)).
- WikibaseEdtf master ([Diff](https://github.com/ProfessionalWiki/WikibaseEdtf/compare/3bfad88a9a71222e9ddc3df2b80f095be059b365...23d233ca8a5b29de55735b276b682f115eaff688)).
- EntitySchema REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/EntitySchema/+log/a2702db104ca5e3060cc98d1646f5a5facf41ae3..36cb3b08f8ad64d88fa41b83ebc1b9c1809e303e)).
- Babel REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/Babel/+log/a6ca7bbc50cf8292dc9624d8e6fb8dba87d8af92..a74fe25a2ad893c20c5905bd0b8ca46b8c770737)).
- cldr REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/cldr/+log/d4ca0930e7a972848038b18aaf9c3a2fc1bbffc7..3735a309027d82ddca71e3ad19aa6a4e1a21e911)).
- UniversalLanguageSelector REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/UniversalLanguageSelector/+log/f914eba81f7f7196140febbfce3ed6e17d65ba22..b088469c714fdf835cd398181aee4d8496789d6e)).
- CirrusSearch REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/CirrusSearch/+log/3e6305b1f0643b17279179f0a9965c911de6f48d..a435ba5d7025c5a14b99c69f6f9ab84b9d7b126f)).
- WikibaseCirrusSearch REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/WikibaseCirrusSearch/+log/febb2a2765eb98d18e1bbb9e1e1c72d04c726d3e..4b954b114234f353fb4d3f2292041a82d67003c3)).
- OAuth REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/OAuth/+log/35bf322abd9c41e760ac0d56d451f1669e68f7ec..2722c662c8bfe930bd17f578fde2878a9f0fa67d)).

# 8.1.0 (2026-09-03)

## Changes

- Adds a Wikibase navigation section to the Vector 2022 main menu with links
  to create and browse items and properties, plus QuickStatements and the
  SPARQL Query Service.
- Uses the configured public URLs for QuickStatements and Query Service links.
- Uses the Wikibase logo as the default header branding.
- Adds a "Powered by Wikibase" footer badge for Vector 2022.
- Aligns standard Wikibase RDF URL redirects with WBStack routing for entity
  statements, values, references, properties, and EntitySchemas.
- Configures authenticated sessions and parser output to use the database
  instead of process-local APCu, following MediaWiki's cache guidance.

## Dependency updates

- Wikibase REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/Wikibase/+log/beac6f2208f9ccd824e7ddbe0c5cf79445f71df1..eaa851d89d36136ab718f1fe5fa81a8b770c0d59)).
- WikibaseEdtf master ([Diff](https://github.com/ProfessionalWiki/WikibaseEdtf/compare/e94c2fcdbcb91124978ac20f6d912d8cdd2ecaae...3bfad88a9a71222e9ddc3df2b80f095be059b365)).
- EntitySchema REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/EntitySchema/+log/bbf6d21dd67bb96fc628040295c0ca276a2e8d93..a2702db104ca5e3060cc98d1646f5a5facf41ae3)).
- WikibaseLocalMedia master ([Diff](https://github.com/ProfessionalWiki/WikibaseLocalMedia/compare/ddc6c87292429b662644cdc7c24402b12336377a...26795a660a2d870e7f87f29e388ca8abb9220510)).
- WikibaseManifest REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/WikibaseManifest/+log/8290c98d766d8d52a7e7ec0fe1ce3a2d6cd76731..c2bc551300acad1331cbc210ab7d00b5dd71af0c)).
- Babel REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/Babel/+log/921d538763ed4bc084519f41fad4d7306c979fbd..a6ca7bbc50cf8292dc9624d8e6fb8dba87d8af92)).
- cldr REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/cldr/+log/b65931db807edfe24238830d75c0bec0825d4e10..d4ca0930e7a972848038b18aaf9c3a2fc1bbffc7)).
- UniversalLanguageSelector REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/UniversalLanguageSelector/+log/62f29f154efc8f79f33c2b1a0bc4a81a6786db5f..f914eba81f7f7196140febbfce3ed6e17d65ba22)).
- Elastica REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/Elastica/+log/b03db3803b4af48c092462c8872ffa38f6d0fe8a..3a4dafa5edfb99ed4f9401ad77be6e62e59faa1c)).
- CirrusSearch REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/CirrusSearch/+log/4bd99abfc1f9f8b50c8eb24b68c296afbd57e9c4..3e6305b1f0643b17279179f0a9965c911de6f48d)).
- WikibaseCirrusSearch REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/WikibaseCirrusSearch/+log/be1b8cbaf6abe37278b01d5d36ebe02e5d7f0e0f..febb2a2765eb98d18e1bbb9e1e1c72d04c726d3e)).
- OAuth REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/OAuth/+log/4f0532740ba691103a6e697f9d1a8d860ee97ddf..35bf322abd9c41e760ac0d56d451f1669e68f7ec)).
- PluggableAuth REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/PluggableAuth/+log/b5b4d2fd44a653e4a2c4ab56c6e6c1b948d43bac..ee69d0ddede47c665a737c398289d733c9a7f402)).
- WSOAuth REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/WSOAuth/+log/cefce57e41c87ecadd744ace75fefa5311ffa5cf..b57d90e6527e2b85be6df39c98d698d610fcc619)).

# 8.0.0 (2026-07-20)

## Changes

- Configures OAuth to use the MediaWiki 1.46-compatible local user source
- Adds PluggableAuth, WSOAuth, and related config to enabled Wikimedia OAuth logins option
- Ignores one-time setup values from .env after installation
- Separates WBS bootstrap from image startup, adds the `jobrunner` workload, and supports external configuration with `MW_CONFIG_FILE`
- Roots the default MediaWiki configuration in an image-owned
  `MW_CONFIG_FILE` entry point, stores generated instance values in
  `InstanceSettings.php`, and reserves the persistent `LocalSettings.php`
  for user customizations
- Replaces numeric bundled-extension configuration prefixes with an explicit
  ordered registry in `ExtensionLoaders.php`
- Preserves existing configuration when adopting the new configuration layout

## Dependency updates

- MediaWiki from 1.45.4 to 1.46.0 ([Release notes](https://www.mediawiki.org/wiki/Release_notes/1.46)).
- Wikibase REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/Wikibase/+log/a5025e70d1694e365ddc4c8f5b87f901558a4c58..beac6f2208f9ccd824e7ddbe0c5cf79445f71df1)).
- Babel REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/Babel/+log/90afc691d37369e2968fd69aab7c2b3a3d871bde..921d538763ed4bc084519f41fad4d7306c979fbd)).
- cldr REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/cldr/+log/2cbb47613782e93865169d20d5a3ae7bc3128609..b65931db807edfe24238830d75c0bec0825d4e10)).
- CirrusSearch REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/CirrusSearch/+log/08efc46e58467c6cdd16f15040f9a0b40d558193..4bd99abfc1f9f8b50c8eb24b68c296afbd57e9c4)).
- Elastica REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/Elastica/+log/8ee2c285217fd37690d977d9e655ddedf4c5910d..b03db3803b4af48c092462c8872ffa38f6d0fe8a)).
- Echo REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/Echo/+log/5f3d5683bc45cef8c1c92b12db1f810af7f3d8ff..6b3af80c5052a338ae947f1aec1935c87d1f7bae)).
- EntitySchema REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/EntitySchema/+log/abbed839ce80d809e40858fd1127cd9ce93f528e..bbf6d21dd67bb96fc628040295c0ca276a2e8d93)).
- OAuth REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/OAuth/+log/ed73b89e60983f438ad2e638d75c6c3103bbf6c6..4f0532740ba691103a6e697f9d1a8d860ee97ddf)).
- UniversalLanguageSelector REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/UniversalLanguageSelector/+log/1ac7c58b4ac4a083b39a33c613733beafbe87700..62f29f154efc8f79f33c2b1a0bc4a81a6786db5f)).
- WikibaseCirrusSearch REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/WikibaseCirrusSearch/+log/b5a764f3380ca0d2b17055f55e3e745b12e4852b..be1b8cbaf6abe37278b01d5d36ebe02e5d7f0e0f)).
- WikibaseManifest REL1_46 ([Diff](https://gerrit.wikimedia.org/r/plugins/gitiles/mediawiki/extensions/WikibaseManifest/+log/8da5151dc999f2922ccb2f76d25ecbbf8afe1d85..8290c98d766d8d52a7e7ec0fe1ce3a2d6cd76731)).
- WikibaseLocalMedia master ([Diff](https://github.com/ProfessionalWiki/WikibaseLocalMedia/compare/d1214734112b03754fc6e73651dc118f84ebf33a...ddc6c87292429b662644cdc7c24402b12336377a)).
- WikibaseEdtf master ([Diff](https://github.com/ProfessionalWiki/WikibaseEdtf/compare/27fe77907bb16060a87e4896de0a97fefe3a97f5...e94c2fcdbcb91124978ac20f6d912d8cdd2ecaae)).

# 7.1.0 (2026-07-14)

- Adds WikibaseInWikitext so administrators can write local query service examples with `<sparql>` tags.
- Adds an image-owned health check that reports healthy when MediaWiki is serving requests.

# 7.0.2 (2026-07-08)

- Upgrades to MediaWiki 1.45.4 due to a critical security update.

# 7.0.1 (2026-04-23)

- Fixes a `7.0.0` regression in the opt-in metadata callback that caused Wikibase startup to fail for instances with `METADATA_CALLBACK=true`.

# 7.0.0 (2026-04-20)

Updates MediaWiki and bundled extensions within the 1.45 release line and adds several new default capabilities to the Wikibase image.

- MediaWiki updated from 1.45.0 to 1.45.3 (see https://github.com/wikimedia/mediawiki/compare/1.45.0...1.45.3 and https://www.mediawiki.org/wiki/Release_notes/1.45).
- Bundled extension versions were updated to current MediaWiki 1.45-compatible code in `development/images/wikibase/build.env`.
- Enables `mul` language code by default.
  - BREAKING CHANGE: Upgrading standalone Wikibase image users must re-index Elasticsearch to see `mul` results in Typeahead searches. See the [CirrusSearch documentation](https://www.mediawiki.org/wiki/Extension:CirrusSearch) for how to recreate and reindex.
- Enables Wikidata-style statement grouping for item identifiers and property constraints by default.
- Adds Echo, DiscussionTools, and the required Linter extension to the default image configuration.
- Keeps anonymous read access enabled, but disables anonymous writes and anonymous self-service account creation by default in the bundled image configuration.
- Refactors bundled LocalSettings loading so image-managed bootstrap logic lives in dedicated image files while preserving supported operator override points in generated `LocalSettings.php`.
- Wikibase EDTF remains bundled in the image but is no longer loaded by default. Installations that require EDTF should explicitly load `WikibaseEdtf` in local configuration.
- Fixes `composer.local.json` permissions in the image build.

# 6.0.0 (2026-02-16)

Upgrades to MediaWiki from 1.44 to 1.45 including updates to compatible packaged extensions

- MediaWiki updated from 1.44.0 to 1.45.0 (see https://www.mediawiki.org/wiki/MediaWiki_1.45 and https://github.com/wikimedia/mediawiki/compare/1.44.0...1.45.0)
- Bundled extension pins updated from REL1_44 to REL1_45-compatible commits in build/wikibase/build.env.
- OAuth same-domain patch updated for MW 1.45 compatibility in build/wikibase/mediawiki-extensions-OAuth-same-domain.patch.
- "repo" suite E2E specs were stabilized for MW 1.45, and an OAuth consumer creation smoke test was added.
- Adds version reporting of Wikibase Image, Deploy, and the Build Tools (git SHA) to Special:Version page and action API.

Analysis revealed breaking changes expected for a MediaWiki major-version upgrade.

# 5.0.0 (2025-07-24)


### 💅 Refactors

- ⚠️  move callback to wikibase image


### 📦 Build

- depth 1 checkouts in wikibase-image build


### 🏡 Chore

- ⚠️  bump mediawiki to 1.44.0


#### ⚠️  Breaking Changes

- ⚠️  move callback to wikibase image
- ⚠️  bump mediawiki to 1.44.0

## 4.1.2 (2026-07-22)


### 🩹 Fixes

- Update MediaWiki to 1.43.9 and refresh WMF-maintained extensions on REL1_43

## 4.1.1 (2025-07-17)


### 🏡 Chore

- bump mediawiki to 1.43.3, update extensions

## 4.1.0 (2025-06-13)


### 🚀 Features

- Add operating system dependencies for Mediawiki extensions

## 4.0.1 (2025-04-29)


### 🏡 Chore

- mediawiki 1.43.1

# 4.0.0 (2025-03-20)

### 🩹 Fixes

- OAuth consumers (e.g. QuickStatements) on same domain

### 📖 Documentation

- Prepare Deploy 4 release
- Update Dockerhub readme

### 🏡 Chore

-  ⚠️ Bump MediaWiki to 1.43

#### ⚠️ Breaking Changes

-  ⚠️ Bump MediaWiki to 1.43

## 3.0.3 (2025-02-24)

### 🏡 Chore

- bump mediawiki to 1.42.4

- bump mediawiki extensions

- bump php to 8.3.16

- bump to mediawiki 1.42.5

## 3.0.2 (2024-10-28)

### 🏡 Chore

- bump mediawiki to 1.42.3, bump extensions

## 3.0.1 (2024-10-09)

### 📖 Documentation

- Link to MediaWiki bundled extensions
- Switch from `.example.com` to `.example`

### 🏡 Chore

- Removes re-installation of extensions already packaged with MediaWiki (ConfirmEdit, Nuke, Scribunto, SyntaxHighlight_Geshi, VisualEditor)
- Updates Wikibase EDTF extension
