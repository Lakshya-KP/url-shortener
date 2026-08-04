import crypto from "crypto";

export class HashService {

    sha256(value: string): string {
        return crypto
            .createHash("sha256")
            .update(value)
            .digest("hex");
    }

    sha256WithSalt(
        value: string,
        salt: string,
    ): string {
        return this.sha256(`${salt}:${value}`);
    }

}

export const hashService = new HashService();
