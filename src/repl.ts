import { QueryEngine } from './query-engine';
import { QueryError } from './errors/query-error';
import { displayResults, errorMessage } from './display-helper';
import * as readline from 'readline/promises';

const Command = {
  ShowColumns: '.columns',
  Exit: '.exit',
} as const;

export async function repl(queryEngine: QueryEngine): Promise<void> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  console.log('=== Query Engine REPL ===');
  console.log('Enter your queries to execute them.');
  console.log('Query examples:');
  console.log('\tPROJECT column1');
  console.log('\tPROJECT column1, column2');
  console.log('\tPROJECT column1 FILTER column2 > "value"');
  console.log('\tPROJECT column1, column2 FILTER column3 = 5');
  console.log('\tPROJECT column2 FILTER column3 != column4');
  console.log();
  console.log(`Use ${Command.ShowColumns} to show available columns in the dataset.`);
  console.log(`Use ${Command.Exit} to quit.`);
  console.log();

  while (true) {
    try {
      const query = (await rl.question('query> ')).trim();

      if (query.length === 0) {
        continue;
      }

      if (query === Command.Exit) {
        console.log('Goodbye!');
        break;
      }

      if (query === Command.ShowColumns) {
        displayResults(queryEngine.getColumnsInfo());
        continue;
      }

      const result = queryEngine.execute(query);

      displayResults(result.data);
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
