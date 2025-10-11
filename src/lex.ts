// PROJECT col1, col2 FILTER col3 > "value"

export enum TokenType {
  Project = 'project',
  Filter = 'filter',
  Identifier = 'identifier',
  String = 'string',
  Number = 'number',
  Comma = 'comma',
  Gt = 'gt',
  Gte = 'gte',
  Lt = 'lt',
  Lte = 'lte',
  Eq = 'eq',
  Ne = 'ne',
  Eof = 'eof',
}

export type Keyword = TokenType.Project | TokenType.Filter;
const KEYWORDS: Record<string, Keyword> = {
  project: TokenType.Project,
  filter: TokenType.Filter,
};

export interface LexerError {
  message: string;
  position: number;
  context: string;
}

export const LexerError = {
  unexpectedCharacter(char: string, position: number, context: string): LexerError {
    return {
      message: `Unexpected character '${char}' at position ${position}`,
      position,
      context: `...${context}${char}...`,
    };
  },
  unterminatedString(startingPosition: number, context: string): LexerError {
    return {
      message: `Unterminated string started at position ${startingPosition}`,
      position: startingPosition,
      context: `...${context}...`,
    };
  },
};

export type Token =
  | { type: TokenType.Number; value: number }
  | { type: TokenType.String; value: string }
  | { type: TokenType.Identifier; value: string }
  | {
      type: Exclude<TokenType, TokenType.Number | TokenType.String | TokenType.Identifier>;
    };

export interface LexerResult {
  tokens: Token[];
  errors: LexerError[];
}

export class Lexer {
  private start: number = 0;
  private current: number = 0;

  private input: string;
  private tokens: Token[] = [];
  private errors: LexerError[] = [];

  constructor(input: string) {
    this.input = input;
  }

  public lex(): LexerResult {
    if (this.tokens.length > 0) {
      return { tokens: this.tokens, errors: this.errors };
    }

    while (!this.isEOF()) {
      this.start = this.current;
      this.readToken();
    }

    this.tokens.push({ type: TokenType.Eof });

    return { tokens: this.tokens, errors: this.errors };
  }

  public getTokens(): Token[] {
    return this.tokens;
  }

  public getErrors(): LexerError[] {
    return this.errors;
  }

  private readToken(): void {
    const char = this.currentChar();
    if (this.isWhitespace(char)) {
      this.advance();
      return;
    }

    switch (char) {
      case '!':
        this.readNotEqualToken();
        break;
      case '>':
        this.readGreaterThanToken();
        break;
      case '<':
        this.readLessThanToken();
        break;
      case '=':
        this.addToken({ type: TokenType.Eq });
        this.advance();
        break;
      case ',':
        this.addToken({ type: TokenType.Comma });
        this.advance();
        break;
      case '"':
      case "'":
        this.readStringToken();
        break;
      default:
        if (this.isDigit(char) || char === '-') {
          this.readNumberToken();
        } else if (this.isAlphaNumeric(char)) {
          this.readIdentifierToken();
        } else {
          this.addError(LexerError.unexpectedCharacter(char, this.current, this.errorContext()));
          this.advance();
        }
        break;
    }
  }

  private readLessThanToken() {
    if (this.peekNext() === '=') {
      this.addToken({ type: TokenType.Lte });
      this.advance();
    } else {
      this.addToken({ type: TokenType.Lt });
    }
    this.advance();
  }

  private readGreaterThanToken() {
    if (this.peekNext() === '=') {
      this.addToken({ type: TokenType.Gte });
      this.advance();
    } else {
      this.addToken({ type: TokenType.Gt });
    }
    this.advance();
  }

  private readNotEqualToken() {
    if (this.peekNext() === '=') {
      this.addToken({ type: TokenType.Ne });
      this.advance();
    } else {
      this.addError(LexerError.unexpectedCharacter('!', this.current, this.errorContext()));
    }
    this.advance();
  }

  private readIdentifierToken() {
    while (this.isAlphaNumeric(this.peekNext())) {
      this.advance();
    }
    this.advance();

    const identifier = this.input.substring(this.start, this.current);
    const keyword = KEYWORDS[identifier.toLowerCase()];
    if (keyword) {
      this.addToken({ type: keyword });
    } else {
      this.addToken({ type: TokenType.Identifier, value: identifier });
    }
  }

  private readNumberToken() {
    while (this.isDigit(this.peekNext())) {
      this.advance();
    }
    if (this.peekNext() === '.' && this.isDigit(this.peekAfterNext())) {
      this.advance();

      while (this.isDigit(this.peekNext())) {
        this.advance();
      }
    }

    this.advance();

    this.addToken({
      type: TokenType.Number,
      value: parseFloat(this.input.substring(this.start, this.current)),
    });
  }

  private readStringToken() {
    const quote = this.currentChar();
    // consume opening quote
    this.advance();

    if (this.currentChar() === quote) {
      // empty string
      this.addToken({ type: TokenType.String, value: '' });
      this.advance();
      return;
    }

    while (this.peekNext() !== quote && !this.isEOF()) {
      this.advance();
    }

    if (this.isEOF()) {
      this.addError(LexerError.unterminatedString(this.start, this.errorContext()));
      return;
    }

    // consume closing quote
    this.advance();

    const value = this.input.substring(this.start + 1, this.current);
    this.addToken({ type: TokenType.String, value });

    this.advance();
  }

  private addToken(token: Token): void {
    this.tokens.push(token);
  }

  private addError(error: LexerError): void {
    this.errors.push(error);
  }

  private errorContext(): string {
    return this.input.substring(this.start - 5, this.current + 5);
  }

  private isEOF(): boolean {
    return this.current >= this.input.length;
  }

  private currentChar(): string {
    return this.input[this.current] ?? '';
  }

  private advance(): string {
    return this.input[this.current++] ?? '';
  }

  private peekNext(): string {
    return this.input[this.current + 1] ?? '';
  }

  private peekAfterNext(): string {
    return this.input[this.current + 2] ?? '';
  }

  private isWhitespace(char: string): boolean {
    return char === ' ' || char === '\t' || char === '\n' || char === '\r';
  }

  private isDigit(char: string): boolean {
    return char >= '0' && char <= '9';
  }

  private isAlpha(char: string): boolean {
    return (char >= 'a' && char <= 'z') || (char >= 'A' && char <= 'Z') || char === '_';
  }

  private isAlphaNumeric(char: string): boolean {
    return this.isDigit(char) || this.isAlpha(char);
  }
}
