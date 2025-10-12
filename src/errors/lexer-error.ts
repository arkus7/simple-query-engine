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

  mapToString(error: LexerError): string {
    return `${error.message} (context: ${error.context})`;
  },
};
