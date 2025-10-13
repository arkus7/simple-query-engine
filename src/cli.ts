import * as path from 'path';

const DEFAULT_CSV_FILE_PATH = 'data/countries.csv';

export interface CommandLineOptions {
  help?: boolean;
  csvPath: string;
}

export function showHelpMessage(): void {
  const programName = path.basename(process.argv[1] ?? 'query-engine');

  console.log(`Usage: ${programName} [options]`);
  console.log();
  console.log('Options:');
  console.log(`  -f <file>    Specify CSV file to load (default: ${DEFAULT_CSV_FILE_PATH})`);
  console.log('  -h, --help   Show this help message');
  console.log();
}

export function parseCommandLineArgs(): CommandLineOptions {
  const args = process.argv.slice(2);

  if (args.includes('-h') || args.includes('--help')) {
    return {
      help: true,
      csvPath: DEFAULT_CSV_FILE_PATH,
    };
  }

  let csvPath: string;

  const fileIndex = args.indexOf('-f');
  if (fileIndex !== -1) {
    if (fileIndex + 1 < args.length) {
      const providedPath = args[fileIndex + 1]!;
      if (!path.isAbsolute(providedPath)) {
        csvPath = path.join(process.cwd(), providedPath);
      } else {
        csvPath = providedPath;
      }
    } else {
      throw new Error('-f flag requires a file path');
    }
  } else {
    csvPath = path.join(__dirname, '..', DEFAULT_CSV_FILE_PATH);
  }

  return {
    csvPath,
  };
}
