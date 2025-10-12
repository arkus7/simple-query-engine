export class QueryParserError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'QueryParserError';
  }
}
