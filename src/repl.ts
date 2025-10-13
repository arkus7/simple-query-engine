import { QueryEngine } from './query-engine';
import { QueryError } from './errors/query-error';
import { displayResults, errorMessage } from './display-helper';
import * as readline from 'readline/promises';

export async function repl(queryEngine: QueryEngine): Promise<void> {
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
        console.error(`\nUnexpected error: ${errorMessage(error)}\n`);
      }
    }
  }

  rl.close();
}
