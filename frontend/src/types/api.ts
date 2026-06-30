export interface ApiSuccessResponse<T> {
  success: true
  message: string
  data: T
  meta: null
}

export interface ApiErrorResponse {
  success: false
  message: string
  data: null
  code: string
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse
