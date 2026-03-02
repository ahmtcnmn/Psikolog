class ApiError extends Error {
    constructor(statusCode, message) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = true; // Bu, hatanın beklenen bir hata olduğunu belirtir
    }
    static notFound(msg){return new ApiError(404,msg)}
    static unauthorized(msg){return new ApiError(401,msg||"Unauthorized")}
    static badRequest(msg){return new ApiError(400,msg)}
    static internal(msg){return new ApiError(500,msg)}
    static forbidden(msg){return new ApiError(403,msg)}
    static conflict(msg) { return new ApiError(409, msg) }
}

export default ApiError;
