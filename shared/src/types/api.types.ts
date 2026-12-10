export interface ApiErrorBody {
  error: {
    statusCode: number;
    code: string;
    message: string;
    details?: string[];
  };
}
