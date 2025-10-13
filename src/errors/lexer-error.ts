export interface LexerError {
  message: string;
  position: number;
  context: string;
}

export const LexerError = {
  unexpectedCharacter(char: string, position: number, context: string): LexerError {
    return {
      message: `Unexpected character '${char}' at position ${position.toString()}`,
      position,
      context: `...${context}${char}...`,
    };
  },
  unterminatedString(startingPosition: number, context: string): LexerError {
    return {
      message: `Unterminated string started at position ${startingPosition.toString()}`,
      position: startingPosition,
      context: `...${context}...`,
    };
  },
};
