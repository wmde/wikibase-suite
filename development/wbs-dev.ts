import { Command } from 'commander';
import { readFileSync } from 'node:fs';
import process from 'node:process';
import { registerBuildCommand } from './commands/build/command.js';
import { registerInstallCommand } from './commands/install/command.js';
import { registerInstallerDevCommand } from './commands/installer-dev/command.js';
import { registerLintCommand } from './commands/lint/command.js';
import { registerReleaseCommand } from './commands/release/command.js';
import { registerTestCommand } from './commands/test/command.js';
import { registerUpdateCommand } from './commands/update/command.js';
import { createRepositoryContext } from './lib/context.js';

async function main(): Promise<void> {
	const context = createRepositoryContext();
	const { version } = JSON.parse(
		readFileSync(new URL('./package.json', import.meta.url), 'utf8')
	) as { version: string };
	const program = new Command();
	program
		.name('wbs-dev')
		.description(
			'Build, install, test, lint, update, and publish Wikibase Suite projects.'
		)
		.version(version, '-v, --version', 'Show WBS DevTools version.')
		.showHelpAfterError()
		.showSuggestionAfterError()
		.enablePositionalOptions();

	registerBuildCommand(program, context);
	registerInstallCommand(program, context);
	registerInstallerDevCommand(program, context);
	registerTestCommand(program, context);
	registerLintCommand(program, context);
	registerUpdateCommand(program, context);
	registerReleaseCommand(program, context);

	program.addHelpText(
		'after',
		[
			'',
			'Preparation commands update local, unstaged files for review.',
			'Release builds and tests committed state before publishing images and tags.',
			'',
			'Examples:',
			'  wbs-dev build',
			'  wbs-dev installer-dev web',
			'  wbs-dev test',
			'  wbs-dev lint',
			'  wbs-dev update wikibase quickstatements',
			'  wbs-dev release all --preflight'
		].join('\n')
	);

	if (process.argv.length === 2) {
		program.help();
	}
	const argv = process.argv.map((argument) =>
		argument === '--debug=node' ? '--node-debug' : argument
	);
	await program.parseAsync(argv);
}

main().catch((error) => {
	console.error(error instanceof Error ? `wbs-dev: ${error.message}` : error);
	// Fatal command errors have already passed through task and suite cleanup hooks.
	// Exit explicitly so an open third-party handle cannot turn a failure into a hang.
	process.exit(1);
});
