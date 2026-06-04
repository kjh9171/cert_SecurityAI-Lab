export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly message: string,
    public readonly errors?: Record<string, unknown>[]
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const errorHandler = (error: unknown): Record<string, unknown> => {
  if (error instanceof AppError) {
    return {
      message: error.message,
      errors: error.errors || [],
      statusCode: error.statusCode,
    };
  }

  console.error('Unhandled error:', error);
  return {
    message: '서버 오류가 발생했습니다.',
    statusCode: 500,
  };
};
