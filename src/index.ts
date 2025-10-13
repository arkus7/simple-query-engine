import { QueryEngine } from './query-engine';
import { CsvLoader } from './csv-loader';
import { QueryError } from './errors/query-error';
import { displayResults } from './display-helper';
import * as path from 'path';
import * as readline from 'readline/promises';

async function main() {
  const csvPath = path.join(__dirname, '../data/countries.csv');
  const countriesData = await CsvLoader.load(csvPath);

  const queryEngine = new QueryEngine(countriesData);

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  console.log('=== Query Engine REPL ===');
  console.log('Enter your queries to execute them.');
  console.log('Use /exit to quit.');
  console.log();

  while (true) {
    try {
      const query = await rl.question('query> ');

      if (query.trim() === '/exit') {
        console.log('Goodbye!');
        break;
      }

      if (query.trim() === '') {
        continue;
      }

      const result = queryEngine.execute(query);

      console.log();
      displayResults(result.data);
      console.log();
    } catch (error) {
      if (error instanceof QueryError) {
        console.error(`\nError [${error.details.type}]: ${error.message}\n`);
      } else {
        console.error(`\nUnexpected error: ${error instanceof Error ? error.message : String(error)}\n`);
      }
    }
  }

  rl.close();
}

main().catch(err => console.error('Unexpected error', err));
