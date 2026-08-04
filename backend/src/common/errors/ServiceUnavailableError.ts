import { AppError } from "./AppError.js";

export class ServiceUnavailableError extends AppError {
    constructor(message = "Service Unavailable") {
        super(503, message);
    }
}
