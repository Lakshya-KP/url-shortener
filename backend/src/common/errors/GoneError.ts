import { AppError } from "./AppError.js";

export class GoneError extends AppError {
    constructor(message = "Gone") {
        super(410, message);
    }
}
