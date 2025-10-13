import { QueryEngine } from './query-engine';
import { CsvLoader } from './csv-loader';
import { CommandLineOptions, parseCommandLineArgs, showHelpMessage } from './cli';
import { repl } from './repl';
import { errorMessage } from './display-helper';

async function main() {
  let options: CommandLineOptions;

  try {
    options = parseCommandLineArgs();
  } catch (error) {
    console.error(`Error while parsing arguments:`, errorMessage(error));
    process.exit(1);
  }

  if (options.help) {
    showHelpMessage();
    process.exit(0);
  }

  console.log(`Loading data from: ${options.csvPath}`);

  const data = await CsvLoader.load(options.csvPath);
  const queryEngine = new QueryEngine(data);

  await repl(queryEngine);
}

main().catch(err => console.error('Unexpected error:', errorMessage(err)));
